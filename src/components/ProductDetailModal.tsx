import {
  AlertTriangle,
  ArrowLeftRight,
  ExternalLink,
  FileText,
  Layers,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FilmProduct } from '../shared/types.ts';

interface ProductDetailModalProps {
  film: FilmProduct | null;
  onClose: () => void;
  isSelectedForCompare: boolean;
  compareDisabled: boolean;
  onToggleCompare: (film: FilmProduct) => void;
  onFindAlternatives: (film: FilmProduct) => void;
}

const MISSING_TEXT = 'Keine Information in den verfügbaren Quellen gefunden.';

function SpecRow({ label, value }: { label: string; value: string | null | undefined }) {
  const hasValue = Boolean(value && value.trim().length > 0);
  return (
    <div className="flex flex-col gap-0.5 border-b border-white/6 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <dt className="text-xs text-[#9CA3AF] shrink-0">{label}</dt>
      <dd
        className={`text-xs sm:text-right ${
          hasValue ? 'font-medium text-[#F3F4F6]' : 'italic text-[#6B7280]'
        }`}
      >
        {hasValue ? value : MISSING_TEXT}
      </dd>
    </div>
  );
}

export function ProductDetailModal({
  film,
  onClose,
  isSelectedForCompare,
  compareDisabled,
  onToggleCompare,
  onFindAlternatives,
}: ProductDetailModalProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [film?.id]);

  useEffect(() => {
    if (!film) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [film, onClose]);

  if (!film) return null;

  const formattedCheckedAt = new Date(film.checkedAt).toLocaleString('de-DE');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-white/15 bg-[#13151A] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/10 bg-[#0A0B0D]/95 px-5 py-4 backdrop-blur">
          <div>
            <p className="text-xs text-[#9CA3AF]">
              {film.brand}
              {film.manufacturer !== film.brand ? ` (${film.manufacturer})` : ''}
              {film.series ? ` · ${film.series}` : ''}
              {' · '}
              <span className="text-[#93C5FD]">{film.trustLevel}</span>
            </p>
            <h2
              id="product-detail-title"
              className="mt-1 font-display text-lg font-bold text-white sm:text-xl"
            >
              {film.productName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Detailansicht schließen"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 text-[#D1D5DB] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-8 p-5 sm:p-6">
          {/* Visual & Actions Top Strip */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0A0B0D] md:col-span-5">
              {film.imageUrl && !imgError ? (
                <img
                  src={film.imageUrl}
                  alt={film.productName}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-52 w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-52 flex-col justify-between p-4"
                  style={{
                    background: film.previewHex
                      ? `linear-gradient(135deg, ${film.previewHex} 0%, #0A0B0D 145%)`
                      : 'linear-gradient(135deg, #1E212B 0%, #0A0B0D 100%)',
                  }}
                >
                  <div className="flex items-center justify-between text-xs text-white/80">
                    <span className="font-mono">{film.brand}</span>
                    <Layers className="h-4 w-4 text-white/50" />
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-bold text-white">
                      {film.colorCode || 'k. A.'}
                    </p>
                    <p className="text-xs text-white/80">
                      {film.previewHex
                        ? `Farbvorschau ${film.previewHex} (${film.previewHexTrust ?? 'Schätzung'})`
                        : 'Kein öffentliches Produktbild verfügbar'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between gap-4 md:col-span-7">
              <div>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-xl font-bold text-[#60A5FA]">
                    {film.colorCode || 'Keine Farbnummer'}
                  </span>
                  {film.colorName && (
                    <span className="text-base font-medium text-white">
                      {film.colorName}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#D1D5DB]">
                  {film.description || MISSING_TEXT}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={film.primaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BE123C]"
                >
                  <span>Originalprodukt öffnen</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                {film.datasheetUrl && (
                  <a
                    href={film.datasheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#E5E7EB] hover:border-white/30 hover:text-white"
                  >
                    <FileText className="h-3.5 w-3.5 text-[#60A5FA]" />
                    <span>Technisches Datenblatt (Quelle)</span>
                  </a>
                )}

                <button
                  type="button"
                  disabled={!isSelectedForCompare && compareDisabled}
                  onClick={() => onToggleCompare(film)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-[#E5E7EB] hover:border-white/30 hover:text-white disabled:opacity-40"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  <span>
                    {isSelectedForCompare ? 'Aus Vergleich entfernen' : 'In Vergleich aufnehmen'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onFindAlternatives(film)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#2563EB]/50 bg-[#2563EB]/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2563EB]/30"
                >
                  <span>Ähnliche Folien anderer Hersteller</span>
                </button>
              </div>
            </div>
          </div>

          {/* Conflict Warning if any */}
          {film.conflicts.length > 0 && (
            <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-xs text-[#FDE68A]">
              <div className="flex items-center gap-2 font-semibold text-white">
                <AlertTriangle className="h-4 w-4 text-[#FBBF24]" />
                <span>Abweichende Angaben zwischen Quellen erkannt</span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {film.conflicts.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {/* 1. Allgemeine & Optische Eigenschaften */}
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <section>
              <h3 className="font-display text-sm font-bold text-white border-b border-white/15 pb-2">
                Allgemeine Eigenschaften
              </h3>
              <dl className="mt-1">
                <SpecRow label="Hersteller" value={film.manufacturer} />
                <SpecRow label="Produktmarke" value={film.brand} />
                <SpecRow label="Produktserie" value={film.series} />
                <SpecRow label="Produktbezeichnung" value={film.productName} />
                <SpecRow label="Artikelnummer" value={film.articleNumber} />
                <SpecRow label="Farbnummer" value={film.colorCode} />
                <SpecRow label="Farbname" value={film.colorName} />
                <SpecRow label="Produktkategorie" value={film.category} />
              </dl>
            </section>

            <section>
              <h3 className="font-display text-sm font-bold text-white border-b border-white/15 pb-2">
                Optische Eigenschaften
              </h3>
              <dl className="mt-1">
                <SpecRow label="Oberfläche" value={film.finish} />
                <SpecRow label="Glanzgrad" value={film.glossLevel} />
                <SpecRow label="Metallic-Effekt" value={film.metallicEffect} />
                <SpecRow label="Struktur / Effekt" value={film.structureType} />
                <SpecRow
                  label="CIELAB-Messwerte"
                  value={
                    film.labValues
                      ? `L* ${film.labValues.l} / a* ${film.labValues.a} / b* ${film.labValues.b} (${film.labValues.source})`
                      : null
                  }
                />
              </dl>

              <h3 className="mt-6 font-display text-sm font-bold text-white border-b border-white/15 pb-2">
                Anwendungsbereiche
              </h3>
              <p className="mt-2.5 text-xs leading-relaxed text-[#E5E7EB]">
                {film.applications.length > 0 ? film.applications.join(' · ') : MISSING_TEXT}
              </p>
            </section>
          </div>

          {/* 2. Technische Eigenschaften */}
          <section>
            <h3 className="font-display text-sm font-bold text-white border-b border-white/15 pb-2">
              Technische Eigenschaften
            </h3>
            <div className="mt-1 grid grid-cols-1 gap-x-8 md:grid-cols-2">
              <dl>
                <SpecRow label="Folientyp" value={film.filmType} />
                <SpecRow label="Material" value={film.material} />
                <SpecRow label="Materialstärke" value={film.thickness} />
                <SpecRow label="Klebstoffart" value={film.adhesiveType} />
                <SpecRow label="Luftkanal-Technologie" value={film.airChannelTech} />
                <SpecRow label="Klebstofffarbe" value={film.adhesiveColor} />
                <SpecRow label="Schutzlaminat" value={film.protectiveLaminate} />
              </dl>
              <dl>
                <SpecRow label="Temperaturbeständigkeit" value={film.temperatureResistance} />
                <SpecRow label="Verarbeitungstemperatur" value={film.applicationTemp} />
                <SpecRow label="Min. Verarbeitungstemperatur" value={film.minApplicationTemp} />
                <SpecRow label="Haltbarkeit im Außenbereich" value={film.outdoorDurability} />
                <SpecRow label="Herstellerangaben Lebensdauer" value={film.manufacturerLifespan} />
                <SpecRow label="Geeignete Untergründe" value={film.suitableSubstrates} />
                <SpecRow label="Besondere Verarbeitungshinweise" value={film.processingNotes} />
              </dl>
            </div>
          </section>

          {/* 3. Quellennachweise */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
              <h3 className="font-display text-sm font-bold text-white">
                Quellennachweise ({film.sources.length})
              </h3>
              <span className="font-mono text-[11px] text-[#9CA3AF]">
                Recherchiert am {formattedCheckedAt}
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {film.sources.map((src, i) => (
                <div
                  key={`${src.url}-${i}`}
                  className="flex flex-col justify-between gap-2 rounded-md border border-white/8 bg-[#0A0B0D]/70 p-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {src.sourceName}{' '}
                      <span className="font-normal text-[#9CA3AF]">
                        · {src.sourceType} · {src.trustLevel}
                      </span>
                    </p>
                    {src.note && <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{src.note}</p>}
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#93C5FD] hover:text-white"
                  >
                    <span>Webseite öffnen</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
