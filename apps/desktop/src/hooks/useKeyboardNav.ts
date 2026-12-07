import { useEffect } from 'react';

interface KeyboardOptions {
  count: number;
  selected: number;
  overlayOpen: boolean;
  onSelect: (index: number) => void;
  onOpenOverlay: () => void;
  onCloseOverlay: () => void;
}

export function useKeyboardNav(options: KeyboardOptions) {
  const { count, selected, overlayOpen, onSelect, onOpenOverlay, onCloseOverlay } = options;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenOverlay();
        return;
      }
      if (event.key === 'Escape' && overlayOpen) {
        onCloseOverlay();
        return;
      }
      if (event.key === 'ArrowDown' && count > 0) {
        event.preventDefault();
        onSelect(Math.min(selected + 1, count - 1));
      }
      if (event.key === 'ArrowUp' && count > 0) {
        event.preventDefault();
        onSelect(Math.max(selected - 1, 0));
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [count, selected, overlayOpen, onSelect, onOpenOverlay, onCloseOverlay]);
}
