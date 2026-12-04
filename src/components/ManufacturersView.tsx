import { ExternalLink, Search } from 'lucide-react';
import { FIXED_SHOPS, MANUFACTURERS } from '../shared/manufacturers.ts';

interface ManufacturersViewProps {
  onSearchQuery: (query: string) => void;
}

export function ManufacturersView({ onSearchQuery }: ManufacturersViewProps) {
  return (
    <div className="mx-auto max-w-[1280px] space-y-12 px-4 py-8 sm:px-6 lg:py-10">
      <div className="border-b border-white/10 pb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Hersteller &amp; Recherchequellen
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9CA3AF]">
          Alle {MANUFACTURERS.length} berücksichtigten Folienhersteller und Produktmarken werden bei
          jeder Anfrage gleichzeitig durchsucht. ORACAL wird technisch als Produktmarke der ORAFOL
          Europe GmbH geführt.
        </p>
      </div>

      {/* Manufacturers Grid */}
      <section aria-label="Berücksichtigte Folienhersteller">
        <h2 className="font-display text-lg font-semibold text-white">
          Folienhersteller &amp; Marken ({MANUFACTURERS.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MANUFACTURERS.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#13151A] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      {m.displayName}
                    </h3>
                    {m.noteDe && (
                      <p className="mt-0.5 text-xs text-[#93C5FD]">{m.noteDe}</p>
                    )}
                  </div>
                  <a
                    href={m.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${m.name} Herstellerwebseite öffnen`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 text-[#9CA3AF] hover:border-white/25 hover:text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#9CA3AF]">
                  {m.specialty}
                </p>

                <div className="mt-4 border-t border-white/8 pt-3">
                  <p className="text-[11px] font-medium text-[#9CA3AF]">
                    Bekannte Serien
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.seriesExamples.map((series) => (
                      <button
                        key={series}
                        type="button"
                        onClick={() => onSearchQuery(`${m.name} ${series}`)}
                        className="inline-flex items-center gap-1 rounded border border-white/10 bg-[#0A0B0D] px-2 py-1 font-mono text-[11px] text-[#D1D5DB] transition-colors hover:border-[#E11D48]/60 hover:text-white"
                      >
                        <Search className="h-2.5 w-2.5 text-[#E11D48]" />
                        <span>{series}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-3">
                <button
                  type="button"
                  onClick={() => onSearchQuery(m.name)}
                  className="text-xs font-semibold text-[#FDA4AF] hover:text-white"
                >
                  Folien von {m.name} suchen
                </button>
                <a
                  href={m.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#9CA3AF] hover:text-white"
                >
                  Herstellerseite
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Fixed Shop Sources + Direct Official Manufacturer Catalogs */}
      <section aria-label="Feste externe Shop- und Katalog-Recherchequellen">
        <h2 className="font-display text-lg font-semibold text-white">
          Feste externe Shop- &amp; Katalogquellen ({FIXED_SHOPS.length + 1})
        </h2>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Bei jeder Live-Abfrage prüft das System diese vier Fachhändler sowie den offiziellen
          KPMF-Produktkatalog unter Einhaltung der jeweiligen robots.txt und Nutzungsbedingungen
          ergänzend zur öffentlichen Web-Suchschnittstelle.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {FIXED_SHOPS.map((shop, idx) => (
            <a
              key={shop.id}
              href={shop.baseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-lg border border-white/10 bg-[#13151A] p-4 transition-colors hover:border-[#2563EB]/60"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#60A5FA]">
                    Shop 0{idx + 1}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#9CA3AF] group-hover:text-white" />
                </div>
                <p className="mt-2 font-display text-base font-bold text-white">
                  {shop.name}
                </p>
              </div>
              <p className="mt-3 truncate font-mono text-[11px] text-[#9CA3AF]">
                {shop.baseUrl}
              </p>
            </a>
          ))}

          <a
            href="https://www.kpmf.com/products/"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between rounded-lg border border-[#E11D48]/35 bg-[#13151A] p-4 transition-colors hover:border-[#E11D48]/80"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#FDA4AF]">
                  Hersteller-Katalog
                </span>
                <ExternalLink className="h-3.5 w-3.5 text-[#9CA3AF] group-hover:text-white" />
              </div>
              <p className="mt-2 font-display text-base font-bold text-white">
                KPMF Products
              </p>
            </div>
            <p className="mt-3 truncate font-mono text-[11px] text-[#9CA3AF]">
              https://www.kpmf.com/products/
            </p>
          </a>
        </div>
      </section>
    </div>
  );
}
