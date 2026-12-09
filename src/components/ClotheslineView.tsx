import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Copy,
  Pin,
  Star,
  Trash2,
  Link as LinkIcon,
  Code2,
  FileText,
  Image as ImageIcon,
  Type,
  GripVertical,
} from 'lucide-react';
import { ClipboardItem, ContentType, RailOrientation } from '../types/clipboard';

interface ClotheslineViewProps {
  items: ClipboardItem[];
  orientation: RailOrientation;
  onCopy: (item: ClipboardItem) => void;
  onTogglePin: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onInsertBetween: (draggedId: string, targetIndex: number) => void;
}

const TYPE_STYLES: Record<
  ContentType,
  { accent: string; badge: string; label: string; icon: React.ReactNode }
> = {
  link: {
    accent: 'border-t-indigo-400',
    badge: 'bg-indigo-500/15 text-indigo-400',
    label: 'Link',
    icon: <LinkIcon className="w-3.5 h-3.5" />,
  },
  code: {
    accent: 'border-t-emerald-400',
    badge: 'bg-emerald-500/15 text-emerald-400',
    label: 'Code',
    icon: <Code2 className="w-3.5 h-3.5" />,
  },
  image: {
    accent: 'border-t-violet-400',
    badge: 'bg-violet-500/15 text-violet-400',
    label: 'Image',
    icon: <ImageIcon className="w-3.5 h-3.5" />,
  },
  file: {
    accent: 'border-t-amber-400',
    badge: 'bg-amber-500/15 text-amber-400',
    label: 'File',
    icon: <FileText className="w-3.5 h-3.5" />,
  },
  rich_text: {
    accent: 'border-t-pink-400',
    badge: 'bg-pink-500/15 text-pink-400',
    label: 'Rich',
    icon: <Type className="w-3.5 h-3.5" />,
  },
  text: {
    accent: 'border-t-sky-400',
    badge: 'bg-sky-500/15 text-sky-400',
    label: 'Text',
    icon: <Type className="w-3.5 h-3.5" />,
  },
};

const Clothespin: React.FC<{ pinned: boolean }> = ({ pinned }) => (
  <div className="relative flex flex-col items-center z-20 -mb-2 select-none pointer-events-none">
    {/* Wooden clothespin body */}
    <div
      className={`w-4 h-7 rounded-t-sm rounded-b-[2px] shadow-md border flex flex-col items-center justify-between py-0.5 ${
        pinned
          ? 'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-600/60'
          : 'bg-gradient-to-b from-amber-200 to-amber-400 dark:from-amber-700 dark:to-amber-900 border-amber-700/40'
      }`}
    >
      <div className="w-2.5 h-0.5 bg-amber-950/30 rounded-full" />
      <div className="w-3 h-1 bg-slate-400/80 rounded-full shadow-inner" />
      <div className="w-2 h-1.5 bg-amber-950/20 rounded-b-sm" />
    </div>
  </div>
);

export const ClotheslineView: React.FC<ClotheslineViewProps> = ({
  items,
  orientation,
  onCopy,
  onTogglePin,
  onToggleFavorite,
  onDelete,
  onInsertBetween,
}) => {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const isHorizontal = orientation === 'horizontal';

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOverSlot = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropIndex !== index) {
      setDropIndex(index);
    }
  };

  const handleDropOnSlot = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    const id = draggedId || e.dataTransfer.getData('text/plain');
    if (id) {
      onInsertBetween(id, index);
    }
    setDraggedId(null);
    setDropIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDropIndex(null);
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center px-6">
        <div className="w-16 h-16 rounded-2xl glass-panel flex items-center justify-center mb-4 text-sky-400">
          <Pin className="w-7 h-7" />
        </div>
        <h3 className="text-base font-semibold">Your clothesline is empty</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
          Copy anything or click &ldquo;+ Clip&rdquo; above to hang your first clipboard item on the rail.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full px-4 py-6">
      {/* Rail Cord */}
      {isHorizontal ? (
        <div
          aria-hidden="true"
          className="clothesline-cord-horizontal h-1.5 w-full rounded-full mb-1 opacity-90"
        />
      ) : (
        <div
          aria-hidden="true"
          className="clothesline-cord-vertical w-1.5 h-full absolute left-1/2 -translate-x-1/2 top-0 rounded-full opacity-80"
        />
      )}

      {/* Cards Container */}
      <div
        className={
          isHorizontal
            ? 'flex items-start gap-2 overflow-x-auto pb-6 pt-1 px-1'
            : 'flex flex-col items-center gap-3 max-w-md mx-auto py-4'
        }
      >
        {items.map((item, index) => {
          const style = TYPE_STYLES[item.contentType] ?? TYPE_STYLES.text;
          const isDragging = draggedId === item.id;

          return (
            <React.Fragment key={item.id}>
              {/* Insertion Indicator Slot Before Card */}
              <div
                onDragOver={(e) => handleDragOverSlot(e, index)}
                onDrop={(e) => handleDropOnSlot(e, index)}
                data-testid={`insert-slot-${index}`}
                className={`transition-all rounded-full flex items-center justify-center shrink-0 ${
                  isHorizontal ? 'w-3 h-44 mt-4' : 'h-3 w-64'
                } ${
                  dropIndex === index
                    ? 'bg-sky-400/70 scale-110 shadow-[0_0_12px_rgba(56,189,248,0.8)]'
                    : 'bg-transparent hover:bg-sky-400/20'
                }`}
              />

              {/* Hanging Card */}
              <motion.div
                layout
                initial={{ opacity: 0, y: -10, rotate: index % 2 === 0 ? -1.5 : 1.5 }}
                animate={{
                  opacity: isDragging ? 0.5 : 1,
                  y: 0,
                  rotate: 0,
                }}
                whileHover={{
                  rotate: [0, -2.2, 1.8, -0.8, 0],
                  y: 2,
                  transition: { duration: 0.65, ease: 'easeInOut' },
                }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                draggable
                onDragStart={(e) => handleDragStart(e as unknown as React.DragEvent, item.id)}
                onDragEnd={handleDragEnd}
                style={{ transformOrigin: 'top center' }}
                className={`group relative shrink-0 flex flex-col items-center ${
                  isHorizontal ? 'w-64' : 'w-full'
                }`}
              >
                <Clothespin pinned={item.isPinned} />

                <div
                  onClick={() => onCopy(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onCopy(item);
                    }
                  }}
                  className={`w-full glass-panel rounded-2xl border-t-4 ${style.accent} p-3.5 cursor-pointer shadow-lg shadow-slate-950/10 hover:shadow-xl hover:border-sky-400/40 transition-all`}
                >
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${style.badge}`}
                    >
                      {style.icon}
                      {style.label}
                    </span>

                    <div className="flex items-center gap-1 text-slate-400">
                      <GripVertical className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 cursor-grab" />
                    </div>
                  </div>

                  {/* Card Content */}
                  {item.contentType === 'image' && item.content.startsWith('data:image') ? (
                    <div className="rounded-xl overflow-hidden bg-slate-900/40 mb-2 h-24 flex items-center justify-center">
                      <img
                        src={item.content}
                        alt={item.preview}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  ) : (
                    <p
                      className={`text-xs leading-relaxed line-clamp-4 break-words mb-3 ${
                        item.contentType === 'code'
                          ? 'font-mono text-[11px] text-emerald-700 dark:text-emerald-300 bg-slate-900/5 dark:bg-slate-950/50 p-2 rounded-lg'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {item.content}
                    </p>
                  )}

                  {/* Card Footer */}
                  <div
                    className="flex items-center justify-between pt-2 border-t border-slate-300/30 dark:border-slate-700/50"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[10px] text-slate-400 truncate max-w-[90px]">
                      {item.sourceApp ?? 'Clipboard'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onCopy(item)}
                        title="Copy"
                        aria-label="Copy item"
                        className="p-1.5 rounded-lg hover:bg-sky-500/15 text-slate-500 hover:text-sky-400 transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePin(item.id)}
                        title={item.isPinned ? 'Unpin' : 'Pin'}
                        aria-label="Toggle pin"
                        className={`p-1.5 rounded-lg transition-colors ${
                          item.isPinned
                            ? 'text-amber-400 bg-amber-500/15'
                            : 'text-slate-500 hover:text-amber-400 hover:bg-amber-500/10'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item.id)}
                        title={item.isFavorite ? 'Unfavorite' : 'Favorite'}
                        aria-label="Toggle favorite"
                        className={`p-1.5 rounded-lg transition-colors ${
                          item.isFavorite
                            ? 'text-yellow-400 bg-yellow-500/15'
                            : 'text-slate-500 hover:text-yellow-400 hover:bg-yellow-500/10'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        title="Delete"
                        aria-label="Delete item"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </React.Fragment>
          );
        })}

        {/* Final Insertion Slot */}
        <div
          onDragOver={(e) => handleDragOverSlot(e, items.length)}
          onDrop={(e) => handleDropOnSlot(e, items.length)}
          data-testid={`insert-slot-${items.length}`}
          className={`transition-all rounded-full shrink-0 ${
            isHorizontal ? 'w-3 h-44 mt-4' : 'h-3 w-64'
          } ${
            dropIndex === items.length
              ? 'bg-sky-400/70 scale-110 shadow-[0_0_12px_rgba(56,189,248,0.8)]'
              : 'bg-transparent hover:bg-sky-400/20'
          }`}
        />
      </div>
    </div>
  );
};
