# Installation & Setup

## Prerequisites

- **Node.js** >= 18 (20 LTS recommended)
- **Rust** (stable toolchain via [rustup](https://rustup.rs/))
- **Tauri System Dependencies**:
  - **Windows**: Microsoft C++ Build Tools & WebView2 (pre-installed on Windows 10/11)
  - **macOS**: Xcode Command Line Tools (`xcode-select --install`)
  - **Linux (Ubuntu/Debian)**:
    ```bash
    sudo apt-get update
    sudo apt-get install -y libwebkit2gtk-4.0-dev build-essential curl wget file libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
    ```

## Development Setup

### Automated Windows Setup UI
On Windows, you can inspect and install missing native prerequisites (Rust, MSVC Build Tools, Windows SDK, WebView2) using the built-in setup UI:

```bash
npm run setup:ui
```

See [docs/DEVELOPMENT_SETUP.md](DEVELOPMENT_SETUP.md) for full details.

### Manual Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/your-org/HangerClipboard.git
   cd HangerClipboard
   ```

2. Install frontend dependencies:
   ```bash
   npm install
   ```

3. Start the Tauri development server:
   ```bash
   npm run tauri dev
   ```

## Running Tests & Checks

```bash
# TypeScript typecheck
npm run lint

# Frontend unit & component tests (Vitest)
npm test

# Rust backend tests
cd src-tauri && cargo test
```

## Production Build

```bash
npm run tauri build
```

Installers and bundles will be generated in `src-tauri/target/release/bundle/`.
