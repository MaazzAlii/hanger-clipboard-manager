export type ContentType = 'text' | 'rich_text' | 'link' | 'code' | 'image' | 'file';

export type ViewMode = 'clothesline' | 'pinboard' | 'dashboard';

export type RailOrientation = 'horizontal' | 'vertical';

export type DockPosition = 'top' | 'bottom' | 'left' | 'right';

export type ThemeMode = 'dark' | 'light' | 'system';

export interface ClipboardItem {
  id: string;
  content: string;
  preview: string;
  contentType: ContentType;
  contentHash: string;
  isPinned: boolean;
  isFavorite: boolean;
  collectionId: string;
  sortOrder: number;
  sourceApp?: string;
  metadata?: {
    language?: string;
    fileName?: string;
    fileSize?: number;
    mimeType?: string;
    url?: string;
    dimensions?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Collection {
  id: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
  sortOrder: number;
}

export interface AppSettings {
  historyLimit: number;
  theme: ThemeMode;
  defaultView: ViewMode;
  railOrientation: RailOrientation;
  dockPosition: DockPosition;
  globalShortcut: string;
  autoStart: boolean;
  showNotifications: boolean;
}

export const DEFAULT_COLLECTIONS: Collection[] = [
  { id: 'clipboard', name: 'Clipboard', icon: 'Clipboard', color: '#38bdf8', isDefault: true, sortOrder: 0 },
  { id: 'useful-links', name: 'Useful Links', icon: 'Link', color: '#818cf8', isDefault: true, sortOrder: 1 },
  { id: 'important-notes', name: 'Important Notes', icon: 'StickyNote', color: '#fbbf24', isDefault: true, sortOrder: 2 },
  { id: 'email-templates', name: 'Email Templates', icon: 'Mail', color: '#f472b6', isDefault: true, sortOrder: 3 },
  { id: 'code-snippets', name: 'Code Snippets', icon: 'Code2', color: '#34d399', isDefault: true, sortOrder: 4 },
  { id: 'images', name: 'Images', icon: 'Image', color: '#a78bfa', isDefault: true, sortOrder: 5 },
  { id: 'files', name: 'Files', icon: 'FileText', color: '#fb923c', isDefault: true, sortOrder: 6 },
];

export const DEFAULT_SETTINGS: AppSettings = {
  historyLimit: 20,
  theme: 'dark',
  defaultView: 'clothesline',
  railOrientation: 'horizontal',
  dockPosition: 'top',
  globalShortcut: 'Ctrl+Shift+V',
  autoStart: false,
  showNotifications: true,
};
