import { Folder, Search, Settings } from './icons';
import { Logo } from './Logo';
import type { FolderItem } from '../types/search';
import type { ContextMenuState } from './ContextMenu';

export type AppView = 'setup' | 'search' | 'folders' | 'settings';

interface SidebarProps {
  view: AppView;
  folders: FolderItem[];
  indexing: boolean;
  onViewChange: (view: AppView) => void;
  onContextMenu: (menu: ContextMenuState) => void;
}

export function Sidebar({ view, folders, indexing, onViewChange, onContextMenu }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo size={34} />
        <span className="brand-name">askpc</span>
      </div>
      <nav className="main-nav" aria-label="Main">
        <button className={view === 'search' || view === 'setup' ? 'nav-item active' : 'nav-item'} type="button" onClick={() => onViewChange('search')}>
          <Search size={17} /> Search
        </button>
        <button className={view === 'folders' ? 'nav-item active' : 'nav-item'} type="button" onClick={() => onViewChange('folders')}>
          <Folder size={17} /> Folders
        </button>
        <button className={view === 'settings' ? 'nav-item active' : 'nav-item'} type="button" onClick={() => onViewChange('settings')}>
          <Settings size={17} /> Settings
        </button>
      </nav>
      <div className="folder-section">
        <p className="section-label">Folders</p>
        {folders.filter((folder) => folder.enabled).map((folder) => (
          <button
            className="folder-row"
            key={folder.path}
            type="button"
            onClick={() => onViewChange('folders')}
            onContextMenu={(event) => {
              event.preventDefault();
              onContextMenu({ x: event.clientX, y: event.clientY, title: folder.name, path: folder.path });
            }}
          >
            <span className="folder-text">
              <strong>{folder.name}</strong>
              <small>{folder.path}</small>
            </span>
          </button>
        ))}
        {folders.length === 0 && <p className="sidebar-empty">No folders chosen yet.</p>}
      </div>
      {indexing && <p className="sidebar-foot-note">Indexing now…</p>}
    </aside>
  );
}
