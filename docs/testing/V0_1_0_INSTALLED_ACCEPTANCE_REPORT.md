# v0.1.0 Installed Application Acceptance Report

**Release**: https://github.com/MaazzAlii/hanger-clipboard-manager/releases/tag/v0.1.0  
**Date**: 2026-12-09  
**Install Directory**: `%LOCALAPPDATA%\Hanger Clipboard\`

---

## Acceptance Test Results

| Test ID | Test | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|
| ACC-01 | GitHub Release Assets | Both `.exe` and `.msi` downloadable | Both assets present on `v0.1.0` | PASS | `gh release view v0.1.0` |
| ACC-02 | NSIS `.exe` Installation | Installs cleanly to `%LOCALAPPDATA%\Hanger Clipboard\` | `NSIS_INSTALL_EXIT: 0`, exe + `uninstall.exe` present | PASS | Silent `/S` install |
| ACC-03 | Installed App Launch | `hanger-clipboard.exe` starts without crash | `INSTALLED_APP_ALIVE: True (PID: 23704)` | PASS | 4s process check |
| ACC-04 | Uninstallation | `uninstall.exe` removes app cleanly | `NSIS_UNINSTALL_EXIT: 0` | PASS | Silent `/S` uninstall |
| ACC-05 | External Copy/Paste (Notepad, `Ctrl+Shift+V`) | Live clipboard capture & paste-back | Requires interactive desktop GUI session | NOT TESTED | Headless agent session |
| ACC-06 | Interactive UI Views (Clothesline, Pinboard, Dashboard, Settings) | Full visual/drag-drop verification | Requires interactive desktop GUI session | NOT TESTED | Headless agent session |
