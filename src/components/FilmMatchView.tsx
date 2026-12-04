import { AlertCircle, ExternalLink, Loader2, Search, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { FilmProduct, SearchResponsePayload } from '../shared/types.ts';
import { SourceStatusPanel } from './SourceStatusPanel.tsx';

interface FilmMatchViewProps {
  compareList: FilmProduct[];
  onRemoveFromCompare: (filmId: string) => void;
  onAddToCompare: (film: FilmProduct) => void;
  onClearCompare: () => void;
  onSelectDetail: (film: FilmProduct) => void;
  matchLoading: boolean;
  matchError: string | null;
  matchResult: SearchResponsePayload | null;
  onRunFilmMatch: (sourceFilm: {
    brand: string;
    productName: string;
    colorCode: string | null;
    colorName: string | null;
    finish: string | null;
  }) => void;
}

const MISSING = 'Keine Angabe in Quellen';

export function FilmMatchView({
  compareList,
  onRemoveFromCompare,
  onAddToCompare,
  onClearCompare,
  onSelectDetail,
  matchLoading,
  matchError,
  matchResult,
  onRunFilmMatch,
}: FilmMatchViewProps) {
  const [manualBrand, setManualBrand] = useState('ORACAL');
  const [manualCode, setManualCode] = useState('970-070');
  const [manualColor, setManualColor] = useState('Schwarz');
  const [manualFinish, setManualFinish] = useState('Glänzend');

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!manualBrand.trim() || (!manualCode.trim() && !manualColor.trim())) return;
    onRunFilmMatch({
      brand: manualBrand.trim(),
      productName: `${manualBrand.trim()} ${manualCode.trim()}`.trim(),
      colorCode: manualCode.trim() || null,
      colorName: manualColor.trim() || null,
      finish: manualFinish.trim() || null,
    });
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:py-10">
      <div className="border-b border-white/10 pb-6">
        <p className="font-mono text-xs font-medium tracking-[0.16em] text-[#E11D48]">
          HERSTELLERÜBERGREIFENDER FARBVERGLEICH
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          FILM MATCH – VERGLEICHE FOLIEN
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#9CA3AF]">
          Wähle bis zu vier Folien für die Vergleichstabelle oder suche direkt nach passenden
          Alternativen anderer Hersteller (z. B. ORACAL zu HEXIS, 3M, Avery Dennison oder KPMF).
        </p>
      </div>

      {/* Cross-Manufacturer Finder Form */}
      <section className="rounded-lg border border-white/10 bg-[#13151A] p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-white">
          Alternativen anderer Hersteller live recherchieren
        </h2>
        <p className="mt-1 text-xs text-[#9CA3AF]">
          Ausgangsfolie definieren oder direkt aus der Vergleichstabelle unten eine Folie als
          Referenz wählen.
        </p>

        <form
          onSubmit={handleManualSubmit}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div>
            <label htmlFor="match-brand" className="block text-xs text-[#9CA3AF]">
              Ausgangshersteller / Marke
            </label>
            <input
              id="match-brand"
              type="text"
              value={manualBrand}
              onChange={(e) => setManualBrand(e.target.value)}
              placeholder="z. B. ORACAL"
              className="mt-1 h-11 w-full rounded-md border border-white/15 bg-[#0A0B0D] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="match-code" className="block text-xs text-[#9CA3AF]">
              Farbnummer / Serie
            </label>
            <input
              id="match-code"
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="z. B. 970-070"
              className="mt-1 h-11 w-full rounded-md border border-white/15 bg-[#0A0B0D] px-3 font-mono text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="match-color" className="block text-xs text-[#9CA3AF]">
              Farbname
            </label>
            <input
              id="match-color"
              type="text"
              value={manualColor}
              onChange={(e) => setManualColor(e.target.value)}
              placeholder="z. B. Schwarz"
              className="mt-1 h-11 w-full rounded-md border border-white/15 bg-[#0A0B0D] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="match-finish" className="block text-xs text-[#9CA3AF]">
              Oberfläche
            </label>
            <input
              id="match-finish"
              type="text"
              value={manualFinish}
              onChange={(e) => setManualFinish(e.target.value)}
              placeholder="z. B. Glänzend, Matt"
              className="mt-1 h-11 w-full rounded-md border border-white/15 bg-[#0A0B0D] px-3 text-sm text-white focus:border-[#E11D48] focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={matchLoading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#E11D48] px-4 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#BE123C] disabled:opacity-50"
            >
              {matchLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Recherchiere …</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  <span>Alternativen suchen</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Active Comparison Matrix (up to 4 products) */}
      <section aria-label="Folien-Vergleichstabelle" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Vergleichstabelle ({compareList.length}/4 Folien ausgewählt)
            </h2>
            <p className="text-xs text-[#9CA3AF]">
              Nur temporär im Arbeitsspeicher gehalten. Beim Neuladen wird die Auswahl geleert.
            </p>
          </div>
          {compareList.length > 0 && (
            <button
              type="button"
              onClick={onClearCompare}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-[#D1D5DB] hover:border-white/30 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Vergleich leeren</span>
            </button>
          )}
        </div>

        {compareList.length === 0 ? (
          <div className="rounded-lg border border-white/10 bg-[#13151A] p-8 text-center">
            <p className="font-display text-base font-semibold text-white">
              Noch keine Folien im Vergleich ausgewählt.
            </p>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#9CA3AF]">
              Klicke bei Suchtreffern in der Foliensuche, im RAL Finder oder bei den Alternativen
              unten auf „Vergleichen“, um bis zu vier Folien nebeneinander auszuwerten.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#13151A]">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#0A0B0D]/70">
                  <th className="w-44 p-4 font-semibold text-[#9CA3AF]">Merkmal</th>
                  {compareList.map((film) => (
                    <th key={film.id} className="min-w-[200px] p-4 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-medium text-[#93C5FD]">
                            {film.brand}
                          </span>
                          <p className="mt-0.5 font-display text-sm font-bold text-white">
                            {film.colorCode || film.productName}
                          </p>
                          <p className="text-xs font-normal text-[#D1D5DB]">
                            {film.colorName || film.productName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveFromCompare(film.id)}
                          aria-label={`${film.productName} aus Vergleich entfernen`}
                          className="rounded p-1 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectDetail(film)}
                          className="text-[11px] font-semibold text-[#FDA4AF] hover:text-white"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => onRunFilmMatch(film)}
                          className="text-[11px] font-semibold text-[#93C5FD] hover:text-white"
                        >
                          Alternativen suchen
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-[#E5E7EB]">
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Farbvorschau</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="inline-block h-7 w-10 rounded border border-white/20"
                          style={{ backgroundColor: f.previewHex || '#1F232E' }}
                        />
                        <span className="font-mono text-[11px] text-[#9CA3AF]">
                          {f.previewHex || 'Keine Hex-Vorschau'}
                        </span>
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Hersteller / Marke</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5">
                      {f.brand} ({f.manufacturer})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Produktserie</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5 font-mono">
                      {f.series || MISSING}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Vergleichsklassifikation</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5 font-medium text-[#93C5FD]">
                      {f.matchCategory || f.trustLevel}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">
                    Farbton / Helligkeit / Sättigung (Lab)
                  </td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5 font-mono tabular-nums">
                      {f.labValues
                        ? `L* ${f.labValues.l} / a* ${f.labValues.a} / b* ${f.labValues.b}`
                        : 'Keine Lab-Messwerte'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Oberfläche &amp; Glanzgrad</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5">
                      {[f.finish, f.glossLevel].filter(Boolean).join(' · ') || MISSING}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Metallic / Struktur</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5">
                      {[f.metallicEffect, f.structureType].filter(Boolean).join(' · ') || MISSING}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Folientyp &amp; Stärke</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5 font-mono tabular-nums">
                      {[f.filmType, f.thickness].filter(Boolean).join(' · ') || MISSING}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Klebstoff &amp; Luftkanal</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5">
                      {[f.adhesiveType, f.airChannelTech].filter(Boolean).join(' · ') || MISSING}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Außenhaltbarkeit</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5">
                      {f.outdoorDurability || f.manufacturerLifespan || MISSING}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3.5 font-medium text-[#9CA3AF]">Originalquelle</td>
                  {compareList.map((f) => (
                    <td key={f.id} className="p-3.5">
                      <a
                        href={f.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#93C5FD] hover:text-white"
                      >
                        <span className="truncate max-w-[160px]">{f.primarySourceName}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Live Cross-Manufacturer Match Results */}
      {matchError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-[#E11D48]/50 bg-[#E11D48]/10 p-4 text-sm text-[#FECDD3]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FB7185]" />
          <p>{matchError}</p>
        </div>
      )}

      {matchLoading && (
        <div className="rounded-lg border border-white/10 bg-[#13151A] p-6">
          <div className="flex items-center gap-3 text-sm font-medium text-white">
            <Loader2 className="h-4 w-4 animate-spin text-[#E11D48]" />
            <span>Recherchiere vergleichbare Folien über alle anderen Hersteller …</span>
          </div>
        </div>
      )}

      {!matchLoading && matchResult && (
        <div className="space-y-5">
          <SourceStatusPanel
            sourceLogs={matchResult.sourceLogs}
            checkedAt={matchResult.checkedAt}
          />

          <h3 className="font-display text-lg font-bold text-white">
            Gefundene Alternativen für „{matchResult.query}“ ({matchResult.products.length})
          </h3>

          {matchResult.products.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {matchResult.products.map((alt) => {
                const inCompare = compareList.some((c) => c.id === alt.id);
                return (
                  <div
                    key={alt.id}
                    className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#13151A] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#93C5FD]">{alt.brand}</span>
                        <span className="font-medium text-[#D1D5DB]">
                          {alt.matchCategory || 'Visuell ähnlich'}
                        </span>
                      </div>
                      <h4 className="mt-1.5 font-display text-base font-bold text-white">
                        {alt.productName}
                      </h4>
                      <p className="mt-1 font-mono text-sm text-[#60A5FA]">
                        {alt.colorCode || 'Keine Farbnummer'} · {alt.colorName || 'k. A.'}
                      </p>
                      <p className="mt-2 text-xs text-[#9CA3AF]">
                        Oberfläche: <span className="text-[#E5E7EB]">{alt.finish || 'k. A.'}</span>
                        {' · '}Folientyp: <span className="text-[#E5E7EB]">{alt.filmType || 'k. A.'}</span>
                      </p>
                      {alt.finishDifferences && (
                        <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
                          {alt.finishDifferences}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectDetail(alt)}
                          className="rounded bg-[#E11D48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#BE123C]"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={!inCompare && compareList.length >= 4}
                          onClick={() =>
                            inCompare ? onRemoveFromCompare(alt.id) : onAddToCompare(alt)
                          }
                          className="rounded border border-white/15 px-3 py-1.5 text-xs font-medium text-[#D1D5DB] hover:border-white/30 hover:text-white disabled:opacity-40"
                        >
                          {inCompare ? 'Im Vergleich' : '+ Vergleichen'}
                        </button>
                      </div>
                      <a
                        href={alt.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#93C5FD] hover:text-white"
                      >
                        <span>Quelle</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-[#9CA3AF]">
              Keine vergleichbaren Alternativen in den abgefragten Quellen gefunden.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
