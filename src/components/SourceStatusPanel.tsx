import { AlertTriangle, CheckCircle2, Clock, ExternalLink, Search, ShieldAlert, XCircle } from 'lucide-react';
import type { ResearchSourceLog, SourceCheckStatus } from '../shared/types.ts';

interface SourceStatusPanelProps {
  sourceLogs: ResearchSourceLog[];
  checkedAt: string;
  normalizedVariants?: string[];
  detectedHints?: string[];
}

function getStatusMeta(status: SourceCheckStatus): {
  label: string;
  colorClass: string;
  Icon: typeof CheckCircle2;
} {
  switch (status) {
    case 'erfolgreich':
      return {
        label: 'Direktabfrage erfolgreich',
        colorClass: 'text-[#4ADE80]',
        Icon: CheckCircle2,
      };
    case 'suchschnittstelle':
      return {
        label: 'Suchschnittstelle aktiv',
        colorClass: 'text-[#60A5FA]',
        Icon: Search,
      };
    case 'blockiert':
      return {
        label: 'Abfrage blockiert',
        colorClass: 'text-[#FBBF24]',
        Icon: ShieldAlert,
      };
    case 'zeitueberschreitung':
      return {
        label: 'Zeitüberschreitung',
        colorClass: 'text-[#FBBF24]',
        Icon: Clock,
      };
    case 'nicht_erreichbar':
      return {
        label: 'Nicht erreichbar',
        colorClass: 'text-[#F87171]',
        Icon: XCircle,
      };
    case 'keine_treffer':
    default:
      return {
        label: 'Keine direkten Treffer',
        colorClass: 'text-[#9CA3AF]',
        Icon: AlertTriangle,
      };
  }
}

export function SourceStatusPanel({
  sourceLogs,
  checkedAt,
  normalizedVariants,
  detectedHints,
}: SourceStatusPanelProps) {
  if (!sourceLogs || sourceLogs.length === 0) return null;

  const formattedTime = new Date(checkedAt).toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <section
      aria-label="Quellenstatus der Live-Recherche"
      className="rounded-lg border border-white/10 bg-[#13151A] p-4 sm:p-5"
    >
      <div className="flex flex-col gap-2 border-b border-white/10 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-sm font-semibold text-white">
            Transparenter Quellenstatus
          </h2>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            Live-Abruf vom {new Date(checkedAt).toLocaleDateString('de-DE')} um{' '}
            <span className="font-mono tabular-nums text-[#D1D5DB]">{formattedTime} Uhr</span>
            {' · '}Keine dauerhafte Datenspeicherung
          </p>
        </div>

        {(normalizedVariants && normalizedVariants.length > 1) ||
        (detectedHints && detectedHints.length > 0) ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9CA3AF]">
            {normalizedVariants && normalizedVariants.length > 1 && (
              <span>
                Suchvarianten:{' '}
                <span className="font-mono text-[#D1D5DB]">
                  {normalizedVariants.join(' / ')}
                </span>
              </span>
            )}
            {detectedHints && detectedHints.length > 0 && (
              <span>
                Erkannt:{' '}
                <span className="text-[#93C5FD]">{detectedHints.join(' · ')}</span>
              </span>
            )}
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
        {sourceLogs.map((log) => {
          const { label, colorClass, Icon } = getStatusMeta(log.status);
          return (
            <div
              key={log.id}
              className="flex flex-col justify-between rounded-md border border-white/8 bg-[#0A0B0D]/70 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Icon className={`h-4 w-4 shrink-0 ${colorClass}`} aria-hidden="true" />
                    <span className="truncate text-xs font-semibold text-white">
                      {log.name}
                    </span>
                  </div>
                  <p className={`mt-1 text-[11px] font-medium ${colorClass}`}>
                    {label}
                  </p>
                </div>

                <a
                  href={log.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${log.name} in neuem Tab öffnen`}
                  className="shrink-0 rounded p-1 text-[#9CA3AF] hover:bg-white/5 hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
                {log.message}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
