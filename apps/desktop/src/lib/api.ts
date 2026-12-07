import type { AppSettings, FileKind, FolderItem, SearchResult } from '../types/search';

interface TauriWindow extends Window {
  __TAURI__?: { core?: { invoke: <T>(command: string, args?: Record<string, unknown>) => Promise<T> } };
}

export interface ScanStats {
  folders: number;
  files_seen: number;
  files_indexed: number;
  files_skipped: number;
  errors: number;
}

function invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> | null {
  const bridge = (window as TauriWindow).__TAURI__?.core;
  return bridge ? bridge.invoke<T>(command, args) : null;
}

export const isDesktopApp = () => Boolean((window as TauriWindow).__TAURI__?.core);
export const getSettings = () => invoke<AppSettings>('get_settings');
export const saveSettings = async (settings: AppSettings) => {
  const request = invoke<void>('save_settings', { settings });
  if (request) await request;
};
export const defaultFolders = () => invoke<FolderItem[]>('default_folders');
export const pickFolder = () => invoke<string | null>('plugin:dialog|open', { options: { directory: true, multiple: false, title: 'Choose a folder for askpc' } });
export const indexFolders = (folders: FolderItem[]) =>
  invoke<ScanStats>('index_folders', {
    folders: folders.map((folder) => ({ path: folder.path, enabled: folder.enabled })),
  });

interface RustHit extends Omit<SearchResult, 'matchLine' | 'tags'> {
  match_line: number;
}

export async function searchFiles(query: string, kind: FileKind | 'all'): Promise<SearchResult[] | null> {
  const request = invoke<RustHit[]>('search_files', {
    query,
    kind: kind === 'all' ? null : kind,
    limit: 50,
  });
  if (!request) return null;
  const hits = await request;
  return hits.map((hit) => ({ ...hit, matchLine: hit.match_line, tags: [] }));
}

export async function deleteIndex(): Promise<void> {
  const request = invoke<void>('delete_index');
  if (request) await request;
}
export async function openFile(path: string): Promise<void> {
  const request = invoke<void>('plugin:opener|open_path', { path });
  if (request) await request;
}
export async function openFolder(path: string): Promise<void> {
  const request = invoke<void>('plugin:opener|reveal_item_in_dir', { path });
  if (request) await request;
}
export async function saveAiKey(key: string): Promise<void> {
  const request = invoke<void>('save_ai_key', { key });
  if (request) await request;
}
export const aiKeySaved = () => invoke<boolean>('ai_key_saved');
