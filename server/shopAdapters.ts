import * as cheerio from 'cheerio';
import { FIXED_SHOPS } from '../src/shared/manufacturers.ts';
import type { FixedShopSource, ResearchSourceLog } from '../src/shared/types.ts';

const USER_AGENT_SHOP =
  'Mozilla/5.0 (compatible; FavelaIndustries-FilmFinder/1.0; +https://favela-industries.local)';

export interface DirectShopHit {
  shopName: string;
  shopDomain: string;
  title: string;
  url: string;
  imageUrl: string | null;
  snippet: string | null;
  brand?: string | null;
  series?: string | null;
  colorCode?: string | null;
  colorName?: string | null;
  finish?: string | null;
  previewHex?: string | null;
  sku?: string | null;
}

export interface DirectShopOutcome {
  log: ResearchSourceLog;
  hits: DirectShopHit[];
}

export function isAllowedShopHost(urlStr: string): boolean {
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

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  if (!isAllowedShopHost(url)) {
    throw new Error('URL außerhalb der freigegebenen Shop-Domains.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT_SHOP,
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'de-DE,de;q=0.9,en;q=0.7',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function isDisallowedByRobots(robotsTxt: string, targetPath: string): boolean {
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
      if (disallowed === '/' || (disallowed && targetPath.startsWith(disallowed))) {
        return true;
      }
    }
  }
  return false;
}

async function checkShopRobots(shop: FixedShopSource, targetUrl: string): Promise<boolean> {
  const robotsUrl = `${shop.baseUrl}robots.txt`;
  try {
    const res = await fetchWithTimeout(robotsUrl, 2000);
    if (res.ok) {
      const txt = await res.text();
      const targetPath = new URL(targetUrl).pathname;
      return isDisallowedByRobots(txt, targetPath);
    }
  } catch {
    // robots.txt optional / Timeout
  }
  return false;
}

function extractBalancedJsonArray(html: string, marker: string): unknown[] | null {
  const markerIdx = html.indexOf(marker);
  if (markerIdx === -1) return null;
  const start = html.indexOf('[', markerIdx);
  if (start === -1) return null;

  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (esc) {
      esc = false;
      continue;
    }
    if (ch === '\\') {
      esc = true;
      continue;
    }
    if (ch === '"') {
      inStr = !inStr;
      continue;
    }
    if (!inStr) {
      if (ch === '[') depth++;
      else if (ch === ']') {
        depth--;
        if (depth === 0) {
          try {
            const parsed = JSON.parse(html.slice(start, i + 1));
            return Array.isArray(parsed) ? parsed : null;
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

/**
 * Adapter 1: sign-wrap.de (Offizielles Folienfarben Color Studio)
 */
async function querySignWrap(
  shop: FixedShopSource,
  query: string,
  variants: string[],
  checkedAt: string
): Promise<DirectShopOutcome> {
  const catalogUrl = 'https://www.sign-wrap.de/wp-content/themes/signwrap/folienfarben.html';
  const assetsBase = 'https://www.sign-wrap.de/wp-content/themes/signwrap/';

  if (await checkShopRobots(shop, catalogUrl)) {
    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: catalogUrl,
        kind: 'shop',
        status: 'blockiert',
        message: 'robots.txt untersagt automatisierte Abfragen.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }

  try {
    const res = await fetchWithTimeout(catalogUrl, 4500);
    if (!res.ok) {
      return {
        log: {
          id: shop.id,
          name: shop.name,
          url: catalogUrl,
          kind: 'shop',
          status: res.status === 403 || res.status === 429 ? 'blockiert' : 'nicht_erreichbar',
          message: `Shop-Antwort HTTP ${res.status}.`,
          resultCount: 0,
          checkedAt,
        },
        hits: [],
      };
    }

    const html = await res.text();
    const rawItems = extractBalancedJsonArray(html, 'const data=');
    if (!rawItems) {
      return {
        log: {
          id: shop.id,
          name: shop.name,
          url: catalogUrl,
          kind: 'shop',
          status: 'keine_treffer',
          message: 'Folienfarben-Seite erreichbar, aber Katalogdaten konnten nicht gelesen werden.',
          resultCount: 0,
          checkedAt,
        },
        hits: [],
      };
    }

    const qLower = query.toLowerCase().trim();
    const qCompact = qLower.replace(/[\s\-_]+/g, '');
    const tokens = Array.from(
      new Set(
        [query, ...variants]
          .flatMap((v) => v.toLowerCase().split(/[\s\-_/]+/))
          .filter((t) => t.length >= 2)
      )
    );

    const scored: Array<{ hit: DirectShopHit; score: number }> = [];

    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      const brand = typeof item.brand === 'string' ? item.brand.trim() : '';
      const series = typeof item.series === 'string' ? item.series.trim() : '';
      const code = typeof item.code === 'string' ? item.code.trim() : '';
      const name = typeof item.name === 'string' ? item.name.trim() : '';
      const finish = typeof item.finish === 'string' ? item.finish.trim() : '';
      const color = typeof item.color === 'string' ? item.color.trim() : '';
      const imageRel = typeof item.image === 'string' ? item.image.trim() : '';

      const haystack = `${brand} ${series} ${code} ${name} ${finish}`.toLowerCase();
      const hayCompact = haystack.replace(/[\s\-_]+/g, '');
      const codeCompact = code.toLowerCase().replace(/[\s\-_]+/g, '');

      let score = 0;
      if (qCompact.length >= 3 && codeCompact === qCompact) {
        score += 100;
      } else if (qCompact.length >= 4 && hayCompact.includes(qCompact)) {
        score += 75;
      }

      // Beispiel: "970 937" -> series enthält "970" UND code/name enthält "937"
      const matchedTokens = tokens.filter((t) => haystack.includes(t));
      if (tokens.length >= 2 && matchedTokens.length === tokens.length) {
        score += 85;
      } else if (matchedTokens.length > 0) {
        const nonBrandMatches = matchedTokens.filter(
          (t) => t.length >= 3 && t !== brand.toLowerCase()
        );
        if (nonBrandMatches.length >= 2) {
          score += nonBrandMatches.length * 25;
        } else if (
          nonBrandMatches.length === 1 &&
          (codeCompact === nonBrandMatches[0] ||
            name.toLowerCase().includes(nonBrandMatches[0]) ||
            qLower === brand.toLowerCase())
        ) {
          score += 30;
        }
      }

      if (score >= 30) {
        let absImg: string | null = null;
        if (imageRel) {
          try {
            const u = new URL(imageRel, assetsBase).toString();
            if (isAllowedShopHost(u)) absImg = u;
          } catch {
            absImg = null;
          }
        }

        const hex = /^#[0-9a-fA-F]{6}$/.test(color) ? color.toUpperCase() : null;
        scored.push({
          score,
          hit: {
            shopName: shop.name,
            shopDomain: shop.domain,
            title: `${brand} ${series ? `${series} ` : ''}${code} ${name}`.replace(/\s+/g, ' ').trim(),
            url: catalogUrl,
            imageUrl: absImg,
            snippet: `Farbkatalog sign-wrap.de · Serie: ${series || 'k. A.'} · Oberfläche: ${finish || 'k. A.'}`,
            brand: brand || null,
            series: series || null,
            colorCode: code || null,
            colorName: name || null,
            finish: finish || null,
            previewHex: hex,
          },
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    const hits = scored.slice(0, 8).map((s) => s.hit);

    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: catalogUrl,
        kind: 'shop',
        status: hits.length > 0 ? 'erfolgreich' : 'keine_treffer',
        message:
          hits.length > 0
            ? `${hits.length} Treffer direkt im sign-wrap.de Folienfarben-Katalog (${rawItems.length} Farben) gefunden.`
            : `sign-wrap.de Folienfarben-Katalog (${rawItems.length} Farben) live geprüft – keine passenden Treffer.`,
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
        url: catalogUrl,
        kind: 'shop',
        status: isTimeout ? 'zeitueberschreitung' : 'nicht_erreichbar',
        message: isTimeout
          ? 'Zeitüberschreitung beim Abruf von sign-wrap.de.'
          : 'sign-wrap.de aktuell nicht erreichbar.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }
}

/**
 * Adapter 2: folienlager.com (Odoo eCommerce /shop?search=...)
 */
async function queryFolienlager(
  shop: FixedShopSource,
  query: string,
  variants: string[],
  checkedAt: string
): Promise<DirectShopOutcome> {
  // Bevorzuge Bindestrich-Variante bei 6-stelligen Nummern (z. B. 970-937 findet auf folienlager.com exakt!)
  const hyphenVariant = variants.find((v) => v.includes('-'));
  const candidateQueries = Array.from(
    new Set([hyphenVariant || query, query].filter(Boolean))
  );

  const firstUrl = shop.searchUrlTemplate.replace('{QUERY}', encodeURIComponent(candidateQueries[0]));
  if (await checkShopRobots(shop, firstUrl)) {
    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: firstUrl,
        kind: 'shop',
        status: 'blockiert',
        message: 'robots.txt untersagt automatisierte Suchabfragen.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }

  let finalUrl = firstUrl;
  const hits: DirectShopHit[] = [];
  const seenUrls = new Set<string>();

  try {
    for (const qTry of candidateQueries) {
      finalUrl = shop.searchUrlTemplate.replace('{QUERY}', encodeURIComponent(qTry));
      const res = await fetchWithTimeout(finalUrl, 4500);
      if (res.status === 403 || res.status === 429 || res.status === 401) {
        return {
          log: {
            id: shop.id,
            name: shop.name,
            url: finalUrl,
            kind: 'shop',
            status: 'blockiert',
            message: `Direktabfrage blockiert (HTTP ${res.status}).`,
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
            url: finalUrl,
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
      const $ = cheerio.load(html);

      $('.tp-product-item, [data-product-template-id], .oe_product, .oe_product_cart, td.oe_product').each((_, el) => {
        if (hits.length >= 8) return;
        const linkEl = $(el)
          .find('h6 a[href*="/shop/"], .tp-product-title a[href*="/shop/"], .o_wsale_products_item_title a[href*="/shop/"], a[itemprop="name"][href*="/shop/"], a[href*="/shop/"]')
          .first();
        const rawHref = linkEl.attr('href');
        if (!rawHref || /\/shop\/(cart|wishlist|change_pricelist)/i.test(rawHref)) return;

        let absUrl: string;
        try {
          const u = new URL(rawHref, shop.baseUrl);
          u.search = ''; // saubere kanonische Produkt-URL
          absUrl = u.toString();
        } catch {
          return;
        }
        if (!isAllowedShopHost(absUrl) || seenUrls.has(absUrl)) return;

        const title =
          linkEl.attr('title')?.trim() ||
          linkEl.attr('content')?.trim() ||
          $(el)
            .find('h6, h5, .tp-product-title, .o_wsale_products_item_title, a[itemprop="name"]')
            .first()
            .text()
            .replace(/\s+/g, ' ')
            .trim() ||
          linkEl.text().replace(/\s+/g, ' ').trim();

        if (!title || title.length < 4) return;
        seenUrls.add(absUrl);

        const rawImg =
          $(el).find('img').first().attr('src') ||
          $(el).find('img').first().attr('data-src') ||
          null;
        let absImg: string | null = null;
        if (rawImg) {
          try {
            const imgUrl = new URL(rawImg, shop.baseUrl).toString();
            if (isAllowedShopHost(imgUrl)) absImg = imgUrl;
          } catch {
            absImg = null;
          }
        }

        hits.push({
          shopName: shop.name,
          shopDomain: shop.domain,
          title: title.slice(0, 180),
          url: absUrl,
          imageUrl: absImg,
          snippet: `Direktfund im folienlager.com Online-Shop für „${qTry}“.`,
        });
      });

      if (hits.length > 0) break;
    }

    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: finalUrl,
        kind: 'shop',
        status: hits.length > 0 ? 'erfolgreich' : 'keine_treffer',
        message:
          hits.length > 0
            ? `${hits.length} Produkte direkt über folienlager.com/shop gefunden.`
            : 'folienlager.com live geprüft – keine direkten Treffer für diese Anfrage.',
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
        url: finalUrl,
        kind: 'shop',
        status: isTimeout ? 'zeitueberschreitung' : 'nicht_erreichbar',
        message: isTimeout
          ? 'Zeitüberschreitung beim Abruf von folienlager.com.'
          : 'folienlager.com aktuell nicht erreichbar.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }
}

/**
 * Adapter 3: groener-schulze.com (Offizielle öffentliche OpenSearch-JSON-API /services/os/api.php)
 */
async function queryGroenerSchulze(
  shop: FixedShopSource,
  query: string,
  variants: string[],
  checkedAt: string
): Promise<DirectShopOutcome> {
  const hyphenVariant = variants.find((v) => v.includes('-')) || query;
  const apiUrl = `https://www.groener-schulze.com/services/os/api.php?os=search&q=${encodeURIComponent(hyphenVariant)}`;
  const webSearchUrl = shop.searchUrlTemplate.replace('{QUERY}', encodeURIComponent(hyphenVariant));

  if (await checkShopRobots(shop, apiUrl)) {
    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: webSearchUrl,
        kind: 'shop',
        status: 'blockiert',
        message: 'robots.txt untersagt automatisierte Abfragen.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }

  try {
    const res = await fetchWithTimeout(apiUrl, 4500);
    if (res.status === 403 || res.status === 429 || res.status === 401) {
      return {
        log: {
          id: shop.id,
          name: shop.name,
          url: webSearchUrl,
          kind: 'shop',
          status: 'blockiert',
          message: `Direktabfrage blockiert (HTTP ${res.status}).`,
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
          url: webSearchUrl,
          kind: 'shop',
          status: 'nicht_erreichbar',
          message: `Shop-Antwort HTTP ${res.status}.`,
          resultCount: 0,
          checkedAt,
        },
        hits: [],
      };
    }

    const data = (await res.json()) as {
      body?: {
        hits?: {
          hits?: Array<{
            _source?: {
              title?: string;
              manufacturer?: string;
              shortdescription?: string;
              link?: string;
              picture?: string[];
              items?: Array<{
                sku?: string;
                artlink?: string;
                image?: string;
                description?: string;
                color?: string;
                hex?: string;
              }>;
            };
          }>;
        };
      };
    };

    const rawHits = data?.body?.hits?.hits ?? [];
    const tokens = Array.from(
      new Set(
        [query, ...variants]
          .flatMap((v) => v.toLowerCase().split(/[\s\-_/]+/))
          .filter((t) => t.length >= 2)
      )
    );

    const hits: DirectShopHit[] = [];
    const seenUrls = new Set<string>();

    for (const entry of rawHits.slice(0, 6)) {
      const src = entry._source;
      if (!src?.title || !src?.link) continue;

      const items = Array.isArray(src.items) ? src.items : [];
      // Suche gezielt nach der passenden Farbvariante innerhalb des Produkts (z. B. "937")
      const colorTokens = tokens.filter(
        (t) =>
          t.length >= 3 &&
          !src.title!.toLowerCase().includes(t) &&
          t !== (src.manufacturer || '').toLowerCase()
      );

      let matchedVariant =
        colorTokens.length > 0
          ? items.find((it) => {
              const hay = `${it.color || ''} ${it.description || ''} ${it.sku || ''}`.toLowerCase();
              return colorTokens.some((ct) => hay.includes(ct));
            })
          : undefined;

      if (!matchedVariant && items.length > 0 && colorTokens.length === 0) {
        matchedVariant = items[0];
      }

      const rawUrl = matchedVariant?.artlink || src.link;
      if (!isAllowedShopHost(rawUrl) || seenUrls.has(rawUrl)) continue;
      seenUrls.add(rawUrl);

      let imgUrl: string | null = null;
      if (matchedVariant?.image && isAllowedShopHost(matchedVariant.image)) {
        imgUrl = matchedVariant.image;
      } else if (Array.isArray(src.picture) && src.picture[0]) {
        imgUrl = `https://www.groener-schulze.com/grafik/image/4/${src.picture[0]}`;
      }

      const rawHex = matchedVariant?.hex?.replace(/^#/, '').trim();
      const previewHex =
        rawHex && /^[0-9a-fA-F]{6}$/.test(rawHex) ? `#${rawHex.toUpperCase()}` : null;

      const cleanDesc = (matchedVariant?.description || src.shortdescription || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 280);

      hits.push({
        shopName: shop.name,
        shopDomain: shop.domain,
        title: matchedVariant?.color
          ? `${src.title} – ${matchedVariant.color}`
          : src.title,
        url: rawUrl,
        imageUrl: imgUrl,
        snippet: cleanDesc || null,
        brand: src.manufacturer || null,
        colorName: matchedVariant?.color || null,
        previewHex,
        sku: matchedVariant?.sku || null,
      });
    }

    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: webSearchUrl,
        kind: 'shop',
        status: hits.length > 0 ? 'erfolgreich' : 'keine_treffer',
        message:
          hits.length > 0
            ? `${hits.length} Produkte direkt über die Gröner-Schulze Shop-Suche gefunden.`
            : 'groener-schulze.com live geprüft – keine direkten Treffer für diese Anfrage.',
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
        url: webSearchUrl,
        kind: 'shop',
        status: isTimeout ? 'zeitueberschreitung' : 'nicht_erreichbar',
        message: isTimeout
          ? 'Zeitüberschreitung beim Abruf von groener-schulze.com.'
          : 'groener-schulze.com aktuell nicht erreichbar.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }
}

/**
 * Adapter 4: foliencenter24.com (Prüft ehrlich auf Link11-CAPTCHA / Bot-Schutz ohne Umgehung)
 */
async function queryFoliencenter24(
  shop: FixedShopSource,
  query: string,
  checkedAt: string
): Promise<DirectShopOutcome> {
  const searchUrl = shop.searchUrlTemplate.replace('{QUERY}', encodeURIComponent(query));
  if (await checkShopRobots(shop, searchUrl)) {
    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: searchUrl,
        kind: 'shop',
        status: 'blockiert',
        message: 'robots.txt untersagt automatisierte Suchabfragen. Ausweichsuche über Suchschnittstelle.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }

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
          message: `Direktabfrage blockiert (HTTP ${res.status}). Ausweichsuche über öffentliche Suchschnittstelle.`,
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
      lowerHtml.includes('link11') ||
      lowerHtml.includes('captcha') ||
      lowerHtml.includes('cf-browser-verification') ||
      lowerHtml.includes('access denied')
    ) {
      return {
        log: {
          id: shop.id,
          name: shop.name,
          url: searchUrl,
          kind: 'shop',
          status: 'blockiert',
          message:
            'Link11 Bot-Schutz/CAPTCHA aktiv – automatische Direktabfrage blockiert. Recherche erfolgt ergänzend über die Suchschnittstelle.',
          resultCount: 0,
          checkedAt,
        },
        hits: [],
      };
    }

    const $ = cheerio.load(html);
    const hits: DirectShopHit[] = [];
    const seen = new Set<string>();
    $('.product-item, .product-box, article.product').each((_, el) => {
      if (hits.length >= 8) return;
      const a = $(el).find('a[href]').first();
      const rawHref = a.attr('href');
      if (!rawHref) return;
      try {
        const absUrl = new URL(rawHref, shop.baseUrl).toString();
        if (!isAllowedShopHost(absUrl) || seen.has(absUrl)) return;
        const title =
          $(el).find('.product-item-link, .product-name, h2, h3').first().text().trim() ||
          a.text().trim();
        if (!title || title.length < 4) return;
        seen.add(absUrl);
        hits.push({
          shopName: shop.name,
          shopDomain: shop.domain,
          title: title.replace(/\s+/g, ' ').slice(0, 180),
          url: absUrl,
          imageUrl: null,
          snippet: null,
        });
      } catch {
        // ignore invalid href
      }
    });

    return {
      log: {
        id: shop.id,
        name: shop.name,
        url: searchUrl,
        kind: 'shop',
        status: hits.length > 0 ? 'erfolgreich' : 'keine_treffer',
        message:
          hits.length > 0
            ? `${hits.length} Treffer direkt über foliencenter24.com gefunden.`
            : 'foliencenter24.com erreichbar, keine direkt auslesbaren Treffer.',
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
          ? 'Zeitüberschreitung beim Abruf von foliencenter24.com.'
          : 'foliencenter24.com aktuell nicht erreichbar.',
        resultCount: 0,
        checkedAt,
      },
      hits: [],
    };
  }
}

export async function queryAllFixedShops(
  query: string,
  variants: string[],
  checkedAt: string
): Promise<DirectShopOutcome[]> {
  return Promise.all(
    FIXED_SHOPS.map((shop) => {
      switch (shop.id) {
        case 'sign-wrap':
          return querySignWrap(shop, query, variants, checkedAt);
        case 'folienlager':
          return queryFolienlager(shop, query, variants, checkedAt);
        case 'groener-schulze':
          return queryGroenerSchulze(shop, query, variants, checkedAt);
        case 'foliencenter24':
        default:
          return queryFoliencenter24(shop, query, checkedAt);
      }
    })
  );
}
