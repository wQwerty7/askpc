import { useEffect } from 'react';
import { Copy, ExternalLink, FolderOpen, Search } from './icons';

export interface ContextMenuState {
  x: number;
  y: number;
  title: string;
  path: string;
}

interface ContextMenuProps {
  menu: ContextMenuState | null;
  onClose: () => void;
  onSearchSimilar: (title: string) => void;
}

export function ContextMenu({ menu, onClose, onSearchSimilar }: ContextMenuProps) {
  useEffect(() => {
    if (!menu) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onClose, true);
      window.removeEventListener('resize', onClose);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const left = Math.min(menu.x, window.innerWidth - 248);
  const top = Math.min(menu.y, window.innerHeight - 238);

  const menuPath = menu.path;

  async function copyPath() {
    try {
      await navigator.clipboard.writeText(menuPath);
    } catch {
      // Clipboard can be blocked in a plain browser preview. The desktop app will handle it in Step 3.
    }
    onClose();
  }

  return (
    <div className="context-backdrop" role="presentation" onMouseDown={onClose} onContextMenu={(event) => event.preventDefault()}>
      <section
        aria-label={`Actions for ${menu.title}`}
        className="menu-panel context-menu"
        role="menu"
        style={{ left, top }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <p className="context-title">{menu.title}</p>
        <button className="menu-item" role="menuitem" type="button" onClick={onClose}>
          <ExternalLink size={15} /> Open file
        </button>
        <button className="menu-item" role="menuitem" type="button" onClick={onClose}>
          <FolderOpen size={15} /> Open folder
        </button>
        <button className="menu-item" role="menuitem" type="button" onClick={copyPath}>
          <Copy size={15} /> Copy path
        </button>
        <div className="menu-separator" />
        <button
          className="menu-item"
          role="menuitem"
          type="button"
          onClick={() => {
            onSearchSimilar(menu.title);
            onClose();
          }}
        >
          <Search size={15} /> Search similar
        </button>
      </section>
    </div>
  );
}
