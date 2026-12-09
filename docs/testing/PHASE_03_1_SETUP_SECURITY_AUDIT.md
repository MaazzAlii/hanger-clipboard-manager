# Phase 3.1 Setup Security & Compatibility Audit

## 1. Security & Compatibility Findings and Fixes

### Tauri v2 Compatibility (`package.json` & `src/services/tauriApi.ts`)
- **Finding:** `package.json` had `"@tauri-apps/api": "^1.5.3"` while `@tauri-apps/cli` was `^2.0.0` and `src-tauri/` targeted Tauri 2.
- **Fix:**
  - `package.json`: Updated `"@tauri-apps/api"` from `"^1.5.3"` to `"^2.0.0"`.
  - `src/services/tauriApi.ts`: Updated `invoke` import from `@tauri-apps/api/tauri` to `@tauri-apps/api/core`.

### Dev-Setup Server & Scripts (`scripts/dev-setup/`)
- **`server.mjs`:**
  - Bound strictly to localhost (`127.0.0.1:4319`).
  - Uses `execFile` with fixed script paths and a strict component allowlist (`rust|msvc|webview2|all`), preventing arbitrary URL or command injection.
  - Enforces `body.approved === true` on `POST /api/install` (rejects unapproved requests with HTTP `400`).
- **`install-deps.ps1`:**
  - Enforces `-Approve` switch before any installation.
  - Uses official HTTPS URLs only (`win.rustup.rs`, `aka.ms/vs/17/release/vs_buildtools.exe`, `go.microsoft.com/fwlink/p/?LinkId=2124703`).
  - Enforces TLS 1.2, `Get-AuthenticodeSignature` validation, 4 GB disk-space check, and UAC elevation.
- **`setup-ui.html`:**
  - All action controls (`Install All Missing`, `Install Selected`, `Recheck`, `View Logs`, `Retry Failed`) and the approval modal (`Cancel`, `Approve & Install`) are wired to `/api/env`, `/api/install` (sending `approved: true`), and `/api/logs` — no decorative buttons.

---

## 2. Verification & Test Outputs

### `npm install`
- **Status:** Passed (exit code `0`)
- **Output:** `changed 1 package, and audited 338 packages in 4s`

### `npm run build` (`tsc && vite build`)
- **Status:** Passed (exit code `0`)
- **Output:**
  ```text
  ✓ 1838 modules transformed.
  dist/index.html                   0.49 kB │ gzip:  0.33 kB
  dist/assets/index-DhV1vG3U.css   29.26 kB │ gzip:  6.01 kB
  dist/assets/core-BEOw45JP.js      0.20 kB │ gzip:  0.15 kB
  dist/assets/event-lmqrH_TB.js     1.15 kB │ gzip:  0.61 kB
  dist/assets/index-OzuPms8o.js   317.31 kB │ gzip: 97.92 kB
  ✓ built in 6.43s
  ```

### `npm test` (`vitest run`)
- **Status:** Passed (exit code `0`)
- **Output:**
  ```text
  ✓ tests/useClipboardStore.test.ts  (8 tests) 339ms
  ✓ tests/ui.test.tsx  (2 tests) 718ms

  Test Files  2 passed (2)
       Tests  10 passed (10)
    Duration  4.38s
  ```

### `scripts/dev-setup/server.mjs` Localhost Endpoint Verification (`http://127.0.0.1:4319`)
- `GET /`: `200`
- `GET /api/logs`: `200`
- `POST /api/install` (without `approved: true`): rejected with `400`
