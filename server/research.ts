import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import * as cheerio from 'cheerio';
import { calculateDeltaE2000, classifySimilarityTier } from '../src/shared/colorMath.ts';
import {
  buildSearchVariants,
  detectQueryHints,
  FIXED_SHOPS,
  MANUFACTURERS,
} from '../src/shared/manufacturers.ts';
import { parseRalQuery } from '../src/shared/ralData.ts';
import { queryKpmfOfficialByRal, queryKpmfOfficialCatalog } from './kpmfSource.ts';
import type {
  FilmProduct,
  FilmSourceReference,
  FixedShopSource,
  MatchCategory,
  RalReferenceColor,
  ResearchSourceLog,
  SearchResponsePayload,
  SimilarityTier,
  TrustLevel,
} from '../src/shared/types.ts';

/**
 * Führt offizielle Herstellerprodukte (z. B. direkt aus kpmf.com/products/) mit
 * Suchschnittstellen-Ergebnissen zusammen. Offizielle Herstellerangaben haben Vorrang.
 */
function mergeOfficialProducts(
  officialProducts: FilmProduct[],
  webProducts: FilmProduct[]
): FilmProduct[] {
  if (officialProducts.length === 0) return webProducts;

  const merged: FilmProduct[] = [];
  const consumedWebIds = new Set<string>();

  for (const off of officialProducts) {
    const offCode = (off.colorCode || '').toLowerCase().replace(/[\s\-_]+/g, '');
    const matchingWeb = webProducts.find((w) => {
      if (w.brand.toLowerCase() !== off.brand.toLowerCase()) return false;
      const wCode = (w.colorCode || '').toLowerCase().replace(/[\s\-_]+/g, '');
      return Boolean(offCode && wCode && (offCode === wCode || wCode.includes(offCode)));
    });

    if (matchingWeb) {
      consumedWebIds.add(matchingWeb.id);
      const combinedSources = [...off.sources];
      for (const s of matchingWeb.sources) {
        if (!combinedSources.some((existing) => existing.url === s.url)) {
          combinedSources.push(s);
        }
      }
      merged.push({
        ...matchingWeb,
        ...off,
        // Ergänze fehlende technische Felder, falls Händler/Datenblatt zusätzliche Werte liefert
        airChannelTech: off.airChannelTech || matchingWeb.airChannelTech,
        adhesiveType: off.adhesiveType || matchingWeb.adhesiveType,
        adhesiveColor: off.adhesiveColor || matchingWeb.adhesiveColor,
        temperatureResistance: off.temperatureResistance || matchingWeb.temperatureResistance,
        applicationTemp: off.applicationTemp || matchingWeb.applicationTemp,
        minApplicationTemp: off.minApplicationTemp || matchingWeb.minApplicationTemp,
        suitableSubstrates: off.suitableSubstrates || matchingWeb.suitableSubstrates,
        datasheetUrl: off.datasheetUrl || matchingWeb.datasheetUrl,
        previewHex: off.previewHex || matchingWeb.previewHex,
        previewHexTrust: off.previewHex ? off.previewHexTrust : matchingWeb.previewHexTrust,
        imageUrl: off.imageUrl || matchingWeb.imageUrl,
        applications:
          off.applications.length > 0 ? off.applications : matchingWeb.applications,
        sources: combinedSources,
      });
    } else {
      merged.push(off);
    }
  }

  for (const w of webProducts) {
    if (!consumedWebIds.has(w.id)) {
      merged.push(w);
    }
  }

  return merged;
}

const USER_AGENT_SHOP =
  'Mozilla/5.0 (compatible; FavelaIndustries-FilmFinder/1.0; +https://favela-industries.local)';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function isAllowedShopHost(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:') return false;
    return FIXED_SHOPS.some(
      (s) => parsed.hostname === `www.${s.domain}` || parsed.hostname === s.domain
    );
  } catch {
    return false;
  }
}

interface DirectShopHit {
  shopName: string;
  shopDomain: string;
  title: string;
  url: string;
  imageUrl: string | null;
  snippet: string | null;
}

interface DirectShopOutcome {
  log: ResearchSourceLog;
  hits: DirectShopHit[];
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT_SHOP,
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
        'Accept-Language': 'de-DE,de;q=0.9,en;q=0.7',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function isDisallowedByRobots(robotsTxt: string, searchPath: string): boolean {
  const lines = robotsTxt.split(/\r?\n/);
  let inGlobalAgent = false;
  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const lower = line.toLowerCase();
    if (lower.startsWith('user-agent:')) {
      const agent = lower.slice('user-agent:'.length).trim();
      inGlobalAgent = agent === '*';
    } else if (inGlobalAgent && lower.startsWith('disallow:')) {
      const disallowed = line.slice('disallow:'.length).trim();
      if (disallowed === '/' || (disallowed && searchPath.startsWith(disallowed))) {
        return true;
      }
    }
  }
  return false;
}

async function querySingleShop(
  shop: FixedShopSource,
  query: string
): Promise<DirectShopOutcome> {
  const checkedAt = new Date().toISOString();
  const searchUrl = shop.searchUrlTemplate.replace('{QUERY}', encodeURIComponent(query));
  const robotsUrl = `${shop.baseUrl}robots.txt`;

  if (!isAllowedShopHost(searchUrl) || !isAllowedShopHost(robotsUrl)) {
    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: shop.baseUrl,
        kind: 'shop',
        status: 'blockiert',
        message: 'Ungültige Ziel-URL außerhalb der freigegebenen Shop-Domains.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }

  // 1. robots.txt prüfen
  try {
    const robotsRes = await fetchWithTimeout(robotsUrl, 2200);
    if (robotsRes.ok) {
      const robotsTxt = await robotsRes.text();
      const searchPath = new URL(searchUrl).pathname;
      if (isDisallowedByRobots(robotsTxt, searchPath)) {
        return {
          log: {
            id: shop.id,
            name: shop.name,
            url: shop.baseUrl,
            kind: 'shop',
            status: 'blockiert',
            message: 'robots.txt untersagt automatisierte Suchabfragen. Ausweichsuche über Suchschnittstelle.',
            resultCount: 0,
            checkedAt,
          },
          hits: [],
        };
      }
    }
  } catch {
    // Falls robots.txt selbst nicht lädt, versuchen wir die Hauptabfrage mit eigenem Timeout
  }

  // 2. Öffentliche Shop-Suchseite abrufen
  try {
    const res = await fetchWithTimeout(searchUrl, 4000);
    if (res.status === 403 || res.status === 429 || res.status === 401) {
      return {
        log: {
          id: shop.id,
          name: shop.name,
          url: searchUrl,
          kind: 'shop',
          status: 'blockiert',
          message: `Direktabfrage blockiert (HTTP ${res.status}). Nutzung der öffentlichen Suchschnittstelle.`,
          resultCount: 0,
          checkedAt,
        },
        hits: [],
      };
    }

    if (!res.ok) {
      return {
        log: {
          id: shop.id,
          name: shop.name,
          url: searchUrl,
          kind: 'shop',
          status: 'nicht_erreichbar',
          message: `Shop-Antwort HTTP ${res.status}.`,
          resultCount: 0,
          checkedAt,
        },
        hits: [],
      };
    }

    const html = await res.text();
    const lowerHtml = html.toLowerCase();
    if (
      lowerHtml.includes('cf-browser-verification') ||
      lowerHtml.includes('just a moment...') ||
      lowerHtml.includes('captcha') ||
      lowerHtml.includes('access denied')
    ) {
      return {
        log: {
          id: shop.id,
          name: shop.name,
          url: searchUrl,
          kind: 'shop',
          status: 'blockiert',
          message: 'Bot-Schutz/Challenge aktiv – automatische Direktabfrage blockiert.',
          resultCount: 0,
          checkedAt,
        },
        hits: [],
      };
    }

    const $ = cheerio.load(html);
    const hits: DirectShopHit[] = [];
    const seenUrls = new Set<string>();

    const selectors = [
      '.product-box',
      '.product-item',
      '.productbox',
      '.card-product',
      '.product-info',
      '.search-result-item',
      'article.product',
      '.cms-listing-col',
    ];

    $(selectors.join(', ')).each((_, el) => {
      if (hits.length >= 8) return;
      const anchor = $(el).find('a[href]').first();
      const rawHref = anchor.attr('href');
      if (!rawHref) return;
      let absUrl: string;
      try {
        absUrl = new URL(rawHref, shop.baseUrl).toString();
      } catch {
        return;
      }
      if (!isAllowedShopHost(absUrl) || seenUrls.has(absUrl)) return;

      const title =
        $(el).find('.product-name, .product-item-link, .title, h2, h3, h4').first().text().trim() ||
        anchor.attr('title')?.trim() ||
        anchor.text().trim();

      if (!title || title.length < 4) return;
      seenUrls.add(absUrl);

      const rawImg =
        $(el).find('img').first().attr('data-src') ||
        $(el).find('img').first().attr('src') ||
        null;
      let absImg: string | null = null;
      if (rawImg) {
        try {
          const parsedImg = new URL(rawImg, shop.baseUrl).toString();
          if (parsedImg.startsWith('https://')) {
            absImg = parsedImg;
          }
        } catch {
          absImg = null;
        }
      }

      const snippet = $(el).find('.product-description, .description, p').first().text().trim() || null;

      hits.push({
        shopName: shop.name,
        shopDomain: shop.domain,
        title: title.replace(/\s+/g, ' ').slice(0, 180),
        url: absUrl,
        imageUrl: absImg,
        snippet: snippet ? snippet.replace(/\s+/g, ' ').slice(0, 260) : null,
      });
    });

    if (hits.length === 0) {
      return {
        log: {
          id: shop.id,
          name: shop.name,
          url: searchUrl,
          kind: 'shop',
          status: 'keine_treffer',
          message: 'Shop erreichbar, aber keine direkt auslesbaren HTML-Treffer für diese Anfrage.',
          resultCount: 0,
          checkedAt,
        },
        hits: [],
      };
    }

    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: searchUrl,
        kind: 'shop',
        status: 'erfolgreich',
        message: `${hits.length} Treffer direkt über die öffentliche Shop-Suche gefunden.`,
        resultCount: hits.length,
        checkedAt,
      },
      hits,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: searchUrl,
        kind: 'shop',
        status: isTimeout ? 'zeitueberschreitung' : 'nicht_erreichbar',
        message: isTimeout
          ? 'Zeitüberschreitung bei der Direktabfrage.'
          : 'Shop-Direktabfrage technisch nicht erreichbar.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }
}

function extractJsonBlock(text: string): unknown {
  const cleaned = text.trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;
  const firstBrace = candidate.indexOf('{');
  const firstBracket = candidate.indexOf('[');
  let start = -1;
  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    start = firstBrace;
  } else if (firstBracket !== -1) {
    start = firstBracket;
  }
  const slice = start >= 0 ? candidate.slice(start) : candidate;
  const lastBrace = slice.lastIndexOf('}');
  const lastBracket = slice.lastIndexOf(']');
  const end = Math.max(lastBrace, lastBracket);
  const finalJson = end >= 0 ? slice.slice(0, end + 1) : slice;
  return JSON.parse(finalJson);
}

function normalizeTrustLevel(val: unknown): TrustLevel {
  if (val === 'Herstellerinformation') return 'Herstellerinformation';
  if (val === 'Händlerinformation') return 'Händlerinformation';
  if (val === 'Visuelle Schätzung') return 'Visuelle Schätzung';
  return 'Nicht bestätigte Information';
}

function coerceNullString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (
    !trimmed ||
    trimmed.toLowerCase() === 'null' ||
    trimmed.toLowerCase() === 'unknown' ||
    trimmed.toLowerCase() === 'unbekannt' ||
    trimmed.toLowerCase() === 'keine angabe'
  ) {
    return null;
  }
  return trimmed;
}

function normalizeBrandAndManufacturer(
  rawManufacturer: string | null,
  rawBrand: string | null
): { manufacturer: string; brand: string } {
  const m = rawManufacturer?.trim() || rawBrand?.trim() || 'Unbekannter Hersteller';
  const b = rawBrand?.trim() || m;
  if (m.toLowerCase().includes('oracal') || b.toLowerCase().includes('oracal')) {
    return { manufacturer: 'ORAFOL', brand: 'ORACAL' };
  }
  if (m.toLowerCase().includes('pwf') || b.toLowerCase().includes('pwf')) {
    return { manufacturer: 'Bruxafol', brand: 'PWF' };
  }
  return { manufacturer: m, brand: b };
}

function sanitizeProduct(
  raw: Record<string, unknown>,
  index: number,
  groundingUrls: Array<{ url: string; title: string }>,
  checkedAt: string
): FilmProduct | null {
  const productName = coerceNullString(raw.productName);
  if (!productName) return null;

  const { manufacturer, brand } = normalizeBrandAndManufacturer(
    coerceNullString(raw.manufacturer),
    coerceNullString(raw.brand)
  );

  const rawSources = Array.isArray(raw.sources) ? raw.sources : [];
  const sources: FilmSourceReference[] = [];
  for (const s of rawSources) {
    if (s && typeof s === 'object') {
      const rec = s as Record<string, unknown>;
      const validUrl = sanitizeHttpUrl(rec.url);
      if (validUrl) {
        const sType =
          rec.sourceType === 'Hersteller'
            ? 'Hersteller'
            : rec.sourceType === 'Händler'
            ? 'Händler'
            : 'Suchindex';
        sources.push({
          sourceName: coerceNullString(rec.sourceName) || new URL(validUrl).hostname,
          sourceType: sType,
          url: validUrl,
          trustLevel: normalizeTrustLevel(rec.trustLevel),
          checkedAt,
          note: coerceNullString(rec.note) ?? undefined,
        });
      }
    }
  }

  const isImageAssetUrl = (u: string | null) =>
    Boolean(u && /\.(?:jpg|jpeg|png|webp|gif|svg)(?:\?.*)?$/i.test(u));

  let primaryUrl = sanitizeHttpUrl(raw.primaryUrl);
  if (isImageAssetUrl(primaryUrl)) {
    primaryUrl = null;
  }
  let primarySourceName = coerceNullString(raw.primarySourceName);

  // Bevorzuge reale Produkt-/Herstellerseiten aus sources oder groundingUrls
  if (!primaryUrl && sources.length > 0) {
    const nonImgSource = sources.find((s) => !isImageAssetUrl(s.url));
    if (nonImgSource) {
      primaryUrl = nonImgSource.url;
      primarySourceName = primarySourceName || nonImgSource.sourceName;
    }
  }

  if (!primaryUrl && groundingUrls.length > 0) {
    const pageChunks = groundingUrls.filter((g) => !isImageAssetUrl(g.url));
    const pool = pageChunks.length > 0 ? pageChunks : groundingUrls;
    const matchedChunk = pool.find((g) => {
      const t = g.title.toLowerCase();
      return (
        t.includes(brand.toLowerCase()) ||
        (raw.colorCode && t.includes(String(raw.colorCode).toLowerCase()))
      );
    });
    const fallbackChunk = matchedChunk || pool[index % pool.length];
    primaryUrl = fallbackChunk.url;
    primarySourceName = primarySourceName || fallbackChunk.title || new URL(fallbackChunk.url).hostname;
  }

  if (!primaryUrl) return null;
  if (!primarySourceName) {
    primarySourceName = new URL(primaryUrl).hostname.replace(/^www\./, '');
  }

  if (sources.length === 0) {
    sources.push({
      sourceName: primarySourceName,
      sourceType: primarySourceName.includes('sign-wrap') ||
        primarySourceName.includes('folienlager') ||
        primarySourceName.includes('groener-schulze') ||
        primarySourceName.includes('foliencenter24')
        ? 'Händler'
        : 'Hersteller',
      url: primaryUrl,
      trustLevel: normalizeTrustLevel(raw.trustLevel),
      checkedAt,
    });
  }

  // Lab-Werte nur übernehmen, wenn gültige Zahlen vorhanden sind
  let labValues: FilmProduct['labValues'] = null;
  if (raw.labValues && typeof raw.labValues === 'object') {
    const lv = raw.labValues as Record<string, unknown>;
    if (
      typeof lv.l === 'number' &&
      typeof lv.a === 'number' &&
      typeof lv.b === 'number' &&
      !Number.isNaN(lv.l) &&
      !Number.isNaN(lv.a) &&
      !Number.isNaN(lv.b)
    ) {
      labValues = {
        l: Number(lv.l.toFixed(2)),
        a: Number(lv.a.toFixed(2)),
        b: Number(lv.b.toFixed(2)),
        source: normalizeTrustLevel(lv.source ?? raw.trustLevel),
      };
    }
  }

  const previewHexRaw = coerceNullString(raw.previewHex);
  const previewHex =
    previewHexRaw && /^#[0-9a-fA-F]{6}$/.test(previewHexRaw) ? previewHexRaw.toUpperCase() : null;

  const applications = Array.isArray(raw.applications)
    ? raw.applications.filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
    : [];

  const conflicts = Array.isArray(raw.conflicts)
    ? raw.conflicts.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    : [];

  const similarityTierRaw = coerceNullString(raw.ralSimilarityTier);
  const validTiers: SimilarityTier[] = [
    'Sehr hohe Ähnlichkeit',
    'Hohe Ähnlichkeit',
    'Mittlere Ähnlichkeit',
    'Geringe Ähnlichkeit',
  ];
  const ralSimilarityTier = validTiers.includes(similarityTierRaw as SimilarityTier)
    ? (similarityTierRaw as SimilarityTier)
    : undefined;

  const matchCatRaw = coerceNullString(raw.matchCategory);
  const validMatchCats: MatchCategory[] = [
    'Messtechnisch vergleichbar',
    'Visuell ähnlich',
    'Ähnliche Farbrichtung',
    'Keine ausreichenden Daten',
  ];
  const matchCategory = validMatchCats.includes(matchCatRaw as MatchCategory)
    ? (matchCatRaw as MatchCategory)
    : undefined;

  return {
    id: `${brand.toLowerCase().replace(/[^a-z0-9]/g, '')}-${(coerceNullString(raw.colorCode) || index).toString().toLowerCase().replace(/[^a-z0-9]/g, '')}-${index}`,
    manufacturer,
    brand,
    series: coerceNullString(raw.series),
    productName,
    articleNumber: coerceNullString(raw.articleNumber),
    colorCode: coerceNullString(raw.colorCode),
    colorName: coerceNullString(raw.colorName),
    description: coerceNullString(raw.description),
    category: coerceNullString(raw.category),
    imageUrl: sanitizeHttpUrl(raw.imageUrl),
    previewHex,
    previewHexTrust: previewHex ? normalizeTrustLevel(raw.previewHexTrust ?? 'Visuelle Schätzung') : null,
    labValues,
    finish: coerceNullString(raw.finish),
    glossLevel: coerceNullString(raw.glossLevel),
    metallicEffect: coerceNullString(raw.metallicEffect),
    structureType: coerceNullString(raw.structureType),
    filmType: coerceNullString(raw.filmType),
    material: coerceNullString(raw.material),
    thickness: coerceNullString(raw.thickness),
    adhesiveType: coerceNullString(raw.adhesiveType),
    airChannelTech: coerceNullString(raw.airChannelTech),
    adhesiveColor: coerceNullString(raw.adhesiveColor),
    protectiveLaminate: coerceNullString(raw.protectiveLaminate),
    temperatureResistance: coerceNullString(raw.temperatureResistance),
    applicationTemp: coerceNullString(raw.applicationTemp),
    minApplicationTemp: coerceNullString(raw.minApplicationTemp),
    outdoorDurability: coerceNullString(raw.outdoorDurability),
    manufacturerLifespan: coerceNullString(raw.manufacturerLifespan),
    processingNotes: coerceNullString(raw.processingNotes),
    suitableSubstrates: coerceNullString(raw.suitableSubstrates),
    applications,
    datasheetUrl: sanitizeHttpUrl(raw.datasheetUrl),
    primaryUrl,
    primarySourceName,
    trustLevel: normalizeTrustLevel(raw.trustLevel),
    sources,
    conflicts,
    checkedAt,
    ralSimilarityTier,
    finishDifferences: coerceNullString(raw.finishDifferences),
    matchCategory,
    visualSimilarityReason: coerceNullString(raw.visualSimilarityReason),
  };
}

function extractGroundingUrls(response: unknown): Array<{ url: string; title: string }> {
  const out: Array<{ url: string; title: string }> = [];
  const seen = new Set<string>();
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
      };
    }>;
  };
  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const ch of chunks) {
    const uri = sanitizeHttpUrl(ch?.web?.uri);
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      out.push({
        url: uri,
        title: ch?.web?.title?.trim() || new URL(uri).hostname,
      });
    }
  }
  return out;
}

const MANUFACTURER_LIST_TEXT = MANUFACTURERS.map((m) =>
  m.parentManufacturer ? `${m.name} (Produktmarke von ${m.parentManufacturer})` : m.name
).join(', ');

const SHOP_LIST_TEXT = FIXED_SHOPS.map((s) => s.baseUrl).join(', ');

const JSON_SCHEMA_GUIDANCE = `
Gib AUSSCHLIESSLICH ein valides JSON-Objekt im Format:
{
  "products": [
    {
      "manufacturer": "string (bei ORACAL immer ORAFOL)",
      "brand": "string (z.B. ORACAL, HEXIS, 3M, Avery Dennison, KPMF, STEK, APA JP Wrap, TeckWrap, Mactac, PWF, Arlon, KKvinyl, Brawix, ImagePerfect, Bruxafol, TwentyWraps)",
      "series": "string | null",
      "productName": "string (exakter Produktname aus den Quellen)",
      "articleNumber": "string | null",
      "colorCode": "string | null (Originale Farbnummer des Herstellers exakt beibehalten, z.B. 970-070)",
      "colorName": "string | null",
      "description": "string | null",
      "category": "string | null",
      "imageUrl": "string | null (nur öffentlich verifizierte Bild-URL aus den Ergebnissen oder null)",
      "previewHex": "string | null (#RRGGBB nur zur visuellen Vorschau falls bekannt)",
      "previewHexTrust": "Herstellerinformation | Händlerinformation | Visuelle Schätzung | null",
      "labValues": { "l": number, "a": number, "b": number, "source": "Herstellerinformation | Händlerinformation" } | null,
      "finish": "string | null (z.B. Glänzend, Hochglänzend, Matt, Seidenmatt, Satin, Metallic, Matt Metallic, Chrom, Carbonoptik, Gebürstete Optik, Strukturfolie, Glitzer, Perleffekt, Color Flow)",
      "glossLevel": "string | null",
      "metallicEffect": "string | null",
      "structureType": "string | null",
      "filmType": "string | null (gegossen, polymer-kalandriert, monomer-kalandriert, TPU oder sonstige)",
      "material": "string | null",
      "thickness": "string | null (z.B. 110 µm)",
      "adhesiveType": "string | null",
      "airChannelTech": "string | null (z.B. RapidAir, Easy Apply RS, Comply, HEX'Press, Airelease)",
      "adhesiveColor": "string | null",
      "protectiveLaminate": "string | null",
      "temperatureResistance": "string | null",
      "applicationTemp": "string | null",
      "minApplicationTemp": "string | null",
      "outdoorDurability": "string | null",
      "manufacturerLifespan": "string | null",
      "processingNotes": "string | null",
      "suitableSubstrates": "string | null",
      "applications": ["string"],
      "datasheetUrl": "string | null (nur echter öffentlicher Link zum technischen Datenblatt falls gefunden)",
      "primaryUrl": "string (echte gefundene Produkt-/Hersteller-URL)",
      "primarySourceName": "string (z.B. sign-wrap.de, folienlager.com, groener-schulze.com, foliencenter24.com, orafol.com)",
      "trustLevel": "Herstellerinformation | Händlerinformation | Nicht bestätigte Information | Visuelle Schätzung",
      "sources": [
        {
          "sourceName": "string",
          "sourceType": "Hersteller | Händler | Suchindex",
          "url": "string",
          "trustLevel": "Herstellerinformation | Händlerinformation | Nicht bestätigte Information",
          "note": "string | null"
        }
      ],
      "conflicts": ["string (nur falls unterschiedliche Quellen widersprüchliche Daten nennen)"]
    }
  ],
  "warnings": ["string"]
}
`.trim();

/**
 * 1. Hauptsuche: Foliennummern-, Farbnamen- und Serien-Recherche über alle Hersteller + 4 Shops
 */
export async function performFilmSearch(rawQuery: string): Promise<SearchResponsePayload> {
  const checkedAt = new Date().toISOString();
  const query = rawQuery.trim();
  const normalizedVariants = buildSearchVariants(query);
  const detectedHints = detectQueryHints(query);

  // Parallele Direktabfrage der 4 festen Shops + offizieller KPMF-Produktkatalog (kpmf.com/products/)
  const [shopResults, kpmfResult] = await Promise.all([
    Promise.all(
      FIXED_SHOPS.map((shop) => querySingleShop(shop, normalizedVariants[0] || query))
    ),
    queryKpmfOfficialCatalog(query, normalizedVariants, checkedAt),
  ]);
  const sourceLogs: ResearchSourceLog[] = [...shopResults.map((r) => r.log), kpmfResult.log];
  const directHits = shopResults.flatMap((r) => r.hits);

  const ai = getGeminiClient();
  if (!ai) {
    return {
      query,
      normalizedVariants,
      detectedHints,
      products: kpmfResult.products,
      sourceLogs: [
        ...sourceLogs,
        {
          id: 'gemini-search',
          name: 'Öffentliche Web-Suchschnittstelle (Hersteller & Shops)',
          url: 'https://www.google.com',
          kind: 'suchdienst',
          status: 'nicht_erreichbar',
          message:
            'Kein serverseitiger GEMINI_API_KEY konfiguriert. Bitte API-Schlüssel in den Umgebungsvariablen hinterlegen.',
          resultCount: 0,
          checkedAt,
        },
      ],
      checkedAt,
      warnings: [
        'Die öffentliche Web-Suchschnittstelle steht aktuell ohne API-Schlüssel nicht zur Verfügung.',
      ],
      error: kpmfResult.products.length > 0 ? undefined : 'GEMINI_API_KEY fehlt auf dem Server.',
    };
  }

  const kpmfContext =
    kpmfResult.products.length > 0
      ? `\nBereits direkt aus dem offiziellen KPMF-Herstellerkatalog (https://www.kpmf.com/products/) geladene Produkte:\n${JSON.stringify(
          kpmfResult.products.map((p) => ({
            productName: p.productName,
            colorCode: p.colorCode,
            thickness: p.thickness,
            filmType: p.filmType,
            durability: p.outdoorDurability,
            url: p.primaryUrl,
          })),
          null,
          2
        )}`
      : '';

  const directHitsContext =
    (directHits.length > 0
      ? `\nBereits direkt aus den Shops gefundene Treffer (mit verifizieren und anreichern):\n${JSON.stringify(directHits, null, 2)}`
      : '\nDie direkte HTML-Abfrage der Shop-Suchseiten lieferte keine direkt lesbaren Produktkarten oder war durch Bot-Schutz/robots.txt eingeschränkt. Recherchiere daher gezielt über die Google-Suche auf diesen Domains und den offiziellen Herstellerseiten.') +
    kpmfContext;

  const prompt = `
Du bist ein technischer Recherche-Assistent für das Fahrzeugfolier-Unternehmen FAVELA INDUSTRIES.
Recherchiere ECHTE, öffentlich verfügbare Informationen zu folgender Folien-Suchanfrage:

Suchbegriff: "${query}"
Normalisierte Suchvarianten (mit/ohne Bindestrich/Leerzeichen): ${normalizedVariants.join(', ')}
Erkannte mögliche Serien-/Markenhinweise (Suche trotzdem ÜBER ALLE Hersteller): ${detectedHints.join('; ') || 'Keine Vorab-Einschränkung'}

Zu berücksichtigende Hersteller/Marken:
${MANUFACTURER_LIST_TEXT}

Priorisierte Online-Shops & offizielle Herstellerquellen:
${SHOP_LIST_TEXT}, https://www.kpmf.com/products/ (offizieller KPMF-Produktkatalog) sowie die offiziellen Hersteller-Webseiten und technische Datenblätter.
${directHitsContext}

STRENGE REGELN:
1. Erfinde NIEMALS Produkte, Farbnummern, technische Daten oder URLs.
2. Wenn technische Werte (z.B. Materialstärke, Temperaturbeständigkeit, Klebstoff, Haltbarkeit) nicht zweifelsfrei aus den gefundenen Quellen hervorgehen, setze das jeweilige Feld zwingend auf null! Schätze niemals technische Werte.
3. Prüfe über ALLE Hersteller hinweg – bei mehrdeutigen Nummern (z. B. ohne Serienangabe) zeige alle passenden Treffer verschiedener Hersteller an.
4. Behalte die originale Hersteller-Farbnummer exakt bei (z.B. 970-070, HX20B04B, SW900-190-O).
5. ORACAL immer als brand: "ORACAL", manufacturer: "ORAFOL" führen.
6. Offizielle Herstellerangaben haben Vorrang vor Händlerangaben. Wenn Quellen widersprüchliche Daten liefern (z. B. unterschiedliche Haltbarkeit oder Materialstärke), dokumentiere dies in "conflicts".
7. Setze "labValues" NUR auf konkrete Zahlenwerte, wenn tatsächlich verifizierte CIELAB-Messwerte aus einer technischen Quelle vorliegen, sonst IMMER null!
8. Gib die Antwort auf Deutsch.

${JSON_SCHEMA_GUIDANCE}
`.trim();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const groundingUrls = extractGroundingUrls(response);
    const parsed = extractJsonBlock(response.text ?? '{}') as {
      products?: Array<Record<string, unknown>>;
      warnings?: string[];
    };

    const rawProducts = Array.isArray(parsed.products) ? parsed.products : [];
    const webProducts = rawProducts
      .map((item, idx) => sanitizeProduct(item, idx, groundingUrls, checkedAt))
      .filter((p): p is FilmProduct => p !== null);

    // Ergänze Bild-URLs aus directHits falls passend
    for (const prod of webProducts) {
      if (!prod.imageUrl) {
        const hit = directHits.find(
          (h) =>
            h.imageUrl &&
            (prod.colorCode ? h.title.toLowerCase().includes(prod.colorCode.toLowerCase()) : false)
        );
        if (hit?.imageUrl) {
          prod.imageUrl = hit.imageUrl;
        }
      }
    }

    const products = mergeOfficialProducts(kpmfResult.products, webProducts);

    sourceLogs.push({
      id: 'gemini-grounding',
      name: 'Öffentliche Suchschnittstelle (Google Search Grounding: Shops & Hersteller)',
      url: 'https://www.google.com',
      kind: 'suchdienst',
      status: webProducts.length > 0 ? 'suchschnittstelle' : 'keine_treffer',
      message:
        webProducts.length > 0
          ? `${webProducts.length} Produkte über ${groundingUrls.length} verifizierte Webquellen recherchiert.`
          : 'Suchschnittstelle abgefragt, keine zusätzlichen Folientreffer in den Webquellen.',
      resultCount: webProducts.length,
      checkedAt,
    });

    return {
      query,
      normalizedVariants,
      detectedHints,
      products,
      sourceLogs,
      checkedAt,
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unbekannter Fehler bei der Suchschnittstelle';
    const isRateLimit = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
    sourceLogs.push({
      id: 'gemini-grounding',
      name: 'Öffentliche Suchschnittstelle (Google Search Grounding)',
      url: 'https://www.google.com',
      kind: 'suchdienst',
      status: isRateLimit ? 'blockiert' : 'nicht_erreichbar',
      message: isRateLimit
        ? 'API-Anfragelimit (Quota/429) erreicht. Bitte später erneut versuchen.'
        : `Suchschnittstelle nicht erreichbar: ${msg}`,
      resultCount: 0,
      checkedAt,
    });

    return {
      query,
      normalizedVariants,
      detectedHints,
      products: kpmfResult.products,
      sourceLogs,
      checkedAt,
      warnings: ['Externe Web-Suchschnittstelle konnte Anfrage nicht abschließen.'],
      error:
        kpmfResult.products.length > 0
          ? undefined
          : isRateLimit
          ? 'API-Limit erreicht. Bitte kurz warten und erneut suchen.'
          : 'Suchdienst aktuell nicht erreichbar.',
    };
  }
}

/**
 * 2. RAL Finder: Sucht passende Folien aller Hersteller & 4 Shops für eine RAL Classic / RAL Design Nummer
 */
export async function performRalSearch(rawRalQuery: string): Promise<SearchResponsePayload> {
  const checkedAt = new Date().toISOString();
  const query = rawRalQuery.trim();
  const ralRef: RalReferenceColor | null = parseRalQuery(query);

  const [shopResults, kpmfRalResult] = await Promise.all([
    Promise.all(
      FIXED_SHOPS.map((shop) =>
        querySingleShop(shop, ralRef ? ralRef.code : query)
      )
    ),
    queryKpmfOfficialByRal(ralRef, query, checkedAt),
  ]);
  const sourceLogs: ResearchSourceLog[] = [...shopResults.map((r) => r.log), kpmfRalResult.log];

  const ai = getGeminiClient();
  if (!ai) {
    return {
      query,
      normalizedVariants: ralRef ? [ralRef.code, ralRef.numericCode, ralRef.nameDe] : [query],
      detectedHints: ralRef ? [`${ralRef.code} – ${ralRef.nameDe} (${ralRef.system})`] : [],
      products: kpmfRalResult.products,
      sourceLogs: [
        ...sourceLogs,
        {
          id: 'gemini-ral',
          name: 'Öffentliche Web-Suchschnittstelle (RAL-Zuordnung)',
          url: 'https://www.google.com',
          kind: 'suchdienst',
          status: 'nicht_erreichbar',
          message: 'Kein serverseitiger GEMINI_API_KEY konfiguriert.',
          resultCount: 0,
          checkedAt,
        },
      ],
      checkedAt,
      ralReference: ralRef,
      warnings: ['GEMINI_API_KEY fehlt auf dem Server.'],
      error: kpmfRalResult.products.length > 0 ? undefined : 'GEMINI_API_KEY fehlt auf dem Server.',
    };
  }

  const ralDescription = ralRef
    ? `${ralRef.code} (${ralRef.nameDe} / ${ralRef.nameEn}), System: ${ralRef.system}, Referenz-Hex: ${ralRef.hex}, CIELAB (L*=${ralRef.lab.l}, a*=${ralRef.lab.a}, b*=${ralRef.lab.b})`
    : `Eingabe "${query}" (kein exakter Treffer in lokaler RAL-Classic-Referenz, prüfe RAL Classic/Design online)`;

  const prompt = `
Du bist ein technischer Farb- und Folien-Rechercheur für FAVELA INDUSTRIES (Fahrzeugfolierung).
Aufgabe: Finde reale FAHRZEUGFOLIEN (Car-Wrapping-Folien & KFZ-Plotterfolien) aller gelisteten Hersteller, die dem gesuchten RAL-Farbton möglichst nahekommen.

Gesuchter RAL-Farbton: ${ralDescription}

Zu berücksichtigende Hersteller/Marken:
${MANUFACTURER_LIST_TEXT}

Zu durchsuchende Shops & Herstellerquellen:
${SHOP_LIST_TEXT}, https://www.kpmf.com/products/ (offizieller KPMF-Produktkatalog inkl. RAL-Referenzen) sowie offizielle RAL-zu-Folien-Vergleichslisten und Car-Wrap-Kataloge der Hersteller (z. B. ORACAL 970/751, HEXIS HX20000/HX30000, Avery Dennison SW900, 3M 2080, KPMF K75400/K75500, Arlon, Mactac TF900, ImagePerfect, APA JP Wrap, STEK DYNO, TeckWrap, PWF, Bruxafol, KKvinyl, Brawix, TwentyWraps).

STRENGE WISSENSCHAFTLICHE REGELN FÜR DEN FARBVERGLEICH:
1. Liefere 6 bis 10 reale, existierende Fahrzeugfolien verschiedener Hersteller, falls verfügbar. Priorisiere echte Car-Wrap- und KFZ-Folien vor reinen Architektur-/Fassadenfolien.
2. Erfinde KEINE RAL-Zuordnungen und keine Messwerte!
3. Setze "labValues" NUR dann, wenn in den Quellen tatsächlich verifizierte CIELAB-Messwerte für die Folie angegeben sind. Wenn keine Messwerte vorliegen, setze "labValues": null.
4. "primaryUrl" muss immer eine echte Webseiten-/Produkt-URL sein, niemals eine reine Bild-URL (.jpg/.png).
5. Setze in jedem Ergebnis zusätzlich folgende Felder:
   - "ralSimilarityTier": "Sehr hohe Ähnlichkeit" | "Hohe Ähnlichkeit" | "Mittlere Ähnlichkeit" | "Geringe Ähnlichkeit"
   - "finishDifferences": konkrete Unterschiede durch Glanzgrad, Metallic-Effekt, Perleffekt oder Struktur (z.B. "Folie ist Seidenmatt mit feinem Metallic-Anteil vs. RAL Unifarbton")
   - "visualSimilarityReason": kurze sachliche Begründung (z.B. "Laut ORAFOL/Händlerangaben nächste Entsprechung zu RAL 7016 Anthrazitgrau")
6. Kennzeichne "trustLevel" ehrlich (Herstellerinformation / Händlerinformation / Visuelle Schätzung).
7. Setze fehlende technische Werte konsequent auf null.

${JSON_SCHEMA_GUIDANCE}
`.trim();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const groundingUrls = extractGroundingUrls(response);
    const parsed = extractJsonBlock(response.text ?? '{}') as {
      products?: Array<Record<string, unknown>>;
      warnings?: string[];
    };

    const rawProducts = Array.isArray(parsed.products) ? parsed.products : [];
    const products: FilmProduct[] = [];

    for (let i = 0; i < rawProducts.length; i++) {
      const sanitized = sanitizeProduct(rawProducts[i], i, groundingUrls, checkedAt);
      if (!sanitized) continue;

      // Berechne Delta E 2000 NUR, wenn sowohl RAL-Referenz als auch Folie verlässliche Lab-Messwerte besitzen!
      if (ralRef && sanitized.labValues) {
        const dE = calculateDeltaE2000(ralRef.lab, sanitized.labValues);
        sanitized.deltaE2000 = dE;
        sanitized.deltaEMethod = 'CIEDE2000 (Lab-Messwerte)';
        sanitized.ralSimilarityTier = classifySimilarityTier(dE);
      } else {
        sanitized.deltaE2000 = null;
        sanitized.deltaEMethod = 'Visuelle Ähnlichkeitsschätzung (unverbindlich)';
        if (!sanitized.ralSimilarityTier) {
          sanitized.ralSimilarityTier = 'Mittlere Ähnlichkeit';
        }
      }

      products.push(sanitized);
    }

    const mergedRalProducts = mergeOfficialProducts(kpmfRalResult.products, products);

    // Sortierung nach Ähnlichkeitstier und ggf. Delta E 2000
    const tierOrder: Record<SimilarityTier, number> = {
      'Sehr hohe Ähnlichkeit': 1,
      'Hohe Ähnlichkeit': 2,
      'Mittlere Ähnlichkeit': 3,
      'Geringe Ähnlichkeit': 4,
    };
    mergedRalProducts.sort((a, b) => {
      const tierDiff =
        (tierOrder[a.ralSimilarityTier ?? 'Mittlere Ähnlichkeit'] ?? 3) -
        (tierOrder[b.ralSimilarityTier ?? 'Mittlere Ähnlichkeit'] ?? 3);
      if (tierDiff !== 0) return tierDiff;
      if (a.deltaE2000 != null && b.deltaE2000 != null) {
        return a.deltaE2000 - b.deltaE2000;
      }
      if (a.deltaE2000 != null) return -1;
      if (b.deltaE2000 != null) return 1;
      return 0;
    });

    sourceLogs.push({
      id: 'gemini-ral-grounding',
      name: 'Öffentliche Suchschnittstelle (RAL-Farbvergleich über Hersteller & Shops)',
      url: 'https://www.google.com',
      kind: 'suchdienst',
      status: products.length > 0 ? 'suchschnittstelle' : 'keine_treffer',
      message: `${products.length} mögliche Folien-Entsprechungen über ${groundingUrls.length} Webquellen ermittelt.`,
      resultCount: products.length,
      checkedAt,
    });

    return {
      query,
      normalizedVariants: ralRef ? [ralRef.code, ralRef.numericCode, ralRef.nameDe] : [query],
      detectedHints: ralRef ? [`${ralRef.code} – ${ralRef.nameDe} (${ralRef.system})`] : [],
      products: mergedRalProducts,
      sourceLogs,
      checkedAt,
      ralReference: ralRef,
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unbekannter Fehler';
    const isRateLimit = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
    sourceLogs.push({
      id: 'gemini-ral-grounding',
      name: 'Öffentliche Suchschnittstelle (RAL-Farbvergleich)',
      url: 'https://www.google.com',
      kind: 'suchdienst',
      status: isRateLimit ? 'blockiert' : 'nicht_erreichbar',
      message: isRateLimit ? 'API-Limit erreicht.' : `Fehler: ${msg}`,
      resultCount: 0,
      checkedAt,
    });

    return {
      query,
      normalizedVariants: [query],
      detectedHints: [],
      products: kpmfRalResult.products,
      sourceLogs,
      checkedAt,
      ralReference: ralRef,
      warnings: ['RAL-Recherche konnte nicht abgeschlossen werden.'],
      error:
        kpmfRalResult.products.length > 0
          ? undefined
          : isRateLimit
          ? 'API-Limit erreicht.'
          : 'Suchdienst nicht erreichbar.',
    };
  }
}

/**
 * 3. Film Match: Findet herstellerübergreifende Alternativen zu einer ausgewählten Ausgangsfolie
 */
export async function performFilmMatchSearch(sourceFilm: {
  brand: string;
  productName: string;
  colorCode: string | null;
  colorName: string | null;
  finish: string | null;
}): Promise<SearchResponsePayload> {
  const checkedAt = new Date().toISOString();
  const queryLabel = `${sourceFilm.brand} ${sourceFilm.colorCode ?? ''} ${sourceFilm.colorName ?? sourceFilm.productName}`.trim();

  const ai = getGeminiClient();
  if (!ai) {
    return {
      query: queryLabel,
      normalizedVariants: [queryLabel],
      detectedHints: [],
      products: [],
      sourceLogs: [
        {
          id: 'gemini-match',
          name: 'Öffentliche Suchschnittstelle (Film Match)',
          url: 'https://www.google.com',
          kind: 'suchdienst',
          status: 'nicht_erreichbar',
          message: 'Kein serverseitiger GEMINI_API_KEY konfiguriert.',
          resultCount: 0,
          checkedAt,
        },
      ],
      checkedAt,
      warnings: ['GEMINI_API_KEY fehlt auf dem Server.'],
      error: 'GEMINI_API_KEY fehlt auf dem Server.',
    };
  }

  const prompt = `
Du bist ein technischer Farbvergleichs-Spezialist für FAVELA INDUSTRIES.
Aufgabe: Finde für die folgende Ausgangsfolie möglichst ähnliche bzw. vergleichbare Alternativfolien ANDERER Hersteller (Cross-Reference / Herstellerübergreifender Farbvergleich).

Ausgangsfolie:
- Marke/Hersteller: ${sourceFilm.brand}
- Produkt: ${sourceFilm.productName}
- Farbnummer: ${sourceFilm.colorCode ?? 'k. A.'}
- Farbname: ${sourceFilm.colorName ?? 'k. A.'}
- Oberfläche/Finish: ${sourceFilm.finish ?? 'k. A.'}

Suche Alternativen bei anderen Herstellern aus dieser Liste:
${MANUFACTURER_LIST_TEXT}
sowie in den Shops ${SHOP_LIST_TEXT} und dem offiziellen KPMF-Produktkatalog https://www.kpmf.com/products/.

STRENGE REGELN:
1. Liefere 3 bis 6 reale, existierende Alternativfolien anderer Hersteller (schließe ${sourceFilm.brand} selbst als Duplikat aus, außer eine völlig andere Serie).
2. Klassifiziere JEDES Ergebnis ehrlich mit dem Feld "matchCategory":
   - "Messtechnisch vergleichbar" (nur wenn verifizierte Lab/Spektralwerte übereinstimmen)
   - "Visuell ähnlich" (bekannte visuelle Entsprechung in Händler-/Folierer-Cross-Reference)
   - "Ähnliche Farbrichtung" (gleiche Farbfamilie, abweichender Glanz/Metallic/Effekt)
   - "Keine ausreichenden Daten" (wenn unklar)
3. Setze "finishDifferences" mit konkreten Hinweisen zu Farbton, Helligkeit, Sättigung, Oberfläche, Glanzgrad, Metallic-Effekt, Struktur und Folientyp.
4. Erfinde KEINE Farbzuordnungen und keine nicht belegten Messwerte ("labValues": null falls nicht belegt).

${JSON_SCHEMA_GUIDANCE}
`.trim();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const groundingUrls = extractGroundingUrls(response);
    const parsed = extractJsonBlock(response.text ?? '{}') as {
      products?: Array<Record<string, unknown>>;
      warnings?: string[];
    };

    const rawProducts = Array.isArray(parsed.products) ? parsed.products : [];
    const products = rawProducts
      .map((item, idx) => sanitizeProduct(item, idx, groundingUrls, checkedAt))
      .filter((p): p is FilmProduct => p !== null);

    return {
      query: queryLabel,
      normalizedVariants: [queryLabel],
      detectedHints: [],
      products,
      sourceLogs: [
        {
          id: 'gemini-match-grounding',
          name: 'Öffentliche Suchschnittstelle (Herstellerübergreifendes Film-Matching)',
          url: 'https://www.google.com',
          kind: 'suchdienst',
          status: products.length > 0 ? 'suchschnittstelle' : 'keine_treffer',
          message: `${products.length} herstellerübergreifende Vergleichsfolien über ${groundingUrls.length} Webquellen ermittelt.`,
          resultCount: products.length,
          checkedAt,
        },
      ],
      checkedAt,
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings : [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unbekannter Fehler';
    return {
      query: queryLabel,
      normalizedVariants: [queryLabel],
      detectedHints: [],
      products: [],
      sourceLogs: [
        {
          id: 'gemini-match-grounding',
          name: 'Öffentliche Suchschnittstelle (Film Match)',
          url: 'https://www.google.com',
          kind: 'suchdienst',
          status: 'nicht_erreichbar',
          message: `Fehler bei Vergleichsrecherche: ${msg}`,
          resultCount: 0,
          checkedAt,
        },
      ],
      checkedAt,
      warnings: ['Film-Match-Recherche fehlgeschlagen.'],
      error: 'Vergleichsrecherche konnte nicht ausgeführt werden.',
    };
  }
}
