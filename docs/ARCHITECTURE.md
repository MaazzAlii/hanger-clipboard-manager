# Architecture

HangerClipboard follows a two-process desktop architecture provided by **Tauri**:

```
┌──────────────────────────────────────────────────────────┐
│                  Frontend (WebView / React 18)           │
│  SearchBar · FilterTabs · ClipboardList · ItemCard       │
│  Tauri IPC (@tauri-apps/api invoke & listen)             │
└───────────────────────────┬──────────────────────────────┘
                            │ IPC (JSON-RPC)
┌───────────────────────────▼──────────────────────────────┐
│                   Backend (Rust / Tauri)                 │
│  Clipboard Watcher · Global Shortcut · System Tray       │
│  Command Handlers · SQLite Storage (rusqlite)            │
└──────────────────────────────────────────────────────────┘
```

## Backend (`src-tauri/`)
- **Clipboard Watcher**: Runs on a background thread, checks the system clipboard for new text or image content, computes a content hash/comparison to avoid duplicate consecutive entries, and writes new items to SQLite.
- **SQLite Database**: Stores clipboard history locally in the user's app data directory. Pinned items are preserved when clearing history.
- **Tauri Commands**: Exposes IPC commands for fetching history, searching, toggling pin state, deleting items, copying an item back to the clipboard, and hiding the window.
- **Window & Tray Management**: Manages the frameless overlay window, global shortcut (`Ctrl+Shift+V` / `Cmd+Shift+V`), and system tray menu.

## Frontend (`src/`)
- **React 18 + TypeScript**: Renders the overlay UI with Tailwind CSS and Framer Motion animations.
- **Keyboard-First UX**: Automatically focuses the search input when shown, supports `ArrowUp`/`ArrowDown` selection, `Enter` to copy and dismiss, and `Escape` to hide.
- **Tauri Event Listener**: Subscribes to `clipboard-updated` events from Rust to refresh the list in real time.
