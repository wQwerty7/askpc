import { useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Folder, Plus, RefreshCw, Trash2 } from '../components/icons';
import { Toggle } from '../components/Toggle';
import { deleteIndex } from '../lib/api';
import type { FolderItem } from '../types/search';

interface FoldersViewProps {
  folders: FolderItem[];
  indexing: boolean;
  indexedCount: number | null;
  onFoldersChange: (folders: FolderItem[]) => void;
  onAddFolder: () => void;
  onRescan: () => void;
  onToast: (message: string) => void;
}

export function FoldersView({ folders, indexing, indexedCount, onFoldersChange, onAddFolder, onRescan, onToast }: FoldersViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  return (
    <main className="page-column">
      <header className="page-head">
        <div>
          <h1>Folders</h1>
          <p>{indexedCount === null ? 'Not indexed yet.' : `${indexedCount.toLocaleString()} files indexed.`}</p>
        </div>
        <div className="page-head-actions">
          <button className="secondary-action" type="button" disabled={indexing} onClick={onRescan}>
            <RefreshCw size={16} /> {indexing ? 'Indexing…' : 'Rescan'}
          </button>
          <button className="primary-action" type="button" onClick={onAddFolder}>
            <Plus size={16} /> Add folder
          </button>
        </div>
      </header>
      <section className="panel folder-table" aria-label="Indexed folders">
        {folders.map((folder) => (
          <div className="folder-table-row simple" key={folder.path}>
            <span className="folder-cell">
              <span className="file-icon"><Folder size={17} /></span>
              <span><strong>{folder.name}</strong><small>{folder.path}</small></span>
            </span>
            <Toggle
              checked={folder.enabled}
              label={`Search ${folder.name}`}
              onChange={(enabled) => onFoldersChange(folders.map((item) => item.path === folder.path ? { ...item, enabled } : item))}
            />
            <button
              aria-label={`Remove ${folder.name}`}
              className="icon-button"
              type="button"
              onClick={() => {
                onFoldersChange(folders.filter((item) => item.path !== folder.path));
                onToast(`${folder.name} removed`);
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        {folders.length === 0 && <p className="table-empty">No folders chosen yet. Add one to start.</p>}
      </section>
      <section className="danger-panel">
        <div>
          <h2>Delete index</h2>
          <p>Removes the local search index. Your files are not deleted.</p>
        </div>
        <button className="danger-outline" type="button" onClick={() => setConfirmDelete(true)}>Delete index</button>
      </section>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete the search index?"
        body="askpc will need to scan your folders again before search is complete. Your files stay where they are."
        confirmLabel="Delete index"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          await deleteIndex().catch(() => undefined);
          onToast('Index deleted');
        }}
      />
    </main>
  );
}
