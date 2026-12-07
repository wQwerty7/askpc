import type { FilterId } from '../types/search';

const filters: Array<{ id: FilterId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pdf', label: 'PDF' },
  { id: 'doc', label: 'Docs' },
  { id: 'sheet', label: 'Sheets' },
  { id: 'image', label: 'Images' },
  { id: 'code', label: 'Code' },
  { id: 'note', label: 'Notes' },
];

interface FilterTabsProps {
  filter: FilterId;
  onFilterChange: (filter: FilterId) => void;
}

export function FilterTabs({ filter, onFilterChange }: FilterTabsProps) {
  return (
    <div className="filter-tabs" role="tablist" aria-label="File type">
      {filters.map((item) => (
        <button
          aria-selected={filter === item.id}
          className={filter === item.id ? 'filter-tab active' : 'filter-tab'}
          key={item.id}
          role="tab"
          type="button"
          onClick={() => onFilterChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
