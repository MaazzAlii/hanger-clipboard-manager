import React, { useState } from 'react';
import {
  Columns3,
  LayoutGrid,
  LayoutDashboard,
  Search,
  Settings,
  Sun,
  Moon,
  Monitor,
  Plus,
  ArrowLeftRight,
  ArrowUpDown,
  PanelTop,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Command,
  X,
} from 'lucide-react';
import {
  DockPosition,
  RailOrientation,
  ThemeMode,
  ViewMode,
} from '../types/clipboard';

interface RailControlsProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  railOrientation: RailOrientation;
  onOrientationChange: (orientation: RailOrientation) => void;
  dockPosition: DockPosition;
  onDockPositionChange: (pos: DockPosition) => void;
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  globalShortcut: string;
  onOpenSettings: () => void;
  onQuickAdd: (content: string) => void;
  totalCount: number;
}

export const RailControls: React.FC<RailControlsProps> = ({
  viewMode,
  onViewModeChange,
  railOrientation,
  onOrientationChange,
  dockPosition,
  onDockPositionChange,
  theme,
  onThemeChange,
  searchQuery,
  onSearchChange,
  globalShortcut,
  onOpenSettings,
  onQuickAdd,
  totalCount,
}) => {
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickText, setQuickText] = useState('');

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    onQuickAdd(quickText);
    setQuickText('');
    setShowQuickAdd(false);
  };

  const nextTheme = (): ThemeMode => {
    if (theme === 'dark') return 'light';
    if (theme === 'light') return 'system';
    return 'dark';
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;

  const dockIcons: Record<DockPosition, React.ReactNode> = {
    top: <PanelTop className="w-3.5 h-3.5" />,
    bottom: <PanelBottom className="w-3.5 h-3.5" />,
    left: <PanelLeft className="w-3.5 h-3.5" />,
    right: <PanelRight className="w-3.5 h-3.5" />,
  };

  return (
    <header className="glass-panel sticky top-0 z-30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl mx-3 mt-3 shadow-lg shadow-slate-950/10">
      {/* Brand + View Switcher */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 pr-2 border-r border-slate-300/40 dark:border-slate-700/60">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md shadow-sky-500/25">
            H
          </div>
          <div className="hidden sm:block">
            <div className="text-sm font-semibold tracking-tight leading-none">Hanger</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {totalCount} clips
            </div>
          </div>
        </div>

        <nav
          aria-label="View mode"
          className="flex items-center bg-slate-200/70 dark:bg-slate-800/80 p-1 rounded-xl gap-1"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('clothesline')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'clothesline'
                ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span>Clothesline</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('pinboard')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'pinboard'
                ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Pinboard</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('dashboard')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              viewMode === 'dashboard'
                ? 'bg-white dark:bg-slate-700 text-sky-600 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>
        </nav>
      </div>

      {/* Search */}
      <div className="relative flex-1 min-w-[180px] max-w-md">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search clips, links, code, apps..."
          aria-label="Search clips"
          className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-300/60 dark:border-slate-700/70 focus:outline-none focus:ring-2 focus:ring-sky-400/50 transition-all"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-1.5">
        {viewMode === 'clothesline' && (
          <button
            type="button"
            onClick={() =>
              onOrientationChange(railOrientation === 'horizontal' ? 'vertical' : 'horizontal')
            }
            title={`Switch to ${railOrientation === 'horizontal' ? 'vertical' : 'horizontal'} rail`}
            className="p-2 rounded-xl bg-slate-200/60 dark:bg-slate-800/70 hover:bg-slate-300/70 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
          >
            {railOrientation === 'horizontal' ? (
              <ArrowLeftRight className="w-3.5 h-3.5" />
            ) : (
              <ArrowUpDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        {/* Dock Position Selector */}
        <div
          className="hidden md:flex items-center bg-slate-200/60 dark:bg-slate-800/70 rounded-xl p-0.5"
          title="Window dock position"
        >
          {(['top', 'bottom', 'left', 'right'] as DockPosition[]).map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => onDockPositionChange(pos)}
              title={`Dock ${pos}`}
              className={`p-1.5 rounded-lg transition-colors ${
                dockPosition === pos
                  ? 'bg-white dark:bg-slate-700 text-sky-500 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {dockIcons[pos]}
            </button>
          ))}
        </div>

        {/* Quick Add */}
        <button
          type="button"
          onClick={() => setShowQuickAdd((prev) => !prev)}
          title="Add clip manually"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-medium shadow-sm shadow-sky-500/25 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Clip</span>
        </button>

        {/* Shortcut indicator */}
        <div
          className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-200/60 dark:bg-slate-800/80 text-[11px] font-mono text-slate-600 dark:text-slate-300 border border-slate-300/50 dark:border-slate-700/60"
          title="Global shortcut"
        >
          <Command className="w-3 h-3 text-sky-500" />
          <span>{globalShortcut}</span>
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={() => onThemeChange(nextTheme())}
          title={`Theme: ${theme}`}
          aria-label="Toggle theme"
          className="p-2 rounded-xl bg-slate-200/60 dark:bg-slate-800/70 hover:bg-slate-300/70 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
        >
          <ThemeIcon className="w-3.5 h-3.5" />
        </button>

        {/* Settings */}
        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Open settings"
          className="p-2 rounded-xl bg-slate-200/60 dark:bg-slate-800/70 hover:bg-slate-300/70 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Add Popover */}
      {showQuickAdd && (
        <form
          onSubmit={handleQuickSubmit}
          className="w-full flex items-center gap-2 pt-2 border-t border-slate-300/40 dark:border-slate-700/50"
        >
          <input
            type="text"
            autoFocus
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Paste or type a new clip to hang..."
            className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-300/60 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-medium"
          >
            Hang Clip
          </button>
          <button
            type="button"
            onClick={() => setShowQuickAdd(false)}
            className="px-2.5 py-1.5 rounded-xl text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Cancel
          </button>
        </form>
      )}
    </header>
  );
};
