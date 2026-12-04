import type { FixedShopSource, ManufacturerInfo } from './types.ts';

/**
 * Erweiterbare Hersteller- und Markenliste.
 * Neue Hersteller können hier direkt ergänzt werden und werden automatisch
 * in allen Such-, RAL- und Vergleichsmodulen berücksichtigt.
 */
export const MANUFACTURERS: ManufacturerInfo[] = [
  {
    id: 'oracal',
    name: 'ORACAL',
    displayName: 'ORACAL (ORAFOL)',
    parentManufacturer: 'ORAFOL',
    noteDe: 'Produktmarke von ORAFOL Europe GmbH',
    website: 'https://www.orafol.com/de/europa/',
    seriesExamples: ['970RA', '970', '975', '751C', '651', '951'],
    specialty: 'Gegossene Car-Wrapping- & Plotterfolien (RapidAir)',
    aliases: ['oracal', '970ra', '970-', '975'],
  },
  {
    id: 'orafol',
    name: 'ORAFOL',
    displayName: 'ORAFOL',
    noteDe: 'Mutterkonzern der Produktmarke ORACAL',
    website: 'https://www.orafol.com/de/europa/',
    seriesExamples: ['ORACAL 970RA', 'ORACAL 975', 'ORAGUARD 270/280'],
    specialty: 'Hochleistungsfolien, Lackschutz- & Reflexfolien',
    aliases: ['orafol', 'oraguard'],
  },
  {
    id: 'hexis',
    name: 'HEXIS',
    displayName: 'HEXIS',
    website: 'https://www.hexis-graphics.com/de/',
    seriesExamples: ['SKINTAC HX20000', 'HX30000', 'BODYFENCE', 'THE190EVO'],
    specialty: 'Gegossene SKINTAC Vollverklebungsfolien & Bodyfence PPF',
    aliases: ['hexis', 'skintac', 'hx20', 'hx30', 'bodyfence'],
  },
  {
    id: 'avery-dennison',
    name: 'Avery Dennison',
    displayName: 'Avery Dennison',
    website: 'https://graphics.averydennison.eu/de/home.html',
    seriesExamples: ['Supreme Wrapping Film SW900', 'MPI 1105', 'SPF-XI'],
    specialty: 'Supreme Wrapping Film (Easy Apply RS), Digitaldruck & PPF',
    aliases: ['avery', 'avery dennison', 'sw900', 'swf'],
  },
  {
    id: 'kkvinyl',
    name: 'KKvinyl',
    displayName: 'KKvinyl',
    website: 'https://www.kkvinyl.com/',
    seriesExamples: ['KK100', 'Super Glossy', 'Metallic Series', 'Matte Series'],
    specialty: 'Fahrzeugvollverklebungs- & Effektfolien',
    aliases: ['kkvinyl', 'kk vinyl', 'kk-vinyl'],
  },
  {
    id: '3m',
    name: '3M',
    displayName: '3M',
    website: 'https://www.3mdeutschland.de/3M/de_DE/graphic-solutions-de/',
    seriesExamples: ['Wrap Film 2080', '1080', 'IJ180mC', 'Scotchgard PPF'],
    specialty: 'Controltac & Comply Wrap-Folien mit Schutzfolie (2080)',
    aliases: ['3m', '2080', '1080', 'scotchprint', 'ij180'],
  },
  {
    id: 'arlon',
    name: 'Arlon',
    displayName: 'Arlon',
    website: 'https://www.arlon.com/eu_de/',
    seriesExamples: ['SLX+', 'SLX Cast Wrap', 'PCC', 'DFusion'],
    specialty: 'Gegossene Digitaldruck- und Fahrzeugverklebungsfolien (FLITE)',
    aliases: ['arlon', 'slx', 'pcc'],
  },
  {
    id: 'kpmf',
    name: 'KPMF',
    displayName: 'KPMF',
    noteDe: 'Direkte Live-Anbindung an kpmf.com/products/',
    website: 'https://www.kpmf.com/products/',
    seriesExamples: ['K75400', 'K75500', 'K88000', 'Airelease'],
    specialty: 'Hybrid- und gegossene Fahrzeugfolien mit Airelease-Technologie',
    aliases: ['kpmf', 'k754', 'k755', 'k75', 'k88'],
  },
  {
    id: 'brawix',
    name: 'Brawix',
    displayName: 'Brawix',
    website: 'https://www.brawix.com/',
    seriesExamples: ['Brawix Cast', 'Brawix PPF', 'Color Wrap'],
    specialty: 'Car-Wrapping- & Lackschutzfolien',
    aliases: ['brawix'],
  },
  {
    id: 'stek',
    name: 'STEK',
    displayName: 'STEK',
    website: 'https://www.stek-automotive.com/',
    seriesExamples: ['DYNOshield', 'DYNOmatte', 'DYNOcarbon', 'DYNOprism', 'DYNOblack'],
    specialty: 'TPU Lackschutzfolien (PPF) & Farb-PPF der DYNO-Serie',
    aliases: ['stek', 'dyno', 'dynoshield', 'dynomatte', 'dynoblack'],
  },
  {
    id: 'apa',
    name: 'APA JP Wrap',
    displayName: 'APA JP Wrap',
    website: 'https://www.apaspa.com/de/',
    seriesExamples: ['AP/JP Wrap', 'CW-Series', 'Cast Power Jet'],
    specialty: 'Italienische gegossene Car-Wrap- & Effektfolien',
    aliases: ['apa', 'jp wrap', 'apaspa'],
  },
  {
    id: 'image-perfect',
    name: 'ImagePerfect',
    displayName: 'ImagePerfect',
    website: 'https://www.imageperfect.com/',
    seriesExamples: ['IP 5700', 'IP 2578PA', 'IP 7900'],
    specialty: 'Plotter-, Werbetechnik- & Fahrzeugbeschriftungsfolien',
    aliases: ['image perfect', 'imageperfect', 'ip 5700', 'ip5700'],
  },
  {
    id: 'teckwrap',
    name: 'TeckWrap',
    displayName: 'TeckWrap',
    website: 'https://teckwrap.com/',
    seriesExamples: ['GAL', 'RB', 'ECH', 'CG', 'SMT', 'VCH'],
    specialty: 'Kalander- & Hybrid-Vollverklebungsfolien mit Effektfinishes',
    aliases: ['teckwrap', 'teck wrap', 'gal', 'ech', 'cg'],
  },
  {
    id: 'bruxafol',
    name: 'Bruxafol',
    displayName: 'Bruxafol',
    website: 'https://www.bruxafol.de/',
    seriesExamples: ['PWF', 'Platinum Wrapping Film', 'Bruxafol PPF'],
    specialty: 'Premium-Fahrzeugfolien & Lackschutzsysteme (DACH-Distributor)',
    aliases: ['bruxafol'],
  },
  {
    id: 'twentywraps',
    name: 'TwentyWraps',
    displayName: 'TwentyWraps',
    website: 'https://twentywraps.com/',
    seriesExamples: ['TW Cast', 'TW Gloss', 'TW Satin'],
    specialty: 'Fahrzeugverklebungsfolien & Sonderfarbtöne',
    aliases: ['twentywraps', 'twenty wraps'],
  },
  {
    id: 'mactac',
    name: 'Mactac',
    displayName: 'Mactac',
    website: 'https://www.mactacgraphics.eu/de',
    seriesExamples: ['ColourWrap Series', 'TuningFilm TF900', 'MACal 9800'],
    specialty: 'TuningFilm, ColourWrap & gegossene Beschriftungsfolien',
    aliases: ['mactac', 'tuningfilm', 'tf900', 'macal'],
  },
  {
    id: 'pwf',
    name: 'PWF',
    displayName: 'PWF (Platinum Wrapping Film)',
    parentManufacturer: 'Bruxafol',
    noteDe: 'Platinum Wrapping Film (Bruxafol)',
    website: 'https://platinum-wrapping-film.de/',
    seriesExamples: ['PWF Matt', 'PWF Gloss', 'PWF Iridescent'],
    specialty: 'Exklusive limitierte Car-Wrap-Farbtöne (kleine Seriennummern)',
    aliases: ['pwf', 'platinum wrapping film', 'cc4'],
  },
];

export const FIXED_SHOPS: FixedShopSource[] = [
  {
    id: 'sign-wrap',
    name: 'sign-wrap.de',
    domain: 'sign-wrap.de',
    baseUrl: 'https://www.sign-wrap.de/',
    searchUrlTemplate: 'https://www.sign-wrap.de/wp-content/themes/signwrap/folienfarben.html',
  },
  {
    id: 'folienlager',
    name: 'folienlager.com',
    domain: 'folienlager.com',
    baseUrl: 'https://www.folienlager.com/',
    searchUrlTemplate: 'https://www.folienlager.com/shop?search={QUERY}',
  },
  {
    id: 'groener-schulze',
    name: 'groener-schulze.com',
    domain: 'groener-schulze.com',
    baseUrl: 'https://www.groener-schulze.com/',
    searchUrlTemplate: 'https://www.groener-schulze.com/search?q={QUERY}',
  },
  {
    id: 'foliencenter24',
    name: 'foliencenter24.com',
    domain: 'foliencenter24.com',
    baseUrl: 'https://www.foliencenter24.com/',
    searchUrlTemplate: 'https://www.foliencenter24.com/catalogsearch/result/?q={QUERY}',
  },
];

/**
 * Erzeugt normalisierte Schreibweisen für tolerante Foliennummernsuche:
 * z. B. "970070" -> ["970070", "970-070", "970 070"]
 * oder "970-070" -> ["970-070", "970070", "970 070"]
 */
export function buildSearchVariants(rawQuery: string): string[] {
  const cleaned = rawQuery.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [];

  const variants = new Set<string>([cleaned]);
  const noHyphenOrSpace = cleaned.replace(/[-\s_]+/g, '');
  if (noHyphenOrSpace && noHyphenOrSpace !== cleaned) {
    variants.add(noHyphenOrSpace);
  }

  const spaceAsHyphen = cleaned.replace(/\s+/g, '-');
  if (spaceAsHyphen !== cleaned) {
    variants.add(spaceAsHyphen);
  }

  const hyphenAsSpace = cleaned.replace(/-/g, ' ');
  if (hyphenAsSpace !== cleaned) {
    variants.add(hyphenAsSpace);
  }

  // Typische Foliennummern-Muster erkennen: z. B. 970070 -> 970-070 / 970 070
  const sixDigitMatch = noHyphenOrSpace.match(/^(\d{3})(\d{3})$/);
  if (sixDigitMatch) {
    variants.add(`${sixDigitMatch[1]}-${sixDigitMatch[2]}`);
    variants.add(`${sixDigitMatch[1]} ${sixDigitMatch[2]}`);
  }

  // Muster wie SW900-190-O oder HX20B04B oder K75411
  const seriesNumMatch = noHyphenOrSpace.match(/^([A-Za-z]*\d{3,4})([A-Za-z0-9]{2,5})$/);
  if (seriesNumMatch && !cleaned.includes(' ')) {
    variants.add(`${seriesNumMatch[1]}-${seriesNumMatch[2]}`);
    variants.add(`${seriesNumMatch[1]} ${seriesNumMatch[2]}`);
  }

  return Array.from(variants).slice(0, 6);
}

/**
 * Erkennt mögliche Hersteller- oder Serienhinweise, ohne die Suche auf diesen Hersteller zu beschränken.
 */
export function detectQueryHints(rawQuery: string): string[] {
  const q = rawQuery.toLowerCase();
  const hints: string[] = [];

  for (const m of MANUFACTURERS) {
    if (m.aliases.some((alias) => q.includes(alias))) {
      hints.push(
        m.parentManufacturer
          ? `${m.name} (Produktmarke von ${m.parentManufacturer})`
          : m.displayName
      );
    }
  }

  if (/^970[-\s]?\d{3}/.test(q) || /^975/.test(q) || /^751/.test(q) || /^651/.test(q)) {
    if (!hints.some((h) => h.includes('ORACAL'))) {
      hints.push('Mögliche Serie: ORACAL 970/975/751 (ORAFOL)');
    }
  }
  if (/^2080|^1080/.test(q)) {
    if (!hints.some((h) => h.includes('3M'))) {
      hints.push('Mögliche Serie: 3M Wrap Film 2080 / 1080');
    }
  }
  if (/^sw900/.test(q)) {
    if (!hints.some((h) => h.includes('Avery'))) {
      hints.push('Mögliche Serie: Avery Dennison SW900');
    }
  }
  if (/^hx20|^hx30/.test(q)) {
    if (!hints.some((h) => h.includes('HEXIS'))) {
      hints.push('Mögliche Serie: HEXIS SKINTAC HX20000 / HX30000');
    }
  }
  if (/^k75|^k88/.test(q)) {
    if (!hints.some((h) => h.includes('KPMF'))) {
      hints.push('Mögliche Serie: KPMF K75400 / K75500');
    }
  }

  return Array.from(new Set(hints));
}
