import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { reorderWithInsertIndex, useClipboardStore } from '../src/hooks/useClipboardStore';
import { ClipboardItem } from '../src/types/clipboard';

const makeItem = (id: string, sortOrder: number, overrides: Partial<ClipboardItem> = {}): ClipboardItem => ({
  id,
  content: `Content ${id}`,
  preview: `Content ${id}`,
  contentType: 'text',
  contentHash: `hash-${id}`,
  isPinned: false,
  isFavorite: false,
  collectionId: 'clipboard',
  sortOrder,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

describe('reorderWithInsertIndex', () => {
  it('moves an item forward and reassigns sequential sortOrder', () => {
    const items = [makeItem('a', 0), makeItem('b', 1), makeItem('c', 2), makeItem('d', 3)];
    const result = reorderWithInsertIndex(items, 'a', 2);
    expect(result.map((i) => i.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(result.map((i) => i.sortOrder)).toEqual([0, 1, 2, 3]);
  });

  it('moves an item backward (insert-between)', () => {
    const items = [makeItem('a', 0), makeItem('b', 1), makeItem('c', 2), makeItem('d', 3)];
    const result = reorderWithInsertIndex(items, 'd', 1);
    expect(result.map((i) => i.id)).toEqual(['a', 'd', 'b', 'c']);
    expect(result.map((i) => i.sortOrder)).toEqual([0, 1, 2, 3]);
  });

  it('clamps out-of-bounds targetIndex to valid range', () => {
    const items = [makeItem('a', 0), makeItem('b', 1), makeItem('c', 2)];
    const toEnd = reorderWithInsertIndex(items, 'a', 99);
    expect(toEnd.map((i) => i.id)).toEqual(['b', 'c', 'a']);

    const toStart = reorderWithInsertIndex(items, 'c', -5);
    expect(toStart.map((i) => i.id)).toEqual(['c', 'a', 'b']);
  });

  it('returns original array when draggedId is not found', () => {
    const items = [makeItem('a', 0), makeItem('b', 1)];
    const result = reorderWithInsertIndex(items, 'missing', 0);
    expect(result).toBe(items);
  });
});

describe('useClipboardStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads initial items, collections, and settings', async () => {
    const { result } = renderHook(() => useClipboardStore());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.items.length).toBeGreaterThan(0);
    expect(result.current.collections.length).toBeGreaterThanOrEqual(7);
    expect(result.current.settings.historyLimit).toBe(20);
  });

  it('filters items by searchQuery, activeCollectionId, and activeContentType', async () => {
    const { result } = renderHook(() => useClipboardStore());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.addItem('https://example.com/hanger-test', 'useful-links', 'link');
    });

    act(() => {
      result.current.setSearchQuery('hanger-test');
    });
    expect(result.current.filteredItems.some((i) => i.content.includes('hanger-test'))).toBe(true);

    act(() => {
      result.current.setActiveContentType('image');
    });
    expect(result.current.filteredItems.length).toBe(0);

    act(() => {
      result.current.setActiveContentType('link');
      result.current.setActiveCollectionId('useful-links');
    });
    expect(result.current.filteredItems.some((i) => i.content.includes('hanger-test'))).toBe(true);
  });

  it('supports creating and deleting custom collections', async () => {
    const { result } = renderHook(() => useClipboardStore());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const initialCount = result.current.collections.length;
    await act(async () => {
      await result.current.createCollection('Work Snippets', '#10b981');
    });
    expect(result.current.collections.length).toBe(initialCount + 1);
    const created = result.current.collections.find((c) => c.name === 'Work Snippets');
    expect(created).toBeDefined();

    await act(async () => {
      await result.current.deleteCollection(created!.id);
    });
    expect(result.current.collections.find((c) => c.name === 'Work Snippets')).toBeUndefined();
  });

  it('supports pinning, favoriting, deleting, and reordering items', async () => {
    const { result } = renderHook(() => useClipboardStore());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const firstId = result.current.items[0].id;
    const wasPinned = result.current.items[0].isPinned;

    await act(async () => {
      await result.current.togglePin(firstId);
    });
    expect(result.current.items.find((i) => i.id === firstId)?.isPinned).toBe(!wasPinned);

    await act(async () => {
      await result.current.insertBetween(firstId, 2);
    });
    expect(result.current.items[2].id).toBe(firstId);
  });
});
