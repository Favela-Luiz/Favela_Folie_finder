export type TrustLevel =
  | 'Herstellerinformation'
  | 'Händlerinformation'
  | 'Nicht bestätigte Information'
  | 'Visuelle Schätzung';

export type SourceCheckStatus =
  | 'erfolgreich'
  | 'blockiert'
  | 'nicht_erreichbar'
  | 'zeitueberschreitung'
  | 'keine_treffer'
  | 'suchschnittstelle';

export type SimilarityTier =
  | 'Sehr hohe Ähnlichkeit'
  | 'Hohe Ähnlichkeit'
  | 'Mittlere Ähnlichkeit'
  | 'Geringe Ähnlichkeit';

export type MatchCategory =
  | 'Messtechnisch vergleichbar'
  | 'Visuell ähnlich'
  | 'Ähnliche Farbrichtung'
  | 'Keine ausreichenden Daten';

export interface ResearchSourceLog {
  id: string;
  name: string;
  url: string;
  kind: 'shop' | 'hersteller' | 'suchdienst';
  status: SourceCheckStatus;
  message: string;
  resultCount: number;
  checkedAt: string;
}

export interface FilmSourceReference {
  sourceName: string;
  sourceType: 'Hersteller' | 'Händler' | 'Suchindex';
  url: string;
  trustLevel: TrustLevel;
  checkedAt: string;
  note?: string;
}

export interface FilmColorLab {
  l: number;
  a: number;
  b: number;
  source: TrustLevel;
}

export interface FilmProduct {
  id: string;
  manufacturer: string;
  brand: string;
  series: string | null;
  productName: string;
  articleNumber: string | null;
  colorCode: string | null;
  colorName: string | null;
  description: string | null;
  category: string | null;
  imageUrl: string | null;
  previewHex: string | null;
  previewHexTrust: TrustLevel | null;
  labValues: FilmColorLab | null;

  // Optische Eigenschaften
  finish: string | null;
  glossLevel: string | null;
  metallicEffect: string | null;
  structureType: string | null;

  // Technische Eigenschaften
  filmType: string | null;
  material: string | null;
  thickness: string | null;
  adhesiveType: string | null;
  airChannelTech: string | null;
  adhesiveColor: string | null;
  protectiveLaminate: string | null;
  temperatureResistance: string | null;
  applicationTemp: string | null;
  minApplicationTemp: string | null;
  outdoorDurability: string | null;
  manufacturerLifespan: string | null;
  processingNotes: string | null;
  suitableSubstrates: string | null;
  applications: string[];

  // Quellen & Nachweise
  datasheetUrl: string | null;
  primaryUrl: string;
  primarySourceName: string;
  trustLevel: TrustLevel;
  sources: FilmSourceReference[];
  conflicts: string[];
  checkedAt: string;

  // RAL & Vergleichsmetadaten
  ralSimilarityTier?: SimilarityTier;
  deltaE2000?: number | null;
  deltaEMethod?: 'CIEDE2000 (Lab-Messwerte)' | 'Visuelle Ähnlichkeitsschätzung (unverbindlich)';
  finishDifferences?: string | null;
  matchCategory?: MatchCategory;
  visualSimilarityReason?: string | null;
}

export interface RalReferenceColor {
  code: string;
  numericCode: string;
  system: 'RAL Classic' | 'RAL Design';
  nameDe: string;
  nameEn: string;
  hex: string;
  lab: {
    l: number;
    a: number;
    b: number;
  };
  verifiedReference: boolean;
}

export interface SearchResponsePayload {
  query: string;
  normalizedVariants: string[];
  detectedHints: string[];
  products: FilmProduct[];
  sourceLogs: ResearchSourceLog[];
  checkedAt: string;
  ralReference?: RalReferenceColor | null;
  warnings: string[];
  error?: string;
}

export interface ManufacturerInfo {
  id: string;
  name: string;
  displayName: string;
  parentManufacturer?: string;
  noteDe?: string;
  website: string;
  seriesExamples: string[];
  specialty: string;
  aliases: string[];
}

export interface FixedShopSource {
  id: string;
  name: string;
  domain: string;
  baseUrl: string;
  searchUrlTemplate: string;
}
