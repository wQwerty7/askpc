import { SearchX } from './icons';

export function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <section className="empty-state">
      <SearchX size={24} />
      <h2>No matches</h2>
      <p>Try fewer words, or use an exact phrase from the file.</p>
      <button type="button" onClick={onClear}>
        Clear search
      </button>
    </section>
  );
}
