import { Search, X } from './icons';

interface SearchBarProps {
  query: string;
  resultCount: number;
  indexedCount: number | null;
  onQueryChange: (query: string) => void;
  onOpenOverlay: () => void;
}

export function SearchBar({ query, resultCount, indexedCount, onQueryChange, onOpenOverlay }: SearchBarProps) {
  return (
    <header className="search-header">
      <div className="title-row">
        <h1>Search</h1>
        <p>
          {resultCount} results{indexedCount !== null && <> <span aria-hidden="true">·</span> {indexedCount.toLocaleString()} files indexed</>}
        </p>
      </div>

      <label className="search-box">
        <Search size={19} />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search inside PDFs, documents, notes, code, and screenshots"
          aria-label="Search your computer"
        />
        {query ? (
          <button type="button" aria-label="Clear search" onClick={() => onQueryChange('')}>
            <X size={16} />
          </button>
        ) : (
          <kbd>Ctrl K</kbd>
        )}
      </label>

      <div className="search-meta">
        <span>Exact page and line shown for every match.</span>
        <button type="button" onClick={onOpenOverlay}>
          Quick search <kbd>Ctrl K</kbd>
        </button>
      </div>
    </header>
  );
}
