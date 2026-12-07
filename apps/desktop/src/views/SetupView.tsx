import { Folder, Plus, ShieldCheck } from '../components/icons';
import { Logo } from '../components/Logo';
import { Toggle } from '../components/Toggle';
import type { FolderItem } from '../types/search';

interface SetupViewProps {
  folders: FolderItem[];
  indexing: boolean;
  onFoldersChange: (folders: FolderItem[]) => void;
  onAddFolder: () => void;
  onStart: () => void;
}

export function SetupView({ folders, indexing, onFoldersChange, onAddFolder, onStart }: SetupViewProps) {
  const selected = folders.filter((folder) => folder.enabled).length;
  return (
    <main className="page-column setup-page">
      <div className="setup-head">
        <Logo size={44} />
        <div>
          <h1>Choose what askpc can search</h1>
          <p>Only selected folders are read. You can change this at any time.</p>
        </div>
      </div>
      <ol className="setup-steps">
        <li><strong>1</strong><span>Choose folders</span></li>
        <li><strong>2</strong><span>Index once</span></li>
        <li><strong>3</strong><span>Search words inside files</span></li>
      </ol>
      <div className="setup-head-spacer" />
      <section className="panel" aria-label="Folders to index">
        {folders.map((folder) => (
          <div className="setup-row" key={folder.path}>
            <span className="file-icon"><Folder size={18} /></span>
            <span className="setup-row-text"><strong>{folder.name}</strong><small>{folder.path}</small></span>
            <Toggle
              checked={folder.enabled}
              label={`Search ${folder.name}`}
              onChange={(enabled) => onFoldersChange(folders.map((item) => item.path === folder.path ? { ...item, enabled } : item))}
            />
          </div>
        ))}
        <button className="add-folder-button" type="button" onClick={onAddFolder}>
          <Plus size={16} /> Add another folder
        </button>
      </section>
      <section className="privacy-panel">
        <ShieldCheck size={20} />
        <div>
          <h2>Private by design</h2>
          <ul>
            <li>Search works offline. No account is needed.</li>
            <li>Secret files such as .env and private keys are skipped.</li>
            <li>You can delete the index at any time.</li>
          </ul>
        </div>
      </section>
      <div className="setup-actions">
        <button className="primary-action large" type="button" disabled={selected === 0 || indexing} onClick={onStart}>
          {indexing ? 'Indexing…' : `Index ${selected} ${selected === 1 ? 'folder' : 'folders'} and search`}
        </button>
      </div>
    </main>
  );
}
