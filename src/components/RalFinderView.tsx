import { AlertCircle, AlertTriangle, Loader2, Palette, Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { parseRalQuery } from '../shared/ralData.ts';
import type { FilmProduct, SearchResponsePayload, SimilarityTier } from '../shared/types.ts';
import { FilmCard } from './FilmCard.tsx';
import { SourceStatusPanel } from './SourceStatusPanel.tsx';

const QUICK_RAL_EXAMPLES = [
  'RAL 7016',
  'RAL 9005',
  'RAL 3020',
  'RAL 5010',
  'RAL 1023',
  'RAL 6005',
];

const TIER_ORDER: SimilarityTier[] = [
  'Sehr hohe Ähnlichkeit',
  'Hohe Ähnlichkeit',
  'Mittlere Ähnlichkeit',
  'Geringe Ähnlichkeit',
];

interface RalFinderViewProps {
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitRal: (queryOverride?: string) => void;
  loading: boolean;
  error: string | null;
  ralResult: SearchResponsePayload | null;
  compareList: FilmProduct[];
  onSelectDetail: (film: FilmProduct) => void;
  onToggleCompare: (film: FilmProduct) => void;
}

export function RalFinderView({
  query,
  onQueryChange,
  onSubmitRal,
  loading,
  error,
  ralResult,
  compareList,
  onSelectDetail,
  onToggleCompare,
}: RalFinderViewProps) {
  const [pinnedFilmIds, setPinnedFilmIds] = useState<string[]>([]);

  const liveRalPreview = useMemo(() => parseRalQuery(query), [query]);
  const activeRal = ralResult?.ralReference ?? liveRalPreview;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPinnedFilmIds([]);
    onSubmitRal();
  };

  const handleQuickExample = (code: string) => {
    setPinnedFilmIds([]);
    onQueryChange(code);
    onSubmitRal(code);
  };

  const togglePinForSwatchCompare = (filmId: string) => {
    setPinnedFilmIds((prev) => {
      if (prev.includes(filmId)) return prev.filter((id) => id !== filmId);
      if (prev.length >= 3) return [...prev.slice(1), filmId];
      return [...prev, filmId];
    });
  };

  const pinnedFilms = useMemo(() => {
    if (!ralResult?.products) return [];
    const selected = ralResult.products.filter((p) => pinnedFilmIds.includes(p.id));
    if (selected.length > 0) return selected;
    return ralResult.products.slice(0, 3);
  }, [ralResult, pinnedFilmIds]);

  const groupedByTier = useMemo(() => {
    if (!ralResult?.products) return [];
    return TIER_ORDER.map((tier) => ({
      tier,
      items: ralResult.products.filter(
        (p) => (p.ralSimilarityTier ?? 'Mittlere Ähnlichkeit') === tier
      ),
    })).filter((g) => g.items.length > 0);
  }, [ralResult]);

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:py-10">
      {/* Header & Search */}
      <section className="rounded-lg border border-white/10 bg-[#13151A] p-5 sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-[0.16em] text-[#60A5FA]">
              RAL CLASSIC &amp; RAL DESIGN FARBVERGLEICH
            </p>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              RAL FINDER – FINDE DEINE PASSENDE FOLIE
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#9CA3AF]">
              Gib eine RAL-Nummer (z. B. <span className="font-mono text-[#D1D5DB]">7016</span>,{' '}
              <span className="font-mono text-[#D1D5DB]">RAL7016</span>,{' '}
              <span className="font-mono text-[#D1D5DB]">RAL 7016</span>) oder einen RAL-Farbnamen
              ein. Das System durchsucht alle 17 Hersteller &amp; Marken sowie die 4 Folien-Shops
              und sortiert Treffer nach Ähnlichkeit.
            </p>

            <form onSubmit={handleSubmit} className="mt-5">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <Palette
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="RAL-Nummer oder Farbname eingeben (z. B. RAL 7016, Anthrazitgrau) …"
                    className="h-12 w-full rounded-md border border-white/15 bg-[#0A0B0D] pl-10 pr-4 text-sm text-white placeholder-[#6B7280] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-[#2563EB] px-6 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Suche RAL-Folien …</span>
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      <span>RAL vergleichen</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#9CA3AF]">Schnellwahl:</span>
              {QUICK_RAL_EXAMPLES.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleQuickExample(code)}
                  className="rounded border border-white/10 bg-[#0A0B0D] px-2.5 py-1 font-mono text-xs text-[#D1D5DB] hover:border-[#2563EB]/60 hover:text-white"
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          {/* Verified RAL Reference Box */}
          <div className="w-full shrink-0 rounded-lg border border-white/10 bg-[#0A0B0D] p-4 lg:w-80">
            {activeRal ? (
              <div>
                <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                  <span>{activeRal.system}</span>
                  <span>
                    {activeRal.verifiedReference ? 'Verifizierte Referenz' : 'LCH-Berechnung'}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-3.5">
                  <div
                    className="h-16 w-16 shrink-0 rounded-md border border-white/20 shadow-inner"
                    style={{ backgroundColor: activeRal.hex }}
                    aria-label={`Farbfeld ${activeRal.code}`}
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-lg font-bold text-white">
                      {activeRal.code}
                    </p>
                    <p className="truncate text-sm font-medium text-[#E5E7EB]">
                      {activeRal.nameDe}
                    </p>
                    <p className="truncate text-xs text-[#9CA3AF]">
                      {activeRal.nameEn}
                    </p>
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-white/8 pt-3 font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                  <div>
                    <dt>Referenz-Hex</dt>
                    <dd className="text-[#D1D5DB]">{activeRal.hex}</dd>
                  </div>
                  <div>
                    <dt>CIELAB (D65)</dt>
                    <dd className="text-[#D1D5DB]">
                      {activeRal.lab.l} / {activeRal.lab.a} / {activeRal.lab.b}
                    </dd>
                  </div>
                </dl>
              </div>
            ) : (
              <div className="flex h-36 flex-col justify-center text-xs text-[#9CA3AF]">
                <p className="font-semibold text-white">RAL-Referenzvorschau</p>
                <p className="mt-1 leading-relaxed">
                  Gib eine gültige RAL-Classic-Nummer (z. B. 7016) oder RAL-Design-Nummer ein, um
                  Referenzfarbton und CIELAB-Werte vorab zu prüfen.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Mandatory Physical Sample Disclaimer */}
      <div className="flex items-start gap-3 rounded-lg border border-[#2563EB]/35 bg-[#2563EB]/10 p-4 text-xs leading-relaxed text-[#DBEAFE]">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
        <p>
          <strong className="font-semibold text-white">Wichtiger Werkstatthinweis:</strong> Die
          Bildschirmdarstellung ersetzt nicht die Prüfung mit einem physischen Original-Folienmuster
          und RAL-Fächer. Delta-E-2000-Werte werden ausschließlich berechnet, wenn für beide Farben
          verlässliche Lab-Messwerte vorliegen; andernfalls erfolgt eine ausdrücklich unverbindliche
          visuelle Ähnlichkeitsschätzung unter Berücksichtigung von Glanzgrad, Metallic-, Perl- und
          Struktureffekten.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-[#E11D48]/50 bg-[#E11D48]/10 p-4 text-sm text-[#FECDD3]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FB7185]" />
          <p>{error}</p>
        </div>
      )}

      {loading && (
        <div className="rounded-lg border border-white/10 bg-[#13151A] p-6">
          <div className="flex items-center gap-3 text-sm font-medium text-white">
            <Loader2 className="h-4 w-4 animate-spin text-[#60A5FA]" />
            <span>
              Recherchiere passende Folien aller Hersteller für {activeRal ? activeRal.code : query} …
            </span>
          </div>
        </div>
      )}

      {!loading && ralResult && (
        <div className="space-y-8">
          <SourceStatusPanel
            sourceLogs={ralResult.sourceLogs}
            checkedAt={ralResult.checkedAt}
          />

          {/* Side-by-Side Swatch Comparison against RAL Reference */}
          {activeRal && ralResult.products.length > 0 && (
            <section className="rounded-lg border border-white/10 bg-[#13151A] p-5">
              <div className="flex flex-col gap-1 border-b border-white/10 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    Direkter Farbvergleich neben {activeRal.code} ({activeRal.nameDe})
                  </h2>
                  <p className="text-xs text-[#9CA3AF]">
                    Klicke bei beliebigen Treffern unten auf „Neben RAL anheften“, um bis zu 3
                    Folien direkt gegen den RAL-Farbton zu prüfen.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {/* RAL Reference Swatch */}
                <div className="overflow-hidden rounded-md border border-[#2563EB]/60 bg-[#0A0B0D]">
                  <div
                    className="h-24 w-full border-b border-white/10"
                    style={{ backgroundColor: activeRal.hex }}
                  />
                  <div className="p-3">
                    <p className="font-mono text-xs text-[#60A5FA]">RAL-Referenz</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-white">
                      {activeRal.code}
                    </p>
                    <p className="text-xs text-[#D1D5DB]">{activeRal.nameDe}</p>
                    <p className="mt-1 font-mono text-[11px] text-[#9CA3AF]">
                      L* {activeRal.lab.l} · a* {activeRal.lab.a} · b* {activeRal.lab.b}
                    </p>
                  </div>
                </div>

                {/* Pinned Film Swatches */}
                {pinnedFilms.map((film) => (
                  <div
                    key={film.id}
                    className="overflow-hidden rounded-md border border-white/15 bg-[#0A0B0D]"
                  >
                    <div
                      className="flex h-24 w-full items-end justify-between border-b border-white/10 p-2"
                      style={{
                        backgroundColor: film.previewHex || '#1F232E',
                      }}
                    >
                      <span className="rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-white">
                        {film.previewHex ? `Vorschau ${film.previewHex}` : 'Keine Hex-Vorschau'}
                      </span>
                    </div>
                    <div className="p-3">
                      <p className="text-xs font-semibold text-[#D1D5DB]">
                        {film.brand}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-white">
                        {film.colorCode || film.articleNumber || 'k. A.'}
                      </p>
                      <p className="truncate text-xs text-[#D1D5DB]">
                        {film.colorName || film.productName}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[11px]">
                        <span className="text-[#9CA3AF]">
                          {film.finish || 'Oberfläche k. A.'}
                        </span>
                        <span className="font-mono text-[#60A5FA]">
                          {film.deltaE2000 != null
                            ? `ΔE ${film.deltaE2000.toFixed(2)}`
                            : 'Schätzung'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Tiered Results */}
          {groupedByTier.length > 0 ? (
            <div className="space-y-8">
              {groupedByTier.map((group) => (
                <section key={group.tier} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <h2 className="font-display text-lg font-bold text-white">
                      {group.tier} ({group.items.length})
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {group.items.map((film) => {
                      const isPinned = pinnedFilmIds.includes(film.id);
                      return (
                        <div key={film.id} className="flex flex-col gap-2">
                          <FilmCard
                            film={film}
                            isSelectedForCompare={compareList.some((c) => c.id === film.id)}
                            compareDisabled={compareList.length >= 4}
                            onSelectDetail={onSelectDetail}
                            onToggleCompare={onToggleCompare}
                            showRalMatchInfo
                          />
                          <button
                            type="button"
                            onClick={() => togglePinForSwatchCompare(film.id)}
                            className={`rounded border px-3 py-1.5 text-xs font-medium transition-colors ${
                              isPinned
                                ? 'border-[#2563EB] bg-[#2563EB]/20 text-white'
                                : 'border-white/10 bg-[#13151A] text-[#9CA3AF] hover:text-white'
                            }`}
                          >
                            {isPinned
                              ? 'Aus RAL-Direktvergleich entfernen'
                              : 'Neben RAL-Farbton anheften'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-[#13151A] p-8 text-center">
              <p className="font-display text-base font-semibold text-white">
                Keine passenden Folien für diese RAL-Anfrage gefunden.
              </p>
              <p className="mt-2 text-sm text-[#9CA3AF]">
                Prüfe eine andere RAL-Nummer oder starte eine direkte Farbnamensuche.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
