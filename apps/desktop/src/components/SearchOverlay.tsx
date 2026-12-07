import { Search, X } from './icons';
import type { SearchResult } from '../types/search';
import { FileIcon } from './FileIcon';

interface SearchOverlayProps {
  open: boolean;
  query: string;
  results: SearchResult[];
  onClose: () => void;
  onQueryChange: (query: string) => void;
  onPick: (id: string) => void;
}

export function SearchOverlay({ open, query, results, onClose, onQueryChange, onPick }: SearchOverlayProps) {
  if (!open) return null;

  return (
    <div className="overlay-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="search-overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Quick search"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <label className="overlay-search">
          <Search size={19} />
          <input
            autoFocus
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search inside your files"
            aria-label="Quick search your files"
          />
          <button type="button" aria-label="Close quick search" onClick={onClose}>
            <X size={16} />
          </button>
        </label>

        <div className="overlay-results">
          {results.slice(0, 6).map((result) => (
            <button key={result.id} type="button" onClick={() => onPick(result.id)}>
              <FileIcon kind={result.kind} />
              <span>
                <strong>{result.title}</strong>
                <small>
                  {result.location} · {result.snippet}
                </small>
              </span>
            </button>
          ))}
          {results.length === 0 && <p className="overlay-empty">No matches. Try fewer words.</p>}
        </div>

        <footer className="overlay-foot">
          <span>Offline search</span>
          <span>Arrow keys move · Enter opens · Esc closes</span>
        </footer>
      </section>
    </div>
  );
}
