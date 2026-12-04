import * as cheerio from 'cheerio';
import type { FilmProduct, RalReferenceColor, ResearchSourceLog } from '../src/shared/types.ts';

const KPMF_ORIGIN = 'https://www.kpmf.com';
const KPMF_PRODUCTS_URL = 'https://www.kpmf.com/products/';
const KPMF_ROBOTS_URL = 'https://www.kpmf.com/robots.txt';
const USER_AGENT_KPMF =
  'Mozilla/5.0 (compatible; FavelaIndustries-FilmFinder/1.0; +https://favela-industries.local)';

const DE_TO_EN_COLOR_TERMS: Record<string, string[]> = {
  schwarz: ['black', 'obsidian', 'onyx', 'stealth'],
  weiß: ['white', 'chalk', 'pearl'],
  weiss: ['white', 'chalk', 'pearl'],
  grau: ['grey', 'gray', 'graphite', 'anthracite', 'slate', 'titanium', 'charcoal'],
  anthrazit: ['anthracite', 'charcoal', 'graphite', 'grey', 'gray', 'slate', 'gunmetal'],
  silber: ['silver', 'aluminium', 'aluminum', 'chrome'],
  rot: ['red', 'crimson', 'ruby', 'vengeance', 'flame', 'carmine'],
  blau: ['blue', 'cobalt', 'sapphire', 'azure', 'navy', 'indigo', 'teal'],
  grün: ['green', 'emerald', 'moss', 'olive', 'mint', 'tundra', 'safari'],
  gruen: ['green', 'emerald', 'moss', 'olive', 'mint', 'tundra', 'safari'],
  gelb: ['yellow', 'gold', 'honey', 'solar', 'amber'],
  orange: ['orange', 'ember', 'copper'],
  braun: ['brown', 'bronze', 'copper', 'coffee', 'espresso'],
  violett: ['violet', 'purple', 'amethyst', 'plum'],
  lila: ['purple', 'violet', 'lilac'],
  rosa: ['pink', 'rose', 'magenta'],
  türkis: ['teal', 'turquoise', 'cyan'],
  tuerkis: ['teal', 'turquoise', 'cyan'],
  matt: ['matt', 'matte'],
  glänzend: ['gloss', 'glossy'],
  glaenzend: ['gloss', 'glossy'],
  seidenmatt: ['satin'],
  satin: ['satin'],
  perl: ['pearl', 'pearlescent', 'iridescent'],
  chrom: ['chrome'],
  carbon: ['carbon'],
  lackschutz: ['ppf', 'protection', 'polyurethane'],
};

interface KpmfCatalogRow {
  title: string;
  url: string;
  colorCode: string | null;
  constructionRaw: string | null;
  swatchImageUrl: string | null;
  swatchHex: string | null;
}

export interface KpmfLookupResult {
  log: ResearchSourceLog;
  products: FilmProduct[];
}

function isAllowedKpmfUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.kpmf.com' || parsed.hostname === 'kpmf.com')
    );
  } catch {
    return false;
  }
}

async function fetchKpmf(url: string, timeoutMs: number): Promise<Response> {
  if (!isAllowedKpmfUrl(url)) {
    throw new Error('Ungültige KPMF-URL außerhalb der freigegebenen Domain.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT_KPMF,
        Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
        'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function isDisallowedByRobots(robotsTxt: string, targetPath: string): boolean {
  const lines = robotsTxt.split(/\r?\n/);
  let inGlobal = false;
  for (const rawLine of lines) {
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;
    const lower = line.toLowerCase();
    if (lower.startsWith('user-agent:')) {
      inGlobal = lower.slice('user-agent:'.length).trim() === '*';
    } else if (inGlobal && lower.startsWith('disallow:')) {
      const rule = line.slice('disallow:'.length).trim();
      if (rule === '/' || (rule && targetPath.startsWith(rule))) {
        return true;
      }
    }
  }
  return false;
}

function parseStyleSwatch(styleAttr: string | undefined): {
  swatchImageUrl: string | null;
  swatchHex: string | null;
} {
  if (!styleAttr) return { swatchImageUrl: null, swatchHex: null };
  let swatchImageUrl: string | null = null;
  let swatchHex: string | null = null;

  const urlMatch = styleAttr.match(/url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
  if (urlMatch?.[1]) {
    try {
      const abs = new URL(urlMatch[1], KPMF_ORIGIN).toString();
      if (isAllowedKpmfUrl(abs)) {
        swatchImageUrl = abs;
      }
    } catch {
      swatchImageUrl = null;
    }
  }

  const hexMatch = styleAttr.match(/background-color:\s*(#[0-9a-fA-F]{6})/i);
  if (hexMatch?.[1]) {
    swatchHex = hexMatch[1].toUpperCase();
  }

  return { swatchImageUrl, swatchHex };
}

function mapConstructionToFilmType(raw: string | null): string | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower.includes('cast')) return 'gegossen';
  if (lower.includes('polyurethane') || lower.includes('tpu') || lower.includes('ppf')) {
    return 'TPU';
  }
  if (lower.includes('polymeric')) return 'polymer-kalandriert';
  if (lower.includes('monomeric')) return 'monomer-kalandriert';
  return raw;
}

function inferFinishFromTitle(title: string): {
  finish: string | null;
  glossLevel: string | null;
  metallicEffect: string | null;
  structureType: string | null;
} {
  const lower = title.toLowerCase();
  const hasMetallic = lower.includes('metallic') || lower.includes('starlight') || lower.includes('sparkle');
  const hasPearl = lower.includes('pearl') || lower.includes('iridescent') || lower.includes('chameleon');
  const hasCarbon = lower.includes('carbon');
  const hasBrushed = lower.includes('brushed');
  const hasChrome = lower.includes('chrome');

  let finish: string | null = null;
  let glossLevel: string | null = null;

  if (lower.includes('matt') || lower.includes('matte')) {
    finish = hasMetallic ? 'Matt Metallic' : 'Matt';
    glossLevel = 'Matt';
  } else if (lower.includes('satin')) {
    finish = 'Satin';
    glossLevel = 'Seidenmatt / Satin';
  } else if (lower.includes('gloss')) {
    finish = hasMetallic ? 'Metallic' : 'Glänzend';
    glossLevel = 'Glänzend';
  } else if (hasPearl) {
    finish = 'Perleffekt';
  } else if (hasChrome) {
    finish = 'Chrom';
  } else if (hasCarbon) {
    finish = 'Carbonoptik';
  } else if (hasBrushed) {
    finish = 'Gebürstete Optik';
  }

  return {
    finish,
    glossLevel,
    metallicEffect: hasMetallic ? 'Metallic' : hasPearl ? 'Perleffekt / Iridescent' : null,
    structureType: hasCarbon ? 'Carbonoptik' : hasBrushed ? 'Gebürstete Optik' : null,
  };
}

function inferSeries(colorCode: string | null, title: string): string | null {
  if (colorCode) {
    const kMatch = colorCode.match(/^(K\d{3})\d+/i);
    if (kMatch) {
      return `${kMatch[1].toUpperCase()}00`;
    }
  }
  if (/vws\s*iv/i.test(title)) return 'VWS IV (K75400 / K75500)';
  if (/vws\s*iii/i.test(title)) return 'VWS III';
  if (/vws\s*i\b/i.test(title)) return 'VWS I (K88000)';
  return null;
}

function extractColorCode(title: string): string | null {
  const match = title.match(/\b(K\d{4,6}[A-Z]?)\b/i);
  return match ? match[1].toUpperCase() : null;
}

function extractColorName(title: string, colorCode: string | null): string | null {
  let cleaned = title.trim();
  if (colorCode) {
    cleaned = cleaned.replace(new RegExp(`^${colorCode}\\s*[-–]?\\s*`, 'i'), '');
  }
  cleaned = cleaned
    .replace(/\b(VWS\s*IV|VWS\s*III|VWS\s*II|VWS\s*I|Cast|Polymeric|Monomeric)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || null;
}

async function fetchCatalogRows(): Promise<{
  status: ResearchSourceLog['status'];
  message: string;
  rows: KpmfCatalogRow[];
}> {
  // 1. robots.txt prüfen
  try {
    const robotsRes = await fetchKpmf(KPMF_ROBOTS_URL, 2000);
    if (robotsRes.ok) {
      const robotsTxt = await robotsRes.text();
      if (isDisallowedByRobots(robotsTxt, '/products/')) {
        return {
          status: 'blockiert',
          message: 'robots.txt untersagt automatisierte Abfragen auf /products/.',
          rows: [],
        };
      }
    }
  } catch {
    // robots.txt optional
  }

  // 2. Produktkatalog live abrufen
  try {
    const res = await fetchKpmf(KPMF_PRODUCTS_URL, 4500);
    if (res.status === 403 || res.status === 429 || res.status === 401) {
      return {
        status: 'blockiert',
        message: `Direktabfrage blockiert (HTTP ${res.status}).`,
        rows: [],
      };
    }
    if (!res.ok) {
      return {
        status: 'nicht_erreichbar',
        message: `Herstellerseite antwortete mit HTTP ${res.status}.`,
        rows: [],
      };
    }

    const html = await res.text();
    const $ = cheerio.load(html);
    const rows: KpmfCatalogRow[] = [];
    const seenUrls = new Set<string>();

    $('tr').each((_, tr) => {
      const anchor = $(tr).find('a[href*="product-details"]').first();
      const rawHref = anchor.attr('href');
      if (!rawHref) return;

      let absUrl: string;
      try {
        absUrl = new URL(rawHref, KPMF_ORIGIN).toString();
      } catch {
        return;
      }
      if (!isAllowedKpmfUrl(absUrl) || seenUrls.has(absUrl)) return;

      const title = anchor.text().replace(/\s+/g, ' ').trim();
      if (!title) return;
      seenUrls.add(absUrl);

      const tds = $(tr).find('td');
      const styleAttr = tds.first().attr('style');
      const { swatchImageUrl, swatchHex } = parseStyleSwatch(styleAttr);
      const constructionRaw =
        tds.length >= 3 ? tds.eq(2).text().replace(/\s+/g, ' ').trim() || null : null;

      rows.push({
        title,
        url: absUrl,
        colorCode: extractColorCode(title),
        constructionRaw,
        swatchImageUrl,
        swatchHex,
      });
    });

    return {
      status: rows.length > 0 ? 'erfolgreich' : 'keine_treffer',
      message:
        rows.length > 0
          ? `Offizieller KPMF-Produktkatalog (${rows.length} Einträge) live geprüft.`
          : 'KPMF-Produktseite erreichbar, aber keine Katalogeinträge auslesbar.',
      rows,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      status: isTimeout ? 'zeitueberschreitung' : 'nicht_erreichbar',
      message: isTimeout
        ? 'Zeitüberschreitung beim Abruf von kpmf.com/products/.'
        : 'kpmf.com/products/ aktuell nicht erreichbar.',
      rows: [],
    };
  }
}

interface KpmfDetailSpec {
  description: string | null;
  thickness: string | null;
  construction: string | null;
  durability: string | null;
  ral: string | null;
  pantone: string | null;
  adhesiveNote: string | null;
  airChannelNote: string | null;
  applications: string[];
  swatchImageUrl: string | null;
  swatchHex: string | null;
}

async function fetchProductDetail(url: string): Promise<KpmfDetailSpec | null> {
  try {
    const res = await fetchKpmf(url, 3500);
    if (!res.ok) return null;
    const html = await res.text();
    const $ = cheerio.load(html);

    const specs: Record<string, string> = {};
    $('tr').each((_, tr) => {
      const cells = $(tr).find('td, th');
      if (cells.length >= 2) {
        const key = cells.eq(0).text().replace(/\s+/g, ' ').trim().toLowerCase();
        const val = cells.eq(1).text().replace(/\s+/g, ' ').trim();
        if (key && val) specs[key] = val;
      }
    });

    const paragraphs: string[] = [];
    $('h2')
      .first()
      .parent()
      .find('p')
      .each((_, p) => {
        const text = $(p).text().replace(/\s+/g, ' ').trim();
        if (text && !text.toLowerCase().includes('browserupgrade') && text.length > 8) {
          paragraphs.push(text);
        }
      });

    const fullText = paragraphs.join(' ');
    const lowerFull = fullText.toLowerCase();

    let adhesiveNote: string | null = null;
    const adhesiveLine = paragraphs.find((p) => /adhesive/i.test(p));
    if (adhesiveLine) adhesiveNote = adhesiveLine;

    let airChannelNote: string | null = null;
    if (lowerFull.includes('airelease') || lowerFull.includes('air release')) {
      airChannelNote = 'KPMF Airelease (Luftkanal-Technologie)';
    }

    const applications: string[] = [];
    if (lowerFull.includes('total vehicle') || lowerFull.includes('vehicle wrap')) {
      applications.push('Fahrzeugvollfolierung');
    }
    if (lowerFull.includes('vehicle graphics')) {
      applications.push('Fahrzeugbeschriftung');
    }
    if (lowerFull.includes('sign') || lowerFull.includes('decal')) {
      applications.push('Werbetechnik');
    }
    if (lowerFull.includes('paint protection') || lowerFull.includes('ppf')) {
      applications.push('Lackschutz', 'PPF');
    }

    const mainSwatchStyle = $('[style*="background"]').first().attr('style');
    const { swatchImageUrl, swatchHex } = parseStyleSwatch(mainSwatchStyle);

    const ralRaw = specs['ral'] && specs['ral'] !== '-' && specs['ral'].toLowerCase() !== 'n/a'
      ? specs['ral']
      : null;
    const pantoneRaw =
      specs['pantone'] && specs['pantone'] !== '-' && specs['pantone'].toLowerCase() !== 'n/a'
        ? specs['pantone']
        : null;

    return {
      description: paragraphs.slice(0, 3).join(' ') || null,
      thickness: specs['thickness'] || null,
      construction: specs['construction'] || null,
      durability: specs['durability'] || null,
      ral: ralRaw,
      pantone: pantoneRaw,
      adhesiveNote,
      airChannelNote,
      applications,
      swatchImageUrl,
      swatchHex,
    };
  } catch {
    return null;
  }
}

function buildKpmfFilmProduct(
  row: KpmfCatalogRow,
  detail: KpmfDetailSpec | null,
  idx: number,
  checkedAt: string
): FilmProduct {
  const inferred = inferFinishFromTitle(row.title);
  const construction = detail?.construction || row.constructionRaw;
  const filmType = mapConstructionToFilmType(construction);
  const series = inferSeries(row.colorCode, row.title);
  const colorName = extractColorName(row.title, row.colorCode);
  const imageUrl = detail?.swatchImageUrl || row.swatchImageUrl;
  const previewHex = detail?.swatchHex || row.swatchHex;

  const extraRefs: string[] = [];
  if (detail?.ral) extraRefs.push(`Herstellerangabe RAL: ${detail.ral}`);
  if (detail?.pantone) extraRefs.push(`Pantone: ${detail.pantone}`);

  const descriptionParts = [detail?.description, extraRefs.length > 0 ? extraRefs.join(' · ') : null]
    .filter(Boolean)
    .join(' ');

  return {
    id: `kpmf-official-${(row.colorCode || idx).toString().toLowerCase()}-${idx}`,
    manufacturer: 'KPMF',
    brand: 'KPMF',
    series,
    productName: `KPMF ${row.title}`,
    articleNumber: row.colorCode,
    colorCode: row.colorCode,
    colorName,
    description: descriptionParts || null,
    category: filmType === 'TPU' ? 'Lackschutzfolie (PPF)' : 'Fahrzeugfolie / Vehicle Wrap',
    imageUrl,
    previewHex,
    previewHexTrust: previewHex ? 'Herstellerinformation' : null,
    labValues: null,
    finish: inferred.finish,
    glossLevel: inferred.glossLevel,
    metallicEffect: inferred.metallicEffect,
    structureType: inferred.structureType,
    filmType,
    material: construction ? `KPMF ${construction}` : null,
    thickness: detail?.thickness || null,
    adhesiveType: detail?.adhesiveNote || null,
    airChannelTech: detail?.airChannelNote || null,
    adhesiveColor: null,
    protectiveLaminate: null,
    temperatureResistance: null,
    applicationTemp: null,
    minApplicationTemp: null,
    outdoorDurability: detail?.durability || null,
    manufacturerLifespan: detail?.durability || null,
    processingNotes: detail?.ral ? `Offizielle KPMF-RAL-Referenz laut Produktblatt: RAL ${detail.ral}` : null,
    suitableSubstrates: null,
    applications: detail?.applications ?? [],
    datasheetUrl: null,
    primaryUrl: row.url,
    primarySourceName: 'kpmf.com/products',
    trustLevel: 'Herstellerinformation',
    sources: [
      {
        sourceName: 'kpmf.com/products (Offizieller Herstellerkatalog)',
        sourceType: 'Hersteller',
        url: row.url,
        trustLevel: 'Herstellerinformation',
        checkedAt,
        note: detail?.ral ? `Offizielle RAL-Angabe: RAL ${detail.ral}` : undefined,
      },
    ],
    conflicts: [],
    checkedAt,
  };
}

function expandSearchTokens(rawQuery: string, variants: string[]): string[] {
  const baseTokens = new Set<string>();
  const allInputs = [rawQuery, ...variants];

  for (const input of allInputs) {
    const cleaned = input.toLowerCase().trim();
    if (!cleaned) continue;
    baseTokens.add(cleaned);
    for (const part of cleaned.split(/[\s\-_/]+/)) {
      if (part.length >= 2) {
        baseTokens.add(part);
        const mapped = DE_TO_EN_COLOR_TERMS[part];
        if (mapped) {
          for (const en of mapped) baseTokens.add(en);
        }
      }
    }
  }
  return Array.from(baseTokens);
}

/**
 * Live-Abfrage des offiziellen KPMF-Produktkatalogs (https://www.kpmf.com/products/)
 * für die allgemeine Foliennummern-, Serien- und Farbnamensuche.
 */
export async function queryKpmfOfficialCatalog(
  rawQuery: string,
  variants: string[],
  checkedAt: string
): Promise<KpmfLookupResult> {
  const catalog = await fetchCatalogRows();
  if (catalog.rows.length === 0) {
    return {
      log: {
        id: 'kpmf-official',
        name: 'kpmf.com/products (KPMF Herstellerkatalog)',
        url: KPMF_PRODUCTS_URL,
        kind: 'hersteller',
        status: catalog.status,
        message: catalog.message,
        resultCount: 0,
        checkedAt,
      },
      products: [],
    };
  }

  const qClean = rawQuery.trim().toLowerCase();
  const qCompact = qClean.replace(/[\s\-_]+/g, '');
  const tokens = expandSearchTokens(rawQuery, variants);
  const meaningfulTokens = tokens.filter((t) => t !== 'kpmf' && t !== 'folie' && t !== 'wrap');

  const isPureKpmfBrandQuery =
    qClean === 'kpmf' || qCompact === 'kpmf' || meaningfulTokens.length === 0;

  // Prüfe, ob eine spezifische KPMF-Serie wie "K75400" oder "K75500" gesucht wurde (Prefix K754 / K755)
  const seriesPrefixMatch = qCompact.match(/^(?:kpmf)?(k\d{3})00$/i);
  const seriesPrefix = seriesPrefixMatch ? seriesPrefixMatch[1].toLowerCase() : null;

  // Wenn eindeutig eine fremde Herstellernummer ohne "kpmf" gesucht wird (z. B. 970-937, 2080, SW900, HX20),
  // erlaube nur exakte KPMF-Code-Treffer statt 3-stelliger Teilziffer-Zufallstreffer.
  const looksLikeNonKpmfCode =
    !qClean.includes('kpmf') &&
    /^(?:970|975|751|651|951|2080|1080|sw900|hx20|hx30|ip\s?\d{4})/i.test(qCompact);

  const scored: Array<{ row: KpmfCatalogRow; score: number }> = [];

  for (const row of catalog.rows) {
    const titleLower = row.title.toLowerCase();
    const titleCompact = titleLower.replace(/[\s\-_]+/g, '');
    const codeLower = (row.colorCode || '').toLowerCase();
    let score = 0;

    if (isPureKpmfBrandQuery) {
      // Zeige repräsentative VWS IV Cast-Folien wenn nur "KPMF" gesucht wird
      if (titleLower.includes('vws iv')) score = 5;
      else if (row.constructionRaw?.toLowerCase() === 'cast') score = 3;
      else score = 1;
    } else if (looksLikeNonKpmfCode) {
      if (codeLower && (codeLower === qCompact || codeLower.replace(/^k/, '') === qCompact)) {
        score += 100;
      }
    } else {
      // Exakter Farbcode-Treffer (mit oder ohne führendes K)
      if (codeLower && (codeLower === qCompact || codeLower.replace(/^k/, '') === qCompact)) {
        score += 100;
      } else if (
        codeLower &&
        variants.some((v) => v.toLowerCase().replace(/[\s\-_]+/g, '') === codeLower)
      ) {
        score += 95;
      } else if (seriesPrefix && codeLower.startsWith(seriesPrefix)) {
        score += 65;
      } else if (qCompact.length >= 4 && titleCompact.includes(qCompact)) {
        score += 55;
      }

      // Token-Treffer (z. B. Farbnamen oder KPMF-Codes; reine kurze Ziffern-Fragmente wie "970" oder "937" nicht als Teilstring werten)
      let tokenHits = 0;
      for (const tok of meaningfulTokens) {
        if (tok.length < 3) continue;
        const isPureShortDigits = /^\d{1,4}$/.test(tok);
        if (isPureShortDigits) {
          if (codeLower === `k${tok}` || codeLower === tok) {
            tokenHits += 2;
          }
          continue;
        }
        if (codeLower && (codeLower === tok || codeLower.includes(tok))) {
          tokenHits += 2;
        } else if (titleLower.includes(tok)) {
          tokenHits += 1;
        }
      }
      if (tokenHits > 0) {
        score += tokenHits * 15;
      }
    }

    if (score >= 15 || isPureKpmfBrandQuery) {
      scored.push({ row, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const topMatches = scored.slice(0, 6).map((s) => s.row);

  if (topMatches.length === 0) {
    return {
      log: {
        id: 'kpmf-official',
        name: 'kpmf.com/products (KPMF Herstellerkatalog)',
        url: KPMF_PRODUCTS_URL,
        kind: 'hersteller',
        status: 'keine_treffer',
        message: `KPMF-Katalog (${catalog.rows.length} Produkte) live geprüft – keine Treffer für „${rawQuery}“.`,
        resultCount: 0,
        checkedAt,
      },
      products: [],
    };
  }

  const details = await Promise.all(topMatches.map((m) => fetchProductDetail(m.url)));
  const products = topMatches.map((row, idx) =>
    buildKpmfFilmProduct(row, details[idx], idx, checkedAt)
  );

  return {
    log: {
      id: 'kpmf-official',
      name: 'kpmf.com/products (KPMF Herstellerkatalog)',
      url: KPMF_PRODUCTS_URL,
      kind: 'hersteller',
      status: 'erfolgreich',
      message: `${products.length} offizielle KPMF-Produkte direkt aus kpmf.com/products/ abgerufen.`,
      resultCount: products.length,
      checkedAt,
    },
    products,
  };
}

/**
 * Live-Prüfung des KPMF-Katalogs für den RAL Finder:
 * Filtert KPMF-Kandidaten anhand des RAL-Farbnamens und prüft direkt die offizielle RAL-Zeile auf den Produktdetailseiten.
 */
export async function queryKpmfOfficialByRal(
  ralRef: RalReferenceColor | null,
  rawQuery: string,
  checkedAt: string
): Promise<KpmfLookupResult> {
  const catalog = await fetchCatalogRows();
  if (catalog.rows.length === 0) {
    return {
      log: {
        id: 'kpmf-official',
        name: 'kpmf.com/products (KPMF Herstellerkatalog)',
        url: KPMF_PRODUCTS_URL,
        kind: 'hersteller',
        status: catalog.status,
        message: catalog.message,
        resultCount: 0,
        checkedAt,
      },
      products: [],
    };
  }

  const searchTerms = expandSearchTokens(
    ralRef ? `${ralRef.nameDe} ${ralRef.nameEn}` : rawQuery,
    ralRef ? [ralRef.numericCode, ralRef.nameDe, ralRef.nameEn] : [rawQuery]
  ).filter((t) => t.length >= 3 && t !== 'ral');

  const candidates = catalog.rows
    .map((row) => {
      const lower = row.title.toLowerCase();
      let score = 0;
      for (const term of searchTerms) {
        if (lower.includes(term)) score += 10;
      }
      if (row.constructionRaw?.toLowerCase() === 'cast') score += 2;
      return { row, score };
    })
    .filter((c) => c.score >= 10)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  if (candidates.length === 0) {
    return {
      log: {
        id: 'kpmf-official',
        name: 'kpmf.com/products (KPMF Herstellerkatalog)',
        url: KPMF_PRODUCTS_URL,
        kind: 'hersteller',
        status: 'keine_treffer',
        message: `KPMF-Katalog (${catalog.rows.length} Produkte) live geprüft – keine direkten Farbfamilien-Treffer.`,
        resultCount: 0,
        checkedAt,
      },
      products: [],
    };
  }

  const details = await Promise.all(candidates.map((c) => fetchProductDetail(c.row.url)));
  const matchedProducts: FilmProduct[] = [];
  const targetRalDigits = ralRef?.numericCode || rawQuery.replace(/\D+/g, '');

  for (let i = 0; i < candidates.length; i++) {
    const detail = details[i];
    const row = candidates[i].row;
    const officialRal = detail?.ral?.replace(/\D+/g, '') || '';
    const isExactOfficialRal = Boolean(targetRalDigits && officialRal === targetRalDigits);

    if (isExactOfficialRal || matchedProducts.length < 2) {
      const prod = buildKpmfFilmProduct(row, detail, i, checkedAt);
      prod.deltaE2000 = null;
      prod.deltaEMethod = 'Visuelle Ähnlichkeitsschätzung (unverbindlich)';
      if (isExactOfficialRal) {
        prod.ralSimilarityTier = 'Sehr hohe Ähnlichkeit';
        prod.visualSimilarityReason = `Offizielle KPMF-Herstellerangabe auf kpmf.com/products/: RAL ${detail?.ral}`;
        prod.finishDifferences = `Offizieller KPMF-RAL-Verweis (RAL ${detail?.ral}). Oberfläche: ${prod.finish || 'siehe Datenblatt'}.`;
      } else {
        prod.ralSimilarityTier = 'Mittlere Ähnlichkeit';
        prod.visualSimilarityReason = detail?.ral
          ? `KPMF-Herstellerkatalog nennt abweichenden Referenzwert RAL ${detail.ral} (gleiche Farbfamilie).`
          : 'Gleiche Farbfamilie im offiziellen KPMF-Katalog (ohne explizite RAL-Angabe auf der Produktseite).';
        prod.finishDifferences = `Oberfläche: ${prod.finish || 'k. A.'}${detail?.ral ? ` · KPMF-Angabe RAL ${detail.ral}` : ''}`;
      }
      matchedProducts.push(prod);
    }
  }

  // Exact official RAL matches first
  matchedProducts.sort((a, b) => {
    const aExact = a.ralSimilarityTier === 'Sehr hohe Ähnlichkeit' ? 0 : 1;
    const bExact = b.ralSimilarityTier === 'Sehr hohe Ähnlichkeit' ? 0 : 1;
    return aExact - bExact;
  });

  const finalProducts = matchedProducts.slice(0, 4);

  return {
    log: {
      id: 'kpmf-official',
      name: 'kpmf.com/products (KPMF Herstellerkatalog)',
      url: KPMF_PRODUCTS_URL,
      kind: 'hersteller',
      status: finalProducts.length > 0 ? 'erfolgreich' : 'keine_treffer',
      message: `${finalProducts.length} KPMF-Kandidaten direkt aus kpmf.com/products/ (inkl. offizieller RAL-Tabellenprüfung) abgefragt.`,
      resultCount: finalProducts.length,
      checkedAt,
    },
    products: finalProducts,
  };
}
