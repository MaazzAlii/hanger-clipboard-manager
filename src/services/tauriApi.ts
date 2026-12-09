import {
  AppSettings,
  ClipboardItem,
  Collection,
  ContentType,
  DEFAULT_COLLECTIONS,
  DEFAULT_SETTINGS,
  DockPosition,
} from '../types/clipboard';

const STORAGE_KEYS = {
  ITEMS: 'hanger_clipboard_items_v1',
  COLLECTIONS: 'hanger_clipboard_collections_v1',
  SETTINGS: 'hanger_clipboard_settings_v1',
};

export function isTauriEnvironment(): boolean {
  return typeof window !== 'undefined' && Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__);
}

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(cmd, args);
}

function simpleHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return `hash_${Math.abs(hash).toString(16)}`;
}

function detectContentType(content: string): ContentType {
  const trimmed = content.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return 'link';
  if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,/i.test(trimmed)) return 'image';
  if (/^(import |export |const |let |var |function |class |def |fn |pub fn |#include |SELECT |CREATE )/m.test(trimmed) || (trimmed.includes('{') && trimmed.includes('}'))) {
    return 'code';
  }
  if (/^([a-zA-Z]:\\|\/[\w.-]+\/|file:\/\/)/.test(trimmed)) return 'file';
  return 'text';
}

function buildSeedItems(): ClipboardItem[] {
  const now = Date.now();
  const iso = (offsetMs: number) => new Date(now - offsetMs).toISOString();

  return [
    {
      id: 'item-1',
      content: 'https://tauri.app/v2/guides/building/',
      preview: 'https://tauri.app/v2/guides/building/',
      contentType: 'link',
      contentHash: simpleHash('https://tauri.app/v2/guides/building/'),
      isPinned: true,
      isFavorite: true,
      collectionId: 'useful-links',
      sortOrder: 0,
      sourceApp: 'Chrome',
      metadata: { url: 'https://tauri.app/v2/guides/building/' },
      createdAt: iso(1000 * 60 * 5),
      updatedAt: iso(1000 * 60 * 5),
    },
    {
      id: 'item-2',
      content: `export function useDebounce<T>(value: T, delay = 250): T {\n  const [debounced, setDebounced] = useState(value);\n  useEffect(() => {\n    const timer = setTimeout(() => setDebounced(value), delay);\n    return () => clearTimeout(timer);\n  }, [value, delay]);\n  return debounced;\n}`,
      preview: 'export function useDebounce<T>(value: T, delay = 250): T { ... }',
      contentType: 'code',
      contentHash: simpleHash('useDebounce'),
      isPinned: true,
      isFavorite: false,
      collectionId: 'code-snippets',
      sortOrder: 1,
      sourceApp: 'VS Code',
      metadata: { language: 'typescript' },
      createdAt: iso(1000 * 60 * 18),
      updatedAt: iso(1000 * 60 * 18),
    },
    {
      id: 'item-3',
      content: 'Hi team,\n\nSharing the updated release checklist for v1.2. Please review the QA sign-off items before 4 PM.\n\nBest,\nAlex',
      preview: 'Hi team, Sharing the updated release checklist for v1.2...',
      contentType: 'text',
      contentHash: simpleHash('release-checklist-email'),
      isPinned: false,
      isFavorite: true,
      collectionId: 'email-templates',
      sortOrder: 2,
      sourceApp: 'Mail',
      createdAt: iso(1000 * 60 * 42),
      updatedAt: iso(1000 * 60 * 42),
    },
    {
      id: 'item-4',
      content: 'Remember to rotate staging API keys after Friday deployment and verify SQLite WAL mode.',
      preview: 'Remember to rotate staging API keys after Friday deployment...',
      contentType: 'text',
      contentHash: simpleHash('rotate-staging-keys'),
      isPinned: false,
      isFavorite: false,
      collectionId: 'important-notes',
      sortOrder: 3,
      sourceApp: 'Notes',
      createdAt: iso(1000 * 60 * 90),
      updatedAt: iso(1000 * 60 * 90),
    },
    {
      id: 'item-5',
      content: 'C:\\Users\\Developer\\Projects\\HangerClipboard\\design-spec.pdf',
      preview: 'design-spec.pdf',
      contentType: 'file',
      contentHash: simpleHash('design-spec.pdf'),
      isPinned: false,
      isFavorite: false,
      collectionId: 'files',
      sortOrder: 4,
      sourceApp: 'Explorer',
      metadata: { fileName: 'design-spec.pdf', fileSize: 2457600 },
      createdAt: iso(1000 * 60 * 140),
      updatedAt: iso(1000 * 60 * 140),
    },
    {
      id: 'item-6',
      content: 'npx tauri dev --features custom-protocol',
      preview: 'npx tauri dev --features custom-protocol',
      contentType: 'code',
      contentHash: simpleHash('npx tauri dev'),
      isPinned: false,
      isFavorite: false,
      collectionId: 'clipboard',
      sortOrder: 5,
      sourceApp: 'Terminal',
      metadata: { language: 'bash' },
      createdAt: iso(1000 * 60 * 200),
      updatedAt: iso(1000 * 60 * 200),
    },
  ];
}

function readLocal<T>(key: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in fallback mode
  }
}

function ensureLocalItems(): ClipboardItem[] {
  const existing = readLocal<ClipboardItem[] | null>(STORAGE_KEYS.ITEMS, null);
  if (existing && Array.isArray(existing)) return existing;
  const seeded = buildSeedItems();
  writeLocal(STORAGE_KEYS.ITEMS, seeded);
  return seeded;
}

function ensureLocalCollections(): Collection[] {
  const existing = readLocal<Collection[] | null>(STORAGE_KEYS.COLLECTIONS, null);
  if (existing && Array.isArray(existing) && existing.length > 0) return existing;
  writeLocal(STORAGE_KEYS.COLLECTIONS, DEFAULT_COLLECTIONS);
  return DEFAULT_COLLECTIONS;
}

export const tauriApi = {
  async getItems(): Promise<ClipboardItem[]> {
    if (isTauriEnvironment()) {
      return tauriInvoke<ClipboardItem[]>('get_clipboard_items');
    }
    return ensureLocalItems().sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async addItem(content: string, collectionId = 'clipboard', contentType?: ContentType): Promise<ClipboardItem> {
    if (isTauriEnvironment()) {
      return tauriInvoke<ClipboardItem>('add_clipboard_item', {
        content,
        collectionId,
        contentType,
      });
    }
    const items = ensureLocalItems();
    const hash = simpleHash(content);
    const existing = items.find((i) => i.contentHash === hash);
    const now = new Date().toISOString();
    if (existing) {
      const updated: ClipboardItem = { ...existing, updatedAt: now };
      const next = items.map((i) => (i.id === existing.id ? updated : i));
      writeLocal(STORAGE_KEYS.ITEMS, next);
      return updated;
    }

    const resolvedType = contentType ?? detectContentType(content);
    const newItem: ClipboardItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      content,
      preview: content.replace(/\s+/g, ' ').slice(0, 140),
      contentType: resolvedType,
      contentHash: hash,
      isPinned: false,
      isFavorite: false,
      collectionId,
      sortOrder: 0,
      sourceApp: 'Browser',
      createdAt: now,
      updatedAt: now,
    };

    const reindexed = [newItem, ...items].map((item, index) => ({
      ...item,
      sortOrder: index,
    }));
    writeLocal(STORAGE_KEYS.ITEMS, reindexed);
    return newItem;
  },

  async copyToClipboard(content: string): Promise<void> {
    if (isTauriEnvironment()) {
      await tauriInvoke('copy_to_clipboard', { content });
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(content);
    }
  },

  async togglePin(id: string): Promise<ClipboardItem | null> {
    if (isTauriEnvironment()) {
      return tauriInvoke<ClipboardItem>('toggle_pin_item', { id });
    }
    const items = ensureLocalItems();
    let updatedItem: ClipboardItem | null = null;
    const next = items.map((item) => {
      if (item.id !== id) return item;
      updatedItem = { ...item, isPinned: !item.isPinned, updatedAt: new Date().toISOString() };
      return updatedItem;
    });
    writeLocal(STORAGE_KEYS.ITEMS, next);
    return updatedItem;
  },

  async toggleFavorite(id: string): Promise<ClipboardItem | null> {
    if (isTauriEnvironment()) {
      return tauriInvoke<ClipboardItem>('toggle_favorite_item', { id });
    }
    const items = ensureLocalItems();
    let updatedItem: ClipboardItem | null = null;
    const next = items.map((item) => {
      if (item.id !== id) return item;
      updatedItem = { ...item, isFavorite: !item.isFavorite, updatedAt: new Date().toISOString() };
      return updatedItem;
    });
    writeLocal(STORAGE_KEYS.ITEMS, next);
    return updatedItem;
  },

  async moveToCollection(id: string, collectionId: string): Promise<ClipboardItem | null> {
    if (isTauriEnvironment()) {
      return tauriInvoke<ClipboardItem>('move_item_to_collection', { id, collectionId });
    }
    const items = ensureLocalItems();
    let updatedItem: ClipboardItem | null = null;
    const next = items.map((item) => {
      if (item.id !== id) return item;
      updatedItem = { ...item, collectionId, updatedAt: new Date().toISOString() };
      return updatedItem;
    });
    writeLocal(STORAGE_KEYS.ITEMS, next);
    return updatedItem;
  },

  async reorderItems(orderedIds: string[]): Promise<void> {
    if (isTauriEnvironment()) {
      await tauriInvoke('reorder_clipboard_items', { orderedIds });
      return;
    }
    const items = ensureLocalItems();
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    const next = items
      .map((item) => ({
        ...item,
        sortOrder: orderMap.get(item.id) ?? item.sortOrder + orderedIds.length,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    writeLocal(STORAGE_KEYS.ITEMS, next);
  },

  async deleteItem(id: string): Promise<void> {
    if (isTauriEnvironment()) {
      await tauriInvoke('delete_clipboard_item', { id });
      return;
    }
    const items = ensureLocalItems().filter((item) => item.id !== id);
    writeLocal(STORAGE_KEYS.ITEMS, items);
  },

  async clearUnpinned(): Promise<void> {
    if (isTauriEnvironment()) {
      await tauriInvoke('clear_unpinned_items');
      return;
    }
    const items = ensureLocalItems().filter((item) => item.isPinned);
    writeLocal(STORAGE_KEYS.ITEMS, items);
  },

  async getCollections(): Promise<Collection[]> {
    if (isTauriEnvironment()) {
      return tauriInvoke<Collection[]>('get_collections');
    }
    return ensureLocalCollections().sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async createCollection(name: string, color = '#38bdf8', icon = 'Folder'): Promise<Collection> {
    if (isTauriEnvironment()) {
      return tauriInvoke<Collection>('create_collection', { name, color, icon });
    }
    const collections = ensureLocalCollections();
    const newCol: Collection = {
      id: `col-${Date.now()}`,
      name: name.trim(),
      icon,
      color,
      isDefault: false,
      sortOrder: collections.length,
    };
    writeLocal(STORAGE_KEYS.COLLECTIONS, [...collections, newCol]);
    return newCol;
  },

  async deleteCollection(id: string): Promise<void> {
    if (isTauriEnvironment()) {
      await tauriInvoke('delete_collection', { id });
      return;
    }
    const collections = ensureLocalCollections().filter((c) => c.id !== id || c.isDefault);
    writeLocal(STORAGE_KEYS.COLLECTIONS, collections);
    const items = ensureLocalItems().map((item) =>
      item.collectionId === id ? { ...item, collectionId: 'clipboard' } : item
    );
    writeLocal(STORAGE_KEYS.ITEMS, items);
  },

  async getSettings(): Promise<AppSettings> {
    if (isTauriEnvironment()) {
      return tauriInvoke<AppSettings>('get_settings');
    }
    return readLocal<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  },

  async updateSettings(partial: Partial<AppSettings>): Promise<AppSettings> {
    if (isTauriEnvironment()) {
      return tauriInvoke<AppSettings>('update_settings', { settings: partial });
    }
    const current = readLocal<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    const next = { ...current, ...partial };
    writeLocal(STORAGE_KEYS.SETTINGS, next);
    return next;
  },

  async setDockPosition(position: DockPosition): Promise<void> {
    if (isTauriEnvironment()) {
      await tauriInvoke('set_window_dock_position', { position });
      return;
    }
    await this.updateSettings({ dockPosition: position });
  },

  async onClipboardChanged(callback: (item: ClipboardItem) => void): Promise<() => void> {
    if (!isTauriEnvironment()) {
      return () => {};
    }
    const { listen } = await import('@tauri-apps/api/event');
    const unlisten = await listen<ClipboardItem>('clipboard-changed', (event) => {
      callback(event.payload);
    });
    return unlisten;
  },
};
