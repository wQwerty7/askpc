import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ContextMenu, type ContextMenuState } from './components/ContextMenu';
import { EmptyState } from './components/EmptyState';
import { FilterTabs } from './components/FilterTabs';
import { PreviewPane } from './components/PreviewPane';
import { ResultRow } from './components/ResultRow';
import { SearchBar } from './components/SearchBar';
import { SearchOverlay } from './components/SearchOverlay';
import { Sidebar, type AppView } from './components/Sidebar';
import { SortMenu, type SortId } from './components/SortMenu';
import { Toast } from './components/Toast';
import { useKeyboardNav } from './hooks/useKeyboardNav';
import {
  defaultFolders,
  getSettings,
  indexFolders,
  isDesktopApp,
  pickFolder,
  saveSettings,
  searchFiles,
} from './lib/api';
import { defaultSettings, type AppSettings, type FilterId, type FolderItem, type SearchResult } from './types/search';
import { FoldersView } from './views/FoldersView';
import { SettingsView } from './views/SettingsView';
import { SetupView } from './views/SetupView';

function sizeInKb(size: string) {
  const value = Number.parseFloat(size);
  return size.includes('MB') ? value * 1024 : value;
}

function folderName(path: string) {
  return path.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || path;
}

export default function App() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterId>('all');
  const [sort, setSort] = useState<SortId>('relevance');
  const [selected, setSelected] = useState(0);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [view, setView] = useState<AppView>('search');
  const [toast, setToast] = useState('');
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [loaded, setLoaded] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [indexing, setIndexing] = useState(false);
  const [indexedCount, setIndexedCount] = useState<number | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(() => Number(localStorage.getItem('askpc-sidebar')) || 240);
  const [previewWidth, setPreviewWidth] = useState(() => Number(localStorage.getItem('askpc-preview')) || 360);
  const dragRef = useRef<'sidebar' | 'preview' | null>(null);

  useEffect(() => {
    (async () => {
      if (!isDesktopApp()) {
        setLoaded(true);
        return;
      }
      try {
        const saved = await getSettings();
        if (saved && saved.folders.length > 0) {
          setSettings({ ...defaultSettings, ...saved });
          setView('search');
        } else {
          const folders = (await defaultFolders()) ?? [];
          setSettings({ ...defaultSettings, ...(saved ?? {}), folders });
          setView('setup');
        }
      } catch {
        setToast('Settings could not be loaded');
      }
      setLoaded(true);
    })();
  }, []);

  const updateSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next).catch(() => setToast('Settings could not be saved'));
  }, []);

  const updateFolders = useCallback(
    (folders: FolderItem[]) => updateSettings({ ...settings, folders }),
    [settings, updateSettings],
  );

  const runIndex = useCallback(async () => {
    if (!isDesktopApp()) {
      setToast('Open the desktop app to index real folders');
      return;
    }
    setIndexing(true);
    try {
      const stats = await indexFolders(settings.folders);
      if (stats) {
        setIndexedCount(stats.files_indexed);
        setToast(`Indexed ${stats.files_indexed.toLocaleString()} files`);
      }
    } catch {
      setToast('Indexing failed. Check the folders and try again.');
    } finally {
      setIndexing(false);
    }
  }, [settings.folders]);

  const addFolder = useCallback(async () => {
    try {
      const path = await pickFolder();
      if (!path) return;
      if (settings.folders.some((folder) => folder.path === path)) {
        setToast('That folder is already added');
        return;
      }
      updateFolders([...settings.folders, { name: folderName(path), path, enabled: true }]);
      setToast('Folder added. Press Rescan to index it.');
    } catch {
      setToast('Folder picker could not open');
    }
  }, [settings.folders, updateFolders]);

  useEffect(() => {
    if (!loaded || !isDesktopApp() || view !== 'search') return;
    const timer = window.setTimeout(() => {
      searchFiles(query, filter)
        .then((hits) => setResults(hits ?? []))
        .catch(() => setToast('Search could not read the index. Rescan your folders.'));
    }, 160);
    return () => window.clearTimeout(timer);
  }, [loaded, query, filter, view, indexing]);

  useEffect(() => setSelected(0), [query, filter, sort]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    function onMove(event: MouseEvent) {
      if (dragRef.current === 'sidebar') {
        const width = Math.min(360, Math.max(180, event.clientX));
        setSidebarWidth(width);
        localStorage.setItem('askpc-sidebar', String(width));
      }
      if (dragRef.current === 'preview') {
        const width = Math.min(560, Math.max(280, window.innerWidth - event.clientX));
        setPreviewWidth(width);
        localStorage.setItem('askpc-preview', String(width));
      }
    }
    function onUp() {
      dragRef.current = null;
      document.body.classList.remove('resizing');
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const visibleResults = useMemo(() => {
    const list = [...results];
    if (sort === 'name') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'size') list.sort((a, b) => sizeInKb(b.size) - sizeInKb(a.size));
    return list;
  }, [results, sort]);
  const selectedResult = visibleResults[selected] ?? visibleResults[0];

  const openOverlay = useCallback(() => setOverlayOpen(true), []);
  const closeOverlay = useCallback(() => setOverlayOpen(false), []);
  useKeyboardNav({
    count: visibleResults.length,
    selected,
    overlayOpen,
    onSelect: setSelected,
    onOpenOverlay: openOverlay,
    onCloseOverlay: closeOverlay,
  });

  const gridStyle =
    view === 'search'
      ? { gridTemplateColumns: `${sidebarWidth}px 6px minmax(0, 1fr) 6px ${previewWidth}px` }
      : { gridTemplateColumns: `${sidebarWidth}px 6px minmax(0, 1fr)` };

  return (
    <div
      className={settings.reduced_motion ? 'app-shell reduced-motion' : 'app-shell'}
      style={gridStyle}
      onContextMenu={(event) => event.preventDefault()}
    >
      <Sidebar view={view} folders={settings.folders} indexing={indexing} onViewChange={setView} onContextMenu={setContextMenu} />
      <div
        aria-label="Resize sidebar"
        className="resize-handle"
        role="separator"
        onMouseDown={() => {
          dragRef.current = 'sidebar';
          document.body.classList.add('resizing');
        }}
      />

      {view === 'setup' && (
        <SetupView
          folders={settings.folders}
          indexing={indexing}
          onFoldersChange={updateFolders}
          onAddFolder={addFolder}
          onStart={async () => {
            await runIndex();
            setView('search');
          }}
        />
      )}
      {view === 'folders' && (
        <FoldersView
          folders={settings.folders}
          indexing={indexing}
          indexedCount={indexedCount}
          onFoldersChange={updateFolders}
          onAddFolder={addFolder}
          onRescan={runIndex}
          onToast={setToast}
        />
      )}
      {view === 'settings' && <SettingsView settings={settings} onChange={updateSettings} onToast={setToast} />}

      {view === 'search' && (
        <>
          <main className="results-column">
            <SearchBar query={query} resultCount={visibleResults.length} indexedCount={indexedCount} onQueryChange={setQuery} onOpenOverlay={openOverlay} />
            <div className="toolbar-row">
              <FilterTabs filter={filter} onFilterChange={setFilter} />
              <SortMenu sort={sort} onSortChange={setSort} />
            </div>
            {visibleResults.length > 0 ? (
              <div className="result-list" aria-label="Search results">
                {visibleResults.map((result, index) => (
                  <ResultRow key={result.id} result={result} query={query} selected={index === selected} onSelect={() => setSelected(index)} onContextMenu={setContextMenu} />
                ))}
              </div>
            ) : (
              <EmptyState
                onClear={() => {
                  setQuery('');
                  setFilter('all');
                }}
              />
            )}
          </main>
          <div
            aria-label="Resize preview"
            className="resize-handle"
            role="separator"
            onMouseDown={() => {
              dragRef.current = 'preview';
              document.body.classList.add('resizing');
            }}
          />
          <PreviewPane result={selectedResult} query={query} />
        </>
      )}

      <SearchOverlay
        open={overlayOpen}
        query={query}
        results={visibleResults}
        onClose={closeOverlay}
        onQueryChange={setQuery}
        onPick={(id) => {
          const index = visibleResults.findIndex((result) => result.id === id);
          if (index >= 0) setSelected(index);
          setOverlayOpen(false);
          setView('search');
        }}
      />
      <Toast message={toast} />
      <ContextMenu menu={contextMenu} onClose={() => setContextMenu(null)} onSearchSimilar={(title) => setQuery(title.replace(/\.[^.]+$/, ''))} />
    </div>
  );
}
