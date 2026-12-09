import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useClipboardStore } from './hooks/useClipboardStore';
import { RailControls } from './components/RailControls';
import { ClotheslineView } from './components/ClotheslineView';
import { PinboardView } from './components/PinboardView';
import { DashboardView } from './components/DashboardView';
import { SettingsModal } from './components/SettingsModal';

export function App() {
  const {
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
  } = useClipboardStore();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-[#070d1a] text-slate-900 dark:text-slate-100 transition-colors">
      <RailControls
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        railOrientation={railOrientation}
        onOrientationChange={setRailOrientation}
        dockPosition={settings.dockPosition}
        onDockPositionChange={setDockPosition}
        theme={settings.theme}
        onThemeChange={setTheme}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        globalShortcut={settings.globalShortcut}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onQuickAdd={(content) => void addItem(content)}
        totalCount={items.length}
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-24 text-xs text-slate-400">
            Loading Hanger Clipboard...
          </div>
        ) : viewMode === 'clothesline' ? (
          <ClotheslineView
            items={filteredItems}
            orientation={railOrientation}
            onCopy={copyItem}
            onTogglePin={togglePin}
            onToggleFavorite={toggleFavorite}
            onDelete={deleteItem}
            onInsertBetween={insertBetween}
          />
        ) : viewMode === 'pinboard' ? (
          <PinboardView
            items={filteredItems}
            collections={collections}
            onCopy={copyItem}
            onTogglePin={togglePin}
            onMoveToCollection={moveToCollection}
            onCreateCollection={createCollection}
            onDeleteCollection={deleteCollection}
          />
        ) : (
          <DashboardView
            items={filteredItems}
            collections={collections}
            activeCollectionId={activeCollectionId}
            onCollectionFilterChange={setActiveCollectionId}
            activeContentType={activeContentType}
            onContentTypeChange={setActiveContentType}
            selectedItemId={selectedItemId}
            onSelectItem={setSelectedItemId}
            onCopy={copyItem}
            onTogglePin={togglePin}
            onToggleFavorite={toggleFavorite}
            onMoveToCollection={moveToCollection}
            onDelete={deleteItem}
          />
        )}
      </main>

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        onClose={() => setIsSettingsOpen(false)}
        onSave={updateSettings}
        onClearUnpinned={clearUnpinned}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-4 right-4 z-50 px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 text-white text-xs font-medium shadow-lg"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
