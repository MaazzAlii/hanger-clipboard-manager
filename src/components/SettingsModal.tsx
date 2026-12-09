import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Save } from 'lucide-react';
import {
  AppSettings,
  DockPosition,
  RailOrientation,
  ThemeMode,
  ViewMode,
} from '../types/clipboard';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSave: (partial: Partial<AppSettings>) => void;
  onClearUnpinned: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSave,
  onClearUnpinned,
}) => {
  const [historyLimit, setHistoryLimit] = useState(settings.historyLimit);
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);
  const [defaultView, setDefaultView] = useState<ViewMode>(settings.defaultView);
  const [railOrientation, setRailOrientation] = useState<RailOrientation>(settings.railOrientation);
  const [dockPosition, setDockPosition] = useState<DockPosition>(settings.dockPosition);
  const [globalShortcut, setGlobalShortcut] = useState(settings.globalShortcut);
  const [autoStart, setAutoStart] = useState(settings.autoStart);

  useEffect(() => {
    if (isOpen) {
      setHistoryLimit(settings.historyLimit);
      setTheme(settings.theme);
      setDefaultView(settings.defaultView);
      setRailOrientation(settings.railOrientation);
      setDockPosition(settings.dockPosition);
      setGlobalShortcut(settings.globalShortcut);
      setAutoStart(settings.autoStart);
    }
  }, [isOpen, settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      historyLimit: Math.max(5, Math.min(200, Number(historyLimit) || 20)),
      theme,
      defaultView,
      railOrientation,
      dockPosition,
      globalShortcut,
      autoStart,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="glass-panel w-full max-w-md rounded-2xl p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-300/30 dark:border-slate-700/60">
              <h2 className="text-base font-semibold">Hanger Settings</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-700/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">History Limit</span>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={historyLimit}
                    onChange={(e) => setHistoryLimit(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-xl bg-white/70 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Theme</span>
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as ThemeMode)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white/70 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700"
                  >
                    <option value="dark">Dark Navy</option>
                    <option value="light">Light</option>
                    <option value="system">System</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Default View</span>
                  <select
                    value={defaultView}
                    onChange={(e) => setDefaultView(e.target.value as ViewMode)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white/70 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700"
                  >
                    <option value="clothesline">Clothesline</option>
                    <option value="pinboard">Pinboard</option>
                    <option value="dashboard">Dashboard</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Rail Orientation</span>
                  <select
                    value={railOrientation}
                    onChange={(e) => setRailOrientation(e.target.value as RailOrientation)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white/70 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700"
                  >
                    <option value="horizontal">Horizontal</option>
                    <option value="vertical">Vertical</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Dock Position</span>
                  <select
                    value={dockPosition}
                    onChange={(e) => setDockPosition(e.target.value as DockPosition)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white/70 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700"
                  >
                    <option value="top">Top</option>
                    <option value="bottom">Bottom</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Global Shortcut</span>
                  <input
                    type="text"
                    value={globalShortcut}
                    onChange={(e) => setGlobalShortcut(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl bg-white/70 dark:bg-slate-900 border border-slate-300/60 dark:border-slate-700 font-mono"
                  />
                </label>
              </div>

              <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-200/40 dark:bg-slate-800/50 cursor-pointer">
                <span>Launch Hanger on system startup</span>
                <input
                  type="checkbox"
                  checked={autoStart}
                  onChange={(e) => setAutoStart(e.target.checked)}
                  className="rounded text-sky-500"
                />
              </label>

              <div className="flex items-center justify-between pt-3 border-t border-slate-300/30 dark:border-slate-700/60">
                <button
                  type="button"
                  onClick={onClearUnpinned}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Unpinned</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-1.5 rounded-xl text-slate-500 hover:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-medium"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
