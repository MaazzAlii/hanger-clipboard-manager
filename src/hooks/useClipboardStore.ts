import { useCallback, useEffect, useMemo, useState } from 'react';
import { tauriApi } from '../services/tauriApi';
import {
  AppSettings,
  ClipboardItem,
  Collection,
  ContentType,
  DEFAULT_COLLECTIONS,
  DEFAULT_SETTINGS,
  DockPosition,
  RailOrientation,
  ThemeMode,
  ViewMode,
} from '../types/clipboard';

export function reorderWithInsertIndex(
  items: ClipboardItem[],
  draggedId: string,
  targetIndex: number
): ClipboardItem[] {
  const currentIndex = items.findIndex((item) => item.id === draggedId);
  if (currentIndex === -1) return items;

  const next = [...items];
  const [moved] = next.splice(currentIndex, 1);
  const clampedIndex = Math.max(0, Math.min(targetIndex, next.length));
  next.splice(clampedIndex, 0, moved);

  return next.map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));
}

export function useClipboardStore() {
  const [items, setItems] = useState<ClipboardItem[]>([]);
  const [collections, setCollections] = useState<Collection[]>(DEFAULT_COLLECTIONS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [viewMode, setViewMode] = useState<ViewMode>('clothesline');
  const [railOrientation, setRailOrientation] = useState<RailOrientation>('horizontal');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCollectionId, setActiveCollectionId] = useState<string>('all');
  const [activeContentType, setActiveContentType] = useState<ContentType | 'all'>('all');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  const refreshAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [loadedItems, loadedCollections, loadedSettings] = await Promise.all([
        tauriApi.getItems(),
        tauriApi.getCollections(),
        tauriApi.getSettings(),
      ]);
      setItems(loadedItems);
      setCollections(loadedCollections);
      setSettings(loadedSettings);
      setViewMode(loadedSettings.defaultView);
      setRailOrientation(loadedSettings.railOrientation);
      if (loadedItems.length > 0) {
        setSelectedItemId((prev) => prev ?? loadedItems[0].id);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void tauriApi.onClipboardChanged((newItem) => {
      setItems((prev) => {
        const filtered = prev.filter((i) => i.id !== newItem.id && i.contentHash !== newItem.contentHash);
        return [newItem, ...filtered].map((item, idx) => ({ ...item, sortOrder: idx }));
      });
    }).then((fn) => {
      unlisten = fn;
    });
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const resolveDark = () => {
      if (settings.theme === 'dark') return true;
      if (settings.theme === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
    };
    const apply = () => {
      root.classList.toggle('dark', resolveDark());
    };
    apply();

    if (settings.theme === 'system' && window.matchMedia) {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', apply);
      return () => media.removeEventListener('change', apply);
    }
  }, [settings.theme]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCollectionId !== 'all' && item.collectionId !== activeCollectionId) {
        return false;
      }
      if (activeContentType !== 'all' && item.contentType !== activeContentType) {
        return false;
      }
      if (!query) return true;
      return (
        item.content.toLowerCase().includes(query) ||
        item.preview.toLowerCase().includes(query) ||
        (item.sourceApp?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [items, activeCollectionId, activeContentType, searchQuery]);

  const copyItem = useCallback(
    async (item: ClipboardItem) => {
      await tauriApi.copyToClipboard(item.content);
      showToast('Copied to clipboard');
    },
    [showToast]
  );

  const addItem = useCallback(
    async (content: string, collectionId = 'clipboard', contentType?: ContentType) => {
      if (!content.trim()) return;
      const created = await tauriApi.addItem(content, collectionId, contentType);
      setItems((prev) => {
        const withoutDup = prev.filter((i) => i.id !== created.id);
        return [created, ...withoutDup].map((item, idx) => ({ ...item, sortOrder: idx }));
      });
      setSelectedItemId(created.id);
      showToast('Clipped to Hanger');
    },
    [showToast]
  );

  const togglePin = useCallback(async (id: string) => {
    const updated = await tauriApi.togglePin(id);
    if (!updated) return;
    setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }, []);

  const toggleFavorite = useCallback(async (id: string) => {
    const updated = await tauriApi.toggleFavorite(id);
    if (!updated) return;
    setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }, []);

  const moveToCollection = useCallback(
    async (id: string, collectionId: string) => {
      const updated = await tauriApi.moveToCollection(id, collectionId);
      if (!updated) return;
      setItems((prev) => prev.map((item) => (item.id === id ? updated : item)));
      showToast('Moved to collection');
    },
    [showToast]
  );

  const insertBetween = useCallback(async (draggedId: string, targetIndex: number) => {
    setItems((prev) => {
      const reordered = reorderWithInsertIndex(prev, draggedId, targetIndex);
      void tauriApi.reorderItems(reordered.map((i) => i.id));
      return reordered;
    });
  }, []);

  const deleteItem = useCallback(
    async (id: string) => {
      await tauriApi.deleteItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setSelectedItemId((prev) => (prev === id ? null : prev));
      showToast('Item removed');
    },
    [showToast]
  );

  const clearUnpinned = useCallback(async () => {
    await tauriApi.clearUnpinned();
    setItems((prev) => prev.filter((item) => item.isPinned));
    showToast('Cleared unpinned items');
  }, [showToast]);

  const createCollection = useCallback(
    async (name: string, color?: string) => {
      if (!name.trim()) return;
      const created = await tauriApi.createCollection(name, color);
      setCollections((prev) => [...prev, created]);
      showToast(`Created "${created.name}"`);
    },
    [showToast]
  );

  const deleteCollection = useCallback(
    async (id: string) => {
      await tauriApi.deleteCollection(id);
      setCollections((prev) => prev.filter((c) => c.id !== id || c.isDefault));
      setItems((prev) =>
        prev.map((item) => (item.collectionId === id ? { ...item, collectionId: 'clipboard' } : item))
      );
      if (activeCollectionId === id) {
        setActiveCollectionId('all');
      }
      showToast('Collection deleted');
    },
    [activeCollectionId, showToast]
  );

  const updateSettings = useCallback(
    async (partial: Partial<AppSettings>) => {
      const updated = await tauriApi.updateSettings(partial);
      setSettings(updated);
      if (partial.railOrientation) setRailOrientation(partial.railOrientation);
      if (partial.defaultView) setViewMode(partial.defaultView);
      showToast('Settings saved');
    },
    [showToast]
  );

  const setTheme = useCallback(
    async (theme: ThemeMode) => {
      await updateSettings({ theme });
    },
    [updateSettings]
  );

  const setDockPosition = useCallback(async (position: DockPosition) => {
    await tauriApi.setDockPosition(position);
    setSettings((prev) => ({ ...prev, dockPosition: position }));
  }, []);

  return {
    items,
    filteredItems,
    collections,
    settings,
    viewMode,
    setViewMode,
    railOrientation,
    setRailOrientation,
    searchQuery,
    setSearchQuery,
    activeCollectionId,
    setActiveCollectionId,
    activeContentType,
    setActiveContentType,
    selectedItemId,
    setSelectedItemId,
    isLoading,
    toastMessage,
    copyItem,
    addItem,
    togglePin,
    toggleFavorite,
    moveToCollection,
    insertBetween,
    deleteItem,
    clearUnpinned,
    createCollection,
    deleteCollection,
    updateSettings,
    setTheme,
    setDockPosition,
  };
}
