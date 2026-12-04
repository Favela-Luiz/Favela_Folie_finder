import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type AppSection = 'home' | 'search' | 'ral' | 'match' | 'manufacturers';

interface HeaderProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  compareCount: number;
  /** Optional: Pfad oder URL zu einer eigenen Unternehmens-Logodatei */
  customLogoUrl?: string;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string }> = [
  { id: 'home', label: 'Startseite' },
  { id: 'search', label: 'Folien suchen' },
  { id: 'ral', label: 'RAL Finder' },
  { id: 'match', label: 'Film Match' },
  { id: 'manufacturers', label: 'Hersteller' },
];

export function Header({
  activeSection,
  onNavigate,
  compareCount,
  customLogoUrl,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (section: AppSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0A0B0D]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8">
        {/* Zone 1: Brand Lockup (FAVELA INDUSTRIES / FILM FINDER) */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex shrink-0 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
        >
          {customLogoUrl ? (
            <img
              src={customLogoUrl}
              alt="FAVELA INDUSTRIES Logo"
              className="h-8 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              className="h-7 w-7 shrink-0"
              fill="none"
            >
              <rect
                x="1"
                y="1"
                width="30"
                height="30"
                rx="4"
                fill="#13151A"
                stroke="rgba(255,255,255,0.16)"
              />
              <path d="M7 9H25L22.5 13.5H12.5V15.5H20.5L18.5 19.5H12.5V24H7V9Z" fill="#F3F4F6" />
              <path d="M21 19.5H25L23.5 24H19.5L21 19.5Z" fill="#E11D48" />
              <path d="M23.5 9H26L24.5 13.5H22L23.5 9Z" fill="#2563EB" />
            </svg>
          )}
          <div className="flex flex-col leading-none">
            <span className="font-display text-sm font-extrabold tracking-[0.14em] text-white whitespace-nowrap sm:text-base">
              FAVELA INDUSTRIES
            </span>
            <span className="mt-1 font-mono text-[10px] font-medium tracking-[0.22em] text-[#9CA3AF] whitespace-nowrap">
              FILM FINDER
            </span>
          </div>
        </button>

        {/* Zone 2: Single-line Navigation Links */}
        <nav
          aria-label="Hauptnavigation"
          className="hidden items-center gap-6 md:flex lg:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3B82F6] ${
                  isActive ? 'text-white' : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#E11D48]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => handleNav('match')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#2563EB]/50 bg-[#2563EB]/15 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#2563EB]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3B82F6]"
          >
            <span>Vergleich</span>
            <span className="font-mono tabular-nums text-[#93C5FD]">
              {compareCount}/4
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Menü schließen' : 'Menü öffnen'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/10 bg-[#13151A] text-[#D1D5DB] hover:text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-white/10 bg-[#0A0B0D] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#E11D48]/15 text-white'
                      : 'text-[#D1D5DB] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="font-mono text-xs text-[#FDA4AF]">Aktiv</span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
