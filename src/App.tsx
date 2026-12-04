import { useCallback, useState } from 'react';
import { FilmMatchView } from './components/FilmMatchView.tsx';
import { Header, type AppSection } from './components/Header.tsx';
import { HomeAndSearchView } from './components/HomeAndSearchView.tsx';
import { ManufacturersView } from './components/ManufacturersView.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { RalFinderView } from './components/RalFinderView.tsx';
import type { FilmProduct, SearchResponsePayload } from './shared/types.ts';

export default function App() {
  // Ausschließlich flüchtiger Arbeitsspeicher (React State) – keinerlei persistente Speicherung.
  const [activeSection, setActiveSection] = useState<AppSection>('home');

  // Hauptsuche
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<SearchResponsePayload | null>(null);

  // RAL Finder
  const [ralQuery, setRalQuery] = useState('');
  const [ralLoading, setRalLoading] = useState(false);
  const [ralError, setRalError] = useState<string | null>(null);
  const [ralResult, setRalResult] = useState<SearchResponsePayload | null>(null);

  // Film Match & Vergleich (bis zu 4 Folien)
  const [compareList, setCompareList] = useState<FilmProduct[]>([]);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchResult, setMatchResult] = useState<SearchResponsePayload | null>(null);

  // Detailansicht
  const [detailFilm, setDetailFilm] = useState<FilmProduct | null>(null);

  const runFilmSearch = useCallback(
    async (queryOverride?: string) => {
      const q = (queryOverride ?? searchQuery).trim();
      if (!q) return;
      setSearchLoading(true);
      setSearchError(null);

      try {
        const res = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q }),
        });
        const data = (await res.json()) as SearchResponsePayload;
        if (!res.ok) {
          setSearchError(data.error || 'Die Suche konnte nicht durchgeführt werden.');
          setSearchResult(null);
        } else {
          setSearchResult(data);
          if (data.error) setSearchError(data.error);
        }
      } catch {
        setSearchError(
          'Verbindung zum Recherche-Server fehlgeschlagen. Bitte Netzwerk prüfen und erneut versuchen.'
        );
      } finally {
        setSearchLoading(false);
      }
    },
    [searchQuery]
  );

  const runRalSearch = useCallback(
    async (queryOverride?: string) => {
      const q = (queryOverride ?? ralQuery).trim();
      if (!q) return;
      setRalLoading(true);
      setRalError(null);

      try {
        const res = await fetch('/api/ral-search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q }),
        });
        const data = (await res.json()) as SearchResponsePayload;
        if (!res.ok) {
          setRalError(data.error || 'RAL-Suche fehlgeschlagen.');
          setRalResult(null);
        } else {
          setRalResult(data);
          if (data.error) setRalError(data.error);
        }
      } catch {
        setRalError('Verbindung zum Recherche-Server fehlgeschlagen.');
      } finally {
        setRalLoading(false);
      }
    },
    [ralQuery]
  );

  const runFilmMatch = useCallback(
    async (sourceFilm: {
      brand: string;
      productName: string;
      colorCode: string | null;
      colorName: string | null;
      finish: string | null;
    }) => {
      setMatchLoading(true);
      setMatchError(null);
      setActiveSection('match');

      try {
        const res = await fetch('/api/film-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(sourceFilm),
        });
        const data = (await res.json()) as SearchResponsePayload;
        if (!res.ok) {
          setMatchError(data.error || 'Vergleichsrecherche fehlgeschlagen.');
          setMatchResult(null);
        } else {
          setMatchResult(data);
          if (data.error) setMatchError(data.error);
        }
      } catch {
        setMatchError('Verbindung zum Recherche-Server fehlgeschlagen.');
      } finally {
        setMatchLoading(false);
      }
    },
    []
  );

  const handleToggleCompare = (film: FilmProduct) => {
    setCompareList((prev) => {
      if (prev.some((item) => item.id === film.id)) {
        return prev.filter((item) => item.id !== film.id);
      }
      if (prev.length >= 4) return prev;
      return [...prev, film];
    });
  };

  const handleAddToCompare = (film: FilmProduct) => {
    setCompareList((prev) => {
      if (prev.some((item) => item.id === film.id) || prev.length >= 4) return prev;
      return [...prev, film];
    });
  };

  const handleSearchFromManufacturers = (q: string) => {
    setSearchQuery(q);
    setActiveSection('search');
    void runFilmSearch(q);
  };

  const handleFindAlternativesFromModal = (film: FilmProduct) => {
    handleAddToCompare(film);
    setDetailFilm(null);
    void runFilmMatch(film);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0B0D] text-[#F3F4F6]">
      <Header
        activeSection={activeSection}
        onNavigate={setActiveSection}
        compareCount={compareList.length}
      />

      <main className="flex-1">
        {(activeSection === 'home' || activeSection === 'search') && (
          <HomeAndSearchView
            mode={activeSection}
            query={searchQuery}
            onQueryChange={setSearchQuery}
            onSubmitSearch={runFilmSearch}
            loading={searchLoading}
            error={searchError}
            searchResult={searchResult}
            compareList={compareList}
            onSelectDetail={setDetailFilm}
            onToggleCompare={handleToggleCompare}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'ral' && (
          <RalFinderView
            query={ralQuery}
            onQueryChange={setRalQuery}
            onSubmitRal={runRalSearch}
            loading={ralLoading}
            error={ralError}
            ralResult={ralResult}
            compareList={compareList}
            onSelectDetail={setDetailFilm}
            onToggleCompare={handleToggleCompare}
          />
        )}

        {activeSection === 'match' && (
          <FilmMatchView
            compareList={compareList}
            onRemoveFromCompare={(id) =>
              setCompareList((prev) => prev.filter((f) => f.id !== id))
            }
            onAddToCompare={handleAddToCompare}
            onClearCompare={() => setCompareList([])}
            onSelectDetail={setDetailFilm}
            matchLoading={matchLoading}
            matchError={matchError}
            matchResult={matchResult}
            onRunFilmMatch={runFilmMatch}
          />
        )}

        {activeSection === 'manufacturers' && (
          <ManufacturersView onSearchQuery={handleSearchFromManufacturers} />
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#0A0B0D] py-6">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 text-xs text-[#9CA3AF] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-medium text-[#D1D5DB]">
            FAVELA INDUSTRIES · FILM FINDER
          </p>
          <p>
            Reines Online-Recherchewerkzeug · Keine Produktdatenbank · Keine dauerhafte Datenspeicherung
          </p>
        </div>
      </footer>

      <ProductDetailModal
        film={detailFilm}
        onClose={() => setDetailFilm(null)}
        isSelectedForCompare={
          detailFilm ? compareList.some((c) => c.id === detailFilm.id) : false
        }
        compareDisabled={compareList.length >= 4}
        onToggleCompare={handleToggleCompare}
        onFindAlternatives={handleFindAlternativesFromModal}
      />
    </div>
  );
}
