# Privacy & Security — Hanger Clipboard Manager

- **Local-First Storage**: All clipboard history, collections, and settings are stored locally in SQLite. No clipboard content is uploaded to external servers.
- **No Telemetry**: The application does not collect or transmit usage telemetry.
- **No Content Logging**: Clipboard contents are not written to application logs.
- **History Controls**: Users can delete individual entries, clear history, and configure the maximum history limit (default: 20).
- **Scoped Permissions**: Tauri 2 capabilities in `src-tauri/capabilities/default.json` are scoped to the `main` window with explicit window and global-shortcut permissions.
