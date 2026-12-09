# Automated Development Environment Setup (Windows)

HangerClipboard includes a zero-dependency Windows development environment setup system in `scripts/dev-setup/`.

## Components

- `scripts/dev-setup/detect-env.ps1`: Detects Windows version, CPU architecture, Node.js, npm, `rustc`, `rustup`, `cargo`, MSVC (`cl.exe` / `vswhere.exe`), Visual Studio Build Tools, Windows SDK, WebView2 Runtime, and project-local `@tauri-apps/cli`. Outputs structured JSON.
- `scripts/dev-setup/install-deps.ps1`: Safe installer supporting `-Component (rust|msvc|webview2|all)` and `-Approve`. Downloads only from official URLs (`win.rustup.rs`, `aka.ms/vs/17/release/vs_buildtools.exe`, Microsoft Evergreen WebView2), verifies Authenticode signatures, checks free disk space, handles UAC elevation, and logs to `scripts/dev-setup/logs/`.
- `scripts/dev-setup/server.mjs` & `scripts/dev-setup/setup-ui.html`: Local web UI (`http://127.0.0.1:4319`) launched via `npm run setup:ui`.

## Usage

### Web UI (Recommended)
```bash
npm run setup:ui
```
Open `http://127.0.0.1:4319` in your browser to inspect component status, approve installations, and view logs.

### CLI
```powershell
# Check environment as JSON
powershell -ExecutionPolicy Bypass -File scripts/dev-setup/detect-env.ps1 -Pretty

# Install all missing dependencies (requires explicit -Approve)
powershell -ExecutionPolicy Bypass -File scripts/dev-setup/install-deps.ps1 -Component all -Approve
```
