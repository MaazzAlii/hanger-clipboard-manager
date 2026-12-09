# Phase 6 — Interactive Windows Desktop Acceptance & Clipboard Integration QA

**Project**: Hanger Clipboard Manager (`v0.1.0`)  
**Repository**: https://github.com/MaazzAlii/hanger-clipboard-manager  
**Date**: 2026-12-09  

---

## 1. Environment Limitation
- **Status**: **BLOCKED** for automated interactive desktop GUI testing.
- **Reason**: The agent executes in a headless PowerShell session without interactive desktop mouse/keyboard input, window focus control, or native desktop screen-capture automation.

---

## 2. Interactive Test Matrix

| Test ID | Test | Status | Notes |
|---|---|---|---|
| INT-01 | Start Menu launch & desktop screenshot | BLOCKED | No interactive desktop capture in headless session |
| INT-02 | Notepad `Ctrl+C` -> Hanger capture -> Restore -> `Ctrl+V` | BLOCKED | Requires interactive desktop GUI & focus control |
| INT-03 | Global shortcut `Ctrl+Shift+V` from background | BLOCKED | Requires interactive desktop session |
| INT-04 | Clothesline, Pinboard, Dashboard, Settings interactive click-through | BLOCKED | Requires interactive desktop session |
| INT-05 | Restart persistence with live captured entries | BLOCKED | Requires interactive desktop session |

---

## 3. Consolidated Manual Acceptance Procedure

1. Download and run `Hanger.Clipboard_0.1.0_x64-setup.exe` from [v0.1.0 Release](https://github.com/MaazzAlii/hanger-clipboard-manager/releases/tag/v0.1.0).
2. Launch **Hanger Clipboard** from the Start Menu.
3. Open **Notepad**, type `Hanger test 1`, press `Ctrl+C`, then type `Hanger test 2` and press `Ctrl+C`.
4. Press `Ctrl+Shift+V` to bring Hanger to focus; verify both entries appear in order.
5. Select `Hanger test 1` to restore it to the clipboard, return to Notepad, press `Ctrl+V`, and verify `Hanger test 1` pastes.
6. Test **Clothesline** (orientation + drag-and-drop), **Pinboard** (create collection + move item), **Dashboard** (search + pin + delete), and **Settings** (theme + rail position).
7. Close and relaunch Hanger; verify pinned items, history, and settings persist.
