import { ArrowLeftRight, Check, ExternalLink, Layers } from 'lucide-react';
import { useState } from 'react';
import type { FilmProduct } from '../shared/types.ts';

interface FilmCardProps {
  film: FilmProduct;
  isSelectedForCompare: boolean;
  compareDisabled: boolean;
  onSelectDetail: (film: FilmProduct) => void;
  onToggleCompare: (film: FilmProduct) => void;
  showRalMatchInfo?: boolean;
}

export function FilmCard({
  film,
  isSelectedForCompare,
  compareDisabled,
  onSelectDetail,
  onToggleCompare,
  showRalMatchInfo = false,
}: FilmCardProps) {
  const [imgError, setImgError] = useState(false);

  const showImage = Boolean(film.imageUrl && !imgError);
  const swatchColor = film.previewHex || '#272A33';

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-lg border border-white/10 bg-[#13151A] transition-colors hover:border-white/20">
      <div>
        {/* Visual Preview Area */}
        <button
          type="button"
          onClick={() => onSelectDetail(film)}
          className="group relative block h-44 w-full overflow-hidden border-b border-white/10 bg-[#0A0B0D] text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#3B82F6]"
        >
          {showImage ? (
            <img
              src={film.imageUrl!}
              alt={`${film.brand} ${film.productName}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
            />
          ) : (
            <div
              className="relative flex h-full w-full flex-col justify-between p-4"
              style={{
                background: film.previewHex
                  ? `linear-gradient(135deg, ${swatchColor} 0%, #111318 145%)`
                  : 'linear-gradient(135deg, #1E212B 0%, #0D0F14 100%)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-white/80 drop-shadow">
                  {film.brand}
                </span>
                <span className="font-mono text-[11px] text-white/70">
                  {film.previewHex ? `Vorschau ${film.previewHex}` : 'Kein Produktbild'}
                </span>
              </div>
              <div className="flex items-end justify-between">
                <span className="font-mono text-xl font-bold tracking-tight text-white drop-shadow">
                  {film.colorCode || film.articleNumber || 'N/A'}
                </span>
                <Layers className="h-5 w-5 text-white/40" aria-hidden="true" />
              </div>
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
          />
          <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-[11px] text-[#E5E7EB]">
            <span className="truncate font-medium">{film.trustLevel}</span>
            {film.previewHex && (
              <span className="flex items-center gap-1.5 shrink-0 font-mono">
                <span
                  className="inline-block h-3 w-3 rounded-xs border border-white/30"
                  style={{ backgroundColor: film.previewHex }}
                />
                {film.previewHex}
              </span>
            )}
          </div>
        </button>

        {/* Card Content */}
        <div className="p-4 sm:p-5">
          {/* Clean Unboxed Metadata Line (Zero-Pill Rule) */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9CA3AF]">
            <span className="font-semibold text-[#D1D5DB]">{film.brand}</span>
            {film.manufacturer !== film.brand && (
              <>
                <span aria-hidden="true">·</span>
                <span>{film.manufacturer}</span>
              </>
            )}
            {film.series && (
              <>
                <span aria-hidden="true">·</span>
                <span>{film.series}</span>
              </>
            )}
          </div>

          <h3 className="mt-1.5 font-display text-base font-bold leading-snug text-white">
            <button
              type="button"
              onClick={() => onSelectDetail(film)}
              className="text-left hover:text-[#FDA4AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
            >
              {film.productName}
            </button>
          </h3>

          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
            <span className="font-mono font-semibold tabular-nums text-[#60A5FA]">
              {film.colorCode || 'Keine Farbnummer'}
            </span>
            {film.colorName && (
              <span className="text-[#D1D5DB]">{film.colorName}</span>
            )}
          </div>

          {/* RAL Match Specific Info */}
          {showRalMatchInfo && (
            <div className="mt-3 rounded-md border border-white/10 bg-[#0A0B0D]/80 p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white">
                  {film.ralSimilarityTier || 'Ähnlichkeit geprüft'}
                </span>
                {film.deltaE2000 != null ? (
                  <span className="font-mono font-semibold tabular-nums text-[#60A5FA]">
                    ΔE₂₀₀₀ {film.deltaE2000.toFixed(2)}
                  </span>
                ) : (
                  <span className="text-[11px] text-[#FBBF24]">
                    Visuelle Schätzung
                  </span>
                )}
              </div>
              {film.finishDifferences && (
                <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                  {film.finishDifferences}
                </p>
              )}
            </div>
          )}

          {/* Key Technical Summary */}
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-white/8 pt-3 text-xs">
            <div>
              <dt className="text-[#9CA3AF]">Oberfläche</dt>
              <dd className="mt-0.5 font-medium text-[#E5E7EB]">
                {film.finish || 'Keine Information'}
              </dd>
            </div>
            <div>
              <dt className="text-[#9CA3AF]">Folientyp</dt>
              <dd className="mt-0.5 font-medium text-[#E5E7EB]">
                {film.filmType || 'Keine Information'}
              </dd>
            </div>
            <div>
              <dt className="text-[#9CA3AF]">Stärke / Kleber</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-[#E5E7EB]">
                {film.thickness || film.airChannelTech || 'Keine Information'}
              </dd>
            </div>
            <div>
              <dt className="text-[#9CA3AF]">Quelle</dt>
              <dd className="mt-0.5 truncate text-[#E5E7EB]">
                {film.primarySourceName}
              </dd>
            </div>
          </dl>

          {film.conflicts.length > 0 && (
            <p className="mt-3 text-xs font-medium text-[#FBBF24]">
              Hinweis: Abweichende Angaben zwischen Quellen erkannt.
            </p>
          )}
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0A0B0D]/40 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectDetail(film)}
            className="min-h-[38px] rounded-md bg-[#E11D48] px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#BE123C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
          >
            Details
          </button>

          <button
            type="button"
            disabled={!isSelectedForCompare && compareDisabled}
            onClick={() => onToggleCompare(film)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6] ${
              isSelectedForCompare
                ? 'border-[#2563EB] bg-[#2563EB]/20 text-white'
                : compareDisabled
                ? 'cursor-not-allowed border-white/5 bg-white/5 text-[#6B7280]'
                : 'border-white/15 bg-transparent text-[#D1D5DB] hover:border-white/30 hover:text-white'
            }`}
          >
            {isSelectedForCompare ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>Im Vergleich</span>
              </>
            ) : (
              <>
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>Vergleichen</span>
              </>
            )}
          </button>
        </div>

        <a
          href={film.primaryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[38px] items-center gap-1 text-xs font-medium text-[#93C5FD] whitespace-nowrap hover:text-white"
        >
          <span>Originalquelle</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </article>
  );
}
