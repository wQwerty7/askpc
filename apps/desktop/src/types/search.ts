export type FileKind = 'pdf' | 'doc' | 'image' | 'code' | 'note' | 'sheet' | 'other';
export type FilterId = 'all' | FileKind;

export interface SearchResult {
  id: string;
  title: string;
  path: string;
  kind: FileKind;
  location: string;
  snippet: string;
  preview: string[];
  matchLine: number;
  size: string;
  changed: string;
  tags: string[];
}

export interface FolderItem {
  name: string;
  path: string;
  enabled: boolean;
}

export interface AppSettings {
  folders: FolderItem[];
  hotkey: string;
  start_with_windows: boolean;
  pause_on_battery: boolean;
  pause_while_gaming: boolean;
  reduced_motion: boolean;
  scan_speed: string;
  index_limit: string;
  ai_enabled: boolean;
  ai_provider: string;
}

export const defaultSettings: AppSettings = {
  folders: [],
  hotkey: 'Ctrl + K',
  start_with_windows: true,
  pause_on_battery: true,
  pause_while_gaming: true,
  reduced_motion: false,
  scan_speed: 'slow',
  index_limit: '2gb',
  ai_enabled: false,
  ai_provider: '',
};
