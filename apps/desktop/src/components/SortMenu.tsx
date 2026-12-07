import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from './icons';

export type SortId = 'relevance' | 'name' | 'size';

const options: Array<{ id: SortId; label: string }> = [
  { id: 'relevance', label: 'Best match' },
  { id: 'name', label: 'Name A to Z' },
  { id: 'size', label: 'Largest first' },
];

interface SortMenuProps {
  sort: SortId;
  onSortChange: (sort: SortId) => void;
}

export function SortMenu({ sort, onSortChange }: SortMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = options.find((option) => option.id === sort) ?? options[0];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="sort-menu" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        className="sort-button"
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        Sort: {active.label}
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="menu-panel sort-panel" role="listbox" aria-label="Sort results">
          {options.map((option) => (
            <button
              aria-selected={option.id === sort}
              className="menu-item"
              key={option.id}
              role="option"
              type="button"
              onClick={() => {
                onSortChange(option.id);
                setOpen(false);
              }}
            >
              <span>{option.label}</span>
              {option.id === sort && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
