# Master Development Prompt — HangerClipboard

## Vision
Build **HangerClipboard**, a fast, local-first, cross-platform desktop clipboard manager powered by Tauri, Rust, and React 18. The application lives in the system tray, monitors clipboard changes in the background, persists history in a local SQLite database, and surfaces a sleek, keyboard-navigable overlay via a global shortcut (`Ctrl+Shift+V` / `Cmd+Shift+V`).

## Core Requirements
1. **Clipboard Watcher (Rust)**:
   - Poll or listen for OS clipboard changes (text and image data).
   - Deduplicate consecutive identical entries and update timestamps.
   - Emit Tauri events (`clipboard-updated`) to the frontend when new items are captured.
2. **Persistence (SQLite)**:
   - Store clipboard items (`id`, `content_type`, `content`, `preview`, `is_pinned`, `created_at`, `updated_at`).
   - Support search, type filtering, pinning/unpinning, deleting individual items, and clearing unpinned history.
3. **Desktop Integration (Tauri)**:
   - System tray icon with context menu (`Show`, `Clear History`, `Quit`).
   - Global shortcut registration (`Ctrl+Shift+V` / `Cmd+Shift+V`) to toggle the overlay window.
   - Frameless, transparent, always-on-top overlay window that hides on blur or `Escape`.
4. **Frontend UI (React 18 + TypeScript + Tailwind CSS + Framer Motion)**:
   - Instant search bar with keyboard focus on open.
   - Category filter pills (`All`, `Text`, `Links`, `Images`, `Pinned`).
   - Keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter` to copy & paste/close, `Escape` to close).
   - Pin/unpin and delete actions per item.
5. **Quality & Tooling**:
   - Strict TypeScript (`strict: true`), Vitest + React Testing Library for frontend unit/component tests, `cargo test` for Rust unit tests.
   - GitHub Actions CI for lint, test, and build across Windows, macOS, and Linux.
