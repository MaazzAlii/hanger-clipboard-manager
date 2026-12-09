# Phase 4 — Native Functional QA Report

**Project**: Hanger Clipboard Manager  
**Date**: 2026-12-09  
**Environment**: Windows (Node.js v20.18.0, npm 10.8.2; `rustc`/`cargo` not installed)

---

## Summary

- **Frontend Build (`npm run build`)**: PASS
- **Frontend Unit/UI Tests (`npm test`)**: PASS (2 test files, 10 tests)
- **Native Desktop Execution (`npm run tauri dev` / `npm run tauri build`)**: **BLOCKED** — `rustc`, `cargo`, and `rustup` are not installed on `PATH`, so the native Tauri 2 binary could not be compiled or launched.

---

## Functional QA Matrix

| Test ID | Feature | Steps | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|---|---|
| QA-01 | Frontend Production Build | Run `npm run build` | TypeScript compiles and Vite bundles `dist/` | Exited 0 (`tsc && vite build`) | PASS | `npm run build` output |
| QA-02 | Frontend Store & UI Tests | Run `npm test` | All Vitest unit & component tests pass | 2 files, 10 tests passed | PASS | `npm test` output |
| QA-03 | Native App Startup | Run `npm run tauri dev` | Tauri 2 window launches without crash | Blocked: `cargo` not installed | BLOCKED | `cargo --version` not found |
| QA-04 | Native Clipboard Text Capture | Copy text in Windows app | Entry appears in SQLite & UI | Blocked: native app not built | BLOCKED | Requires Rust/MSVC |
| QA-05 | Native Image Capture | Copy image to clipboard | PNG/base64 saved & thumbnail shown | Blocked: native app not built | BLOCKED | Requires Rust/MSVC |
| QA-06 | SQLite Persistence & Restart | Restart native app | History & collections persist | Blocked: native app not built | BLOCKED | Requires Rust/MSVC |
| QA-07 | Global Shortcut (`Ctrl+Shift+V`) | Press shortcut globally | Window toggles & restores focus | Blocked: native app not built | BLOCKED | Requires Rust/MSVC |
| QA-08 | Cross-App Paste | Select item & paste externally | Content pastes into target app | Blocked: native app not built | BLOCKED | Requires Rust/MSVC |
| QA-09 | Windows Installer (`.msi`/`.exe`) | Run `npm run tauri build` | Installer generated & verified | Blocked: `cargo` not installed | BLOCKED | Requires Rust/MSVC |
