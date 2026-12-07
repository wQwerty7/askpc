import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from './icons';

export interface DropdownOption {
  id: string;
  label: string;
  hint?: string;
}

interface DropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
}

export function Dropdown({ label, value, options, onChange }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = options.find((option) => option.id === value) ?? options[0];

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
    <div className="dropdown" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        className="dropdown-button"
        type="button"
        onClick={() => setOpen((current) => !current)}
      >
        <span>{active.label}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="menu-panel dropdown-panel" role="listbox" aria-label={label}>
          {options.map((option) => (
            <button
              aria-selected={option.id === value}
              className="menu-item dropdown-item"
              key={option.id}
              role="option"
              type="button"
              onClick={() => {
                onChange(option.id);
                setOpen(false);
              }}
            >
              <span>
                <strong>{option.label}</strong>
                {option.hint && <small>{option.hint}</small>}
              </span>
              {option.id === value && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
