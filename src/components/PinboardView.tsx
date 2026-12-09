import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Clipboard,
  Link,
  StickyNote,
  Mail,
  Code2,
  Image,
  FileText,
  Folder,
  Plus,
  Trash2,
  Copy,
  Pin,
} from 'lucide-react';
import { ClipboardItem, Collection } from '../types/clipboard';

interface PinboardViewProps {
  items: ClipboardItem[];
  collections: Collection[];
  onCopy: (item: ClipboardItem) => void;
  onTogglePin: (id: string) => void;
  onMoveToCollection: (itemId: string, collectionId: string) => void;
  onCreateCollection: (name: string, color: string) => void;
  onDeleteCollection: (id: string) => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  Clipboard: <Clipboard className="w-4 h-4" />,
  Link: <Link className="w-4 h-4" />,
  StickyNote: <StickyNote className="w-4 h-4" />,
  Mail: <Mail className="w-4 h-4" />,
  Code2: <Code2 className="w-4 h-4" />,
  Image: <Image className="w-4 h-4" />,
  FileText: <FileText className="w-4 h-4" />,
  Folder: <Folder className="w-4 h-4" />,
};

const PRESET_COLORS = ['#38bdf8', '#818cf8', '#fbbf24', '#f472b6', '#34d399', '#a78bfa', '#fb923c'];

export const PinboardView: React.FC<PinboardViewProps> = ({
  items,
  collections,
  onCopy,
  onTogglePin,
  onMoveToCollection,
  onCreateCollection,
  onDeleteCollection,
}) => {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PRESET_COLORS[0]);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateCollection(newName.trim(), newColor);
    setNewName('');
  };

  return (
    <div className="px-4 py-5 space-y-5">
      {/* Create Custom Collection Bar */}
      <form
        onSubmit={handleCreate}
        className="glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <Folder className="w-4 h-4 text-sky-400 shrink-0" />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New custom collection name..."
            aria-label="New collection name"
            className="flex-1 bg-transparent text-xs focus:outline-none placeholder:text-slate-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {PRESET_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setNewColor(color)}
                aria-label={`Select color ${color}`}
                className={`w-4 h-4 rounded-full transition-transform ${
                  newColor === color ? 'scale-125 ring-2 ring-white/80' : 'opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <button
            type="submit"
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-medium transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Collection</span>
          </button>
        </div>
      </form>

      {/* Glassmorphism Collections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {collections.map((collection) => {
          const colItems = items.filter((item) => item.collectionId === collection.id);
          const isDropTarget = dragOverColId === collection.id;

          return (
            <motion.section
              key={collection.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverColId(collection.id);
              }}
              onDragLeave={() => setDragOverColId(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverColId(null);
                const itemId = e.dataTransfer.getData('text/plain');
                if (itemId) {
                  onMoveToCollection(itemId, collection.id);
                }
              }}
              className={`glass-panel rounded-2xl p-4 flex flex-col gap-3 transition-all ${
                isDropTarget ? 'ring-2 ring-sky-400 scale-[1.01]' : ''
              }`}
            >
              {/* Collection Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-sm"
                    style={{ backgroundColor: collection.color }}
                  >
                    {ICON_MAP[collection.icon] ?? <Folder className="w-4 h-4" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold leading-tight">{collection.name}</h3>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {colItems.length} {colItems.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                </div>

                {!collection.isDefault && (
                  <button
                    type="button"
                    onClick={() => onDeleteCollection(collection.id)}
                    title="Delete collection"
                    aria-label={`Delete ${collection.name}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Collection Items */}
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {colItems.length === 0 ? (
                  <div className="text-xs text-slate-400 dark:text-slate-500 py-6 text-center border border-dashed border-slate-300/40 dark:border-slate-700/60 rounded-xl">
                    Drag clips here or assign from Dashboard
                  </div>
                ) : (
                  colItems.map((item) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', item.id)}
                      onClick={() => onCopy(item)}
                      className="group flex items-start justify-between gap-2 p-2.5 rounded-xl bg-white/50 dark:bg-slate-900/60 hover:bg-white/80 dark:hover:bg-slate-800/80 border border-slate-200/50 dark:border-slate-700/50 cursor-pointer transition-all"
                    >
                      <p className="text-xs text-slate-700 dark:text-slate-200 line-clamp-2 break-words flex-1">
                        {item.preview}
                      </p>
                      <div
                        className="flex items-center gap-1 shrink-0 opacity-70 group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onTogglePin(item.id)}
                          aria-label="Pin item"
                          className={`p-1 rounded-md ${
                            item.isPinned ? 'text-amber-400' : 'text-slate-400 hover:text-amber-400'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCopy(item)}
                          aria-label="Copy item"
                          className="p-1 rounded-md text-slate-400 hover:text-sky-400"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.section>
          );
        })}
      </div>
    </div>
  );
};
