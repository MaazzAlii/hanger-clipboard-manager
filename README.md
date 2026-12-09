# HangerClipboard

A lightweight, cross-platform desktop clipboard manager built with **Tauri**, **Rust**, **React 18**, **TypeScript**, and **Tailwind CSS**. HangerClipboard runs quietly in your system tray and provides an instant, keyboard-first overlay to search, pin, organize, and paste your clipboard history.

## Features

- **System Tray & Global Shortcut**: Toggle the clipboard overlay anytime with `Ctrl+Shift+V` (or `Cmd+Shift+V` on macOS).
- **Rich Clipboard History**: Captures text, links, code snippets, and images with automatic deduplication.
- **Instant Search & Filtering**: Filter by content type (`All`, `Text`, `Links`, `Images`, `Pinned`) or search in real time.
- **Pin & Organize**: Pin frequently used snippets so they never roll off your history.
- **Local-First Privacy**: All clipboard history is stored locally on your machine in SQLite—no cloud sync, no telemetry.
- **Keyboard-Driven**: Navigate with `ArrowUp`/`ArrowDown`, paste with `Enter`, and dismiss with `Escape`.

## Tech Stack

- **Desktop Shell & Backend**: Tauri v1, Rust, SQLite (`rusqlite`)
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React
- **Testing**: Vitest, React Testing Library, `cargo test`

## Quick Start

```bash
# Install frontend dependencies
npm install

# Run in development mode (starts Vite + Tauri window)
npm run tauri dev
```

For full setup instructions, prerequisites, and platform-specific notes, see [docs/INSTALLATION.md](docs/INSTALLATION.md).

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Installation Guide](docs/INSTALLATION.md)
- [Contributing](docs/CONTRIBUTING.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Changelog](docs/CHANGELOG.md)

## License

MIT © [HangerClipboard Contributors](LICENSE)
