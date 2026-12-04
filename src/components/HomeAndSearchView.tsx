import { AlertCircle, ArrowRight, Loader2, Search, ShieldCheck } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { MANUFACTURERS } from '../shared/manufacturers.ts';
import type { FilmProduct, SearchResponsePayload } from '../shared/types.ts';
import { FilmCard } from './FilmCard.tsx';
import type { AppSection } from './Header.tsx';
import { SourceStatusPanel } from './SourceStatusPanel.tsx';

const DEMO_EXAMPLES = [
  'ORACAL 970-070',
  'HEXIS HX20B04B',
  'Avery Dennison SW900',
  '3M 2080',
  'KPMF K75400',
  'STEK DYNO',
  'APA',
];

interface HomeAndSearchViewProps {
  mode: 'home' | 'search';
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitSearch: (queryOverride?: string) => void;
  loading: boolean;
  error: string | null;
  searchResult: SearchResponsePayload | null;
  compareList: FilmProduct[];
  onSelectDetail: (film: FilmProduct) => void;
  onToggleCompare: (film: FilmProduct) => void;
  onNavigate: (section: AppSection) => void;
}

export function HomeAndSearchView({
  mode,
  query,
  onQueryChange,
  onSubmitSearch,
  loading,
  error,
  searchResult,
  compareList,
  onSelectDetail,
  onToggleCompare,
  onNavigate,
}: HomeAndSearchViewProps) {
  const [brandFilter, setBrandFilter] = useState<string>('alle');

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    setBrandFilter('alle');
    onSubmitSearch();
  };

  const handleExampleClick = (example: string) => {
    setBrandFilter('alle');
    onQueryChange(example);
    onSubmitSearch(example);
  };

  const availableBrands = useMemo(() => {
    if (!searchResult?.products) return [];
    const set = new Set<string>();
    for (const p of searchResult.products) {
      set.add(p.brand);
    }
    return Array.from(set);
  }, [searchResult]);

  const filteredProducts = useMemo(() => {
    if (!searchResult?.products) return [];
    if (brandFilter === 'alle') return searchResult.products;
    return searchResult.products.filter((p) => p.brand === brandFilter);
  }, [searchResult, brandFilter]);

  return (
    <div className="space-y-10 pb-16">
      {/* Hero / Search Header */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#0A0B0D]">
        {mode === 'home' && (
          <>
            <img
              src="/src/assets/images/hero_wrap_studio_1796327117253.jpg"
              alt="Fahrzeugteil mit satin-anthrazitfarbener Vollverklebungsfolie im Studio"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0A0B0D]/80 via-[#0A0B0D]/85 to-[#0A0B0D]"
            />
          </>
        )}

        <div className="relative mx-auto max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14 lg:py-16">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-medium tracking-[0.18em] text-[#93C5FD]">
              FAVELA INDUSTRIES · DIGITALES FOLIEN-NACHSCHLAGEWERK
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white text-balance sm:text-5xl">
              Finde deine Folie.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#D1D5DB] sm:text-lg">
              Farbnummer eingeben und passende Folien aller Hersteller finden.
            </p>
          </div>

          {/* Central Search Bar */}
          <form onSubmit={handleFormSubmit} className="mt-7 max-w-4xl">
            <label htmlFor="main-film-search" className="sr-only">
              Folien-Suchbegriff eingeben
            </label>
            <div className="flex flex-col gap-2.5 rounded-lg border border-white/15 bg-[#13151A]/95 p-2 shadow-2xl sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF]"
                  aria-hidden="true"
                />
                <input
                  id="main-film-search"
                  type="text"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="Farbnummer, Artikelnummer, Farbname oder Produktserie eingeben …"
                  className="h-12 w-full rounded-md bg-transparent pl-11 pr-4 text-sm text-white placeholder-[#6B7280] focus:outline-none sm:text-base"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-[#E11D48] px-6 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#BE123C] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Recherchiere …</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    <span>Folien suchen</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Example Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#9CA3AF]">
              Beispiele (Live-Recherche):
            </span>
            {DEMO_EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => handleExampleClick(ex)}
                className="rounded border border-white/10 bg-[#13151A]/90 px-2.5 py-1.5 font-mono text-xs text-[#D1D5DB] whitespace-nowrap transition-colors hover:border-[#2563EB]/60 hover:text-white"
              >
                {ex}
              </button>
            ))}
          </div>

          <p className="mt-3 text-xs text-[#9CA3AF]">
            Unterstützt exakte/teilweise Farbnummern, Schreibweisen mit oder ohne Bindestrich/Leerzeichen
            (z. B. <span className="font-mono text-[#D1D5DB]">970070</span> /{' '}
            <span className="font-mono text-[#D1D5DB]">970-070</span> /{' '}
            <span className="font-mono text-[#D1D5DB]">970 070</span>) über alle {MANUFACTURERS.length} Hersteller.
          </p>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 sm:px-6">
        {/* Error State */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-[#E11D48]/50 bg-[#E11D48]/10 p-4 text-sm text-[#FECDD3]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FB7185]" />
            <div>
              <p className="font-semibold text-white">Hinweis zur Live-Abfrage</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && (
          <div className="space-y-4">
            <div className="rounded-lg border border-white/10 bg-[#13151A] p-5">
              <div className="flex items-center gap-3 text-sm font-medium text-white">
                <Loader2 className="h-4 w-4 animate-spin text-[#60A5FA]" />
                <span>
                  Durchsuche die 4 Folien-Shops und Herstellerquellen nach „{query}“ …
                </span>
              </div>
              <p className="mt-2 text-xs text-[#9CA3AF]">
                Prüfung von sign-wrap.de, folienlager.com, groener-schulze.com, foliencenter24.com sowie offiziellen Herstellerdatenblättern läuft im Arbeitsspeicher.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-96 animate-pulse rounded-lg border border-white/8 bg-[#13151A]"
                />
              ))}
            </div>
          </div>
        )}

        {/* Search Results */}
        {!loading && searchResult && (
          <div className="space-y-6">
            <SourceStatusPanel
              sourceLogs={searchResult.sourceLogs}
              checkedAt={searchResult.checkedAt}
              normalizedVariants={searchResult.normalizedVariants}
              detectedHints={searchResult.detectedHints}
            />

            {searchResult.warnings.length > 0 && (
              <div className="rounded-lg border border-white/10 bg-[#13151A] p-4 text-xs text-[#D1D5DB]">
                <span className="font-semibold text-white">Recherchehinweise: </span>
                {searchResult.warnings.join(' · ')}
              </div>
            )}

            {/* Results Header + Manufacturer Filter */}
            <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Gefundene Folien ({filteredProducts.length})
                </h2>
                <p className="text-xs text-[#9CA3AF]">
                  Suchbegriff: <span className="font-mono text-[#E5E7EB]">{searchResult.query}</span>
                </p>
              </div>

              {availableBrands.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-[#13151A] p-1">
                  <button
                    type="button"
                    onClick={() => setBrandFilter('alle')}
                    className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      brandFilter === 'alle'
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    Alle ({searchResult.products.length})
                  </button>
                  {availableBrands.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBrandFilter(b)}
                      className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        brandFilter === b
                          ? 'bg-[#2563EB] text-white'
                          : 'text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((film) => (
                  <FilmCard
                    key={film.id}
                    film={film}
                    isSelectedForCompare={compareList.some((c) => c.id === film.id)}
                    compareDisabled={compareList.length >= 4}
                    onSelectDetail={onSelectDetail}
                    onToggleCompare={onToggleCompare}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-white/10 bg-[#13151A] p-8 text-center">
                <p className="font-display text-base font-semibold text-white">
                  Keine bestätigten Treffer für „{searchResult.query}“ gefunden.
                </p>
                <p className="mx-auto mt-2 max-w-lg text-sm text-[#9CA3AF]">
                  Prüfe die Schreibweise der Farbnummer oder suche direkt über den Seriennamen (z. B.
                  ORACAL 970, HEXIS HX20000, Avery SW900, 3M 2080). Es werden grundsätzlich keine
                  erfundenen Platzhalter-Treffer angezeigt.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Home Feature Overview (shown on Startseite when no active search or below results) */}
        {mode === 'home' && !searchResult && !loading && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#13151A] p-6">
                <div>
                  <span className="font-mono text-xs font-medium text-[#E11D48]">
                    01 · FOLIENNUMMERN-SUCHE
                  </span>
                  <h2 className="mt-2 font-display text-lg font-bold text-white">
                    Herstellerübergreifende Suche
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                    Erkennt Nummern mit und ohne Bindestrich oder Leerzeichen und recherchiert
                    gleichzeitig über alle {MANUFACTURERS.length} Folienmarken sowie die 4
                    Fachhändler-Quellen.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('search')}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FDA4AF]"
                >
                  <span>Zur erweiterten Foliensuche</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#13151A] p-6">
                <div>
                  <span className="font-mono text-xs font-medium text-[#60A5FA]">
                    02 · RAL FINDER
                  </span>
                  <h2 className="mt-2 font-display text-lg font-bold text-white">
                    RAL-Farbton zu passender Folie
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                    RAL Classic und RAL Design Nummern eingeben, CIELAB-Referenzwerte prüfen und
                    passende Folien mit Delta E 2000 (sofern Messwerte vorliegen) vergleichen.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('ral')}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#93C5FD]"
                >
                  <span>RAL Finder öffnen</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#13151A] p-6">
                <div>
                  <span className="font-mono text-xs font-medium text-[#D1D5DB]">
                    03 · FILM MATCH
                  </span>
                  <h2 className="mt-2 font-display text-lg font-bold text-white">
                    Hersteller-Alternativen vergleichen
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
                    Bis zu vier Folien direkt in einer technischen Matrix vergleichen: Oberfläche,
                    Glanzgrad, Folientyp, Stärke, Luftkanal-Technik und Farbähnlichkeit.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('match')}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FDA4AF]"
                >
                  <span>Film Match öffnen</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Studio Feature Split */}
            <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-lg border border-white/10 bg-[#13151A] lg:grid-cols-12">
              <div className="relative min-h-[220px] lg:col-span-5">
                <img
                  src="/src/assets/images/film_sample_deck_1796327116788.jpg"
                  alt="Folienfarbfächer auf eloxiertem Werkstatttisch"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
                <div className="flex items-center gap-2 text-xs font-medium text-[#93C5FD]">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Datensparsame Werkstattauslegung</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-white sm:text-2xl">
                  Temporäre Live-Recherche ohne Datenbank
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#9CA3AF]">
                  Alle Ergebnisse werden ausschließlich für die aktuelle Sitzung im Arbeitsspeicher
                  verarbeitet. Beim Neuladen der Seite werden sämtliche Suchergebnisse und
                  Vergleichslisten vollständig gelöscht. Keine Benutzerkonten, keine Uploads, keine
                  Downloads, keine persistente Produktdatenbank.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('manufacturers')}
                    className="rounded-md border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:border-white/30"
                  >
                    Alle {MANUFACTURERS.length} Hersteller &amp; 4 Shop-Quellen ansehen
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
