import React from 'react';
import {
  Pin,
  Star,
  Copy,
  Trash2,
  Clock,
  ExternalLink,
  Code2,
  FileText,
  Image as ImageIcon,
  Type,
  Link as LinkIcon,
  Folder,
} from 'lucide-react';
import { ClipboardItem, Collection, ContentType } from '../types/clipboard';

interface DashboardViewProps {
  items: ClipboardItem[];
  collections: Collection[];
  activeCollectionId: string;
  onCollectionFilterChange: (id: string) => void;
  activeContentType: ContentType | 'all';
  onContentTypeChange: (type: ContentType | 'all') => void;
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
  onCopy: (item: ClipboardItem) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onMoveToCollection: (itemId: string, collectionId: string) => void;
  onDelete: (id: string) => void;
}

const CATEGORY_PILLS: { id: ContentType | 'all'; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: 'All', icon: null },
  { id: 'text', label: 'Text', icon: <Type className="w-3 h-3" /> },
  { id: 'link', label: 'Links', icon: <LinkIcon className="w-3 h-3" /> },
  { id: 'code', label: 'Code', icon: <Code2 className="w-3 h-3" /> },
  { id: 'image', label: 'Images', icon: <ImageIcon className="w-3 h-3" /> },
  { id: 'file', label: 'Files', icon: <FileText className="w-3 h-3" /> },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  items,
  collections,
  activeCollectionId,
  onCollectionFilterChange,
  activeContentType,
  onContentTypeChange,
  selectedItemId,
  onSelectItem,
  onCopy,
  onTogglePin,
  onToggleFavorite,
  onMoveToCollection,
  onDelete,
}) => {
  const pinnedItems = items.filter((i) => i.isPinned);
  const recentItems = items.filter((i) => !i.isPinned);
  const selectedItem = items.find((i) => i.id === selectedItemId) ?? items[0] ?? null;

  return (
    <div className="px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Left Sidebar: Filters */}
      <aside className="lg:col-span-3 space-y-4">
        <div className="glass-panel rounded-2xl p-3.5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Categories
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => onContentTypeChange(pill.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  activeContentType === pill.id
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-slate-200/60 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 hover:bg-slate-300/60 dark:hover:bg-slate-700'
                }`}
              >
                {pill.icon}
                <span>{pill.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-3.5 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Collections
          </h3>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onCollectionFilterChange('all')}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                activeCollectionId === 'all'
                  ? 'bg-sky-500/15 text-sky-500 font-medium'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/60'
              }`}
            >
              <span>All Collections</span>
              <span className="text-[11px] opacity-70">{items.length}</span>
            </button>
            {collections.map((col) => {
              const count = items.filter((i) => i.collectionId === col.id).length;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onCollectionFilterChange(col.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                    activeCollectionId === col.id
                      ? 'bg-sky-500/15 text-sky-500 font-medium'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: col.color }}
                    />
                    <span className="truncate">{col.name}</span>
                  </span>
                  <span className="text-[11px] opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Middle Column: Pinned & Recent Lists */}
      <section className="lg:col-span-5 space-y-4">
        {pinnedItems.length > 0 && (
          <div className="glass-panel rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-500">
              <Pin className="w-3.5 h-3.5" />
              <span>Pinned ({pinnedItems.length})</span>
            </div>
            <div className="space-y-1.5">
              {pinnedItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectItem(item.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all ${
                    selectedItem?.id === item.id
                      ? 'bg-sky-500/15 border-sky-400/50'
                      : 'bg-white/40 dark:bg-slate-900/50 border-transparent hover:border-slate-300/50 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-medium line-clamp-2 break-words">{item.preview}</div>
                  <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                    <span>{item.contentType}</span>
                    <span>{item.sourceApp ?? 'Clipboard'}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="glass-panel rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5" />
            <span>Recent ({recentItems.length})</span>
          </div>
          {recentItems.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center">No matching clips found</div>
          ) : (
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {recentItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectItem(item.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all ${
                    selectedItem?.id === item.id
                      ? 'bg-sky-500/15 border-sky-400/50'
                      : 'bg-white/40 dark:bg-slate-900/50 border-transparent hover:border-slate-300/50 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-medium line-clamp-2 break-words">{item.preview}</div>
                  <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                    <span>{item.contentType}</span>
                    <span>{item.sourceApp ?? 'Clipboard'}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right Column: Rich Preview */}
      <section className="lg:col-span-4">
        <div className="glass-panel rounded-2xl p-4 h-full flex flex-col justify-between gap-4">
          {selectedItem ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-sky-500/15 text-sky-400 uppercase">
                    {selectedItem.contentType}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onTogglePin(selectedItem.id)}
                      aria-label="Toggle pin"
                      className={`p-1.5 rounded-lg ${
                        selectedItem.isPinned ? 'text-amber-400 bg-amber-500/15' : 'text-slate-400 hover:text-amber-400'
                      }`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(selectedItem.id)}
                      aria-label="Toggle favorite"
                      className={`p-1.5 rounded-lg ${
                        selectedItem.isFavorite ? 'text-yellow-400 bg-yellow-500/15' : 'text-slate-400 hover:text-yellow-400'
                      }`}
                    >
                      <Star className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(selectedItem.id)}
                      aria-label="Delete item"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {selectedItem.contentType === 'image' && selectedItem.content.startsWith('data:image') ? (
                  <div className="rounded-xl overflow-hidden bg-slate-950/40 p-2 flex items-center justify-center max-h-64">
                    <img
                      src={selectedItem.content}
                      alt={selectedItem.preview}
                      className="max-h-60 object-contain"
                    />
                  </div>
                ) : (
                  <pre
                    className={`p-3 rounded-xl text-xs whitespace-pre-wrap break-words max-h-72 overflow-y-auto ${
                      selectedItem.contentType === 'code'
                        ? 'font-mono bg-slate-950 text-emerald-300'
                        : 'bg-white/60 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {selectedItem.content}
                  </pre>
                )}

                {selectedItem.contentType === 'link' && (
                  <a
                    href={selectedItem.content}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open link in browser</span>
                  </a>
                )}
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-300/30 dark:border-slate-700/50">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Folder className="w-3.5 h-3.5" />
                    <span>Collection</span>
                  </label>
                  <select
                    value={selectedItem.collectionId}
                    onChange={(e) => onMoveToCollection(selectedItem.id, e.target.value)}
                    className="px-2.5 py-1 rounded-lg text-xs bg-white/70 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700 focus:outline-none"
                  >
                    {collections.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => onCopy(selectedItem)}
                  className="w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-sky-500/20 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy to Clipboard</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-16">
              Select a clip to preview its full contents
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
