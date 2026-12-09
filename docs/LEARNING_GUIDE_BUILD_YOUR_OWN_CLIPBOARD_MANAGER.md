# Learning Guide: Build Your Own Desktop Clipboard Manager

> **Originality & Attribution**: This guide uses *Hanger Clipboard Manager* only as a domain reference. You are encouraged to design your own **name, branding, visual identity, data model, architecture, and code** rather than copying any existing implementation. Always comply with relevant software licenses and platform policies.

---

## 1. Learning Objectives
By building your own clipboard manager, you will practice:
- Desktop application architecture (UI process + native backend)
- System clipboard APIs (text, images, file references)
- Frontend/backend IPC communication
- Persistent local storage (e.g., SQLite)
- Search, filtering, and deduplication
- Global keyboard shortcuts & window management
- Drag-and-drop interaction & state persistence
- Automated & manual testing, packaging, and privacy-first design

---

## 2. Requirements Analysis
Before writing code, define your own:
- **Target Users**: Developers, writers, designers, or general power users?
- **Problem Statement**: What friction in the default OS clipboard are you solving?
- **MVP Scope**: Text history + search + paste-back before adding images, collections, or custom themes.
- **Privacy Requirements**: Local-only storage, no telemetry, clear-history controls, and no logging of clipboard contents.

---

## 3. Technology Choices & Trade-offs
- **Tauri + Rust + Web UI**: Small binary size, low memory footprint, strong type safety; requires Rust + native build tools.
- **Electron + TypeScript**: Unified JS/TS stack and mature ecosystem; larger bundle size and higher memory usage.
- **Native (C#/WinUI, Swift/AppKit, GTK/Qt)**: Best OS integration; requires separate codebases per platform.

---

## 4. Independent Architecture Design
Design four clean layers:
1. **Clipboard Monitor**: Polls or subscribes to OS clipboard events, hashes content for deduplication, and normalizes payloads.
2. **Storage Layer**: Local database (e.g., SQLite) with tables for items, tags/collections, and user preferences.
3. **IPC / Command Layer**: Typed request/response boundary between UI and native backend.
4. **Presentation Layer**: Your own original UI (list, grid, radial menu, or timeline) + keyboard navigation.

---

## 5. Progressive Implementation Milestones
1. **Milestone 1**: Minimal desktop shell & window lifecycle.
2. **Milestone 2**: Clipboard capture (plain text + duplicate detection).
3. **Milestone 3**: Local history persistence & restart survival.
4. **Milestone 4**: Search, filtering, pinning, and organization.
5. **Milestone 5**: Global keyboard shortcut & paste-back.
6. **Milestone 6**: Richer types (images, links, files) & drag-and-drop.
7. **Milestone 7**: Privacy controls, exclusions, and error handling.
8. **Milestone 8**: Unit/integration tests, documentation, and installer packaging.

---

## 6. Prompt Engineering Workbook
Use these starter prompts with an AI coding assistant to build **your own original** app:
- **Requirements**: *"Help me define an MVP specification for an original desktop clipboard manager with a [describe your unique UI metaphor] interface."*
- **Architecture**: *"Design a modular architecture separating clipboard monitoring, SQLite storage, IPC, and UI for my original clipboard app."*
- **Database**: *"Propose a normalized SQLite schema for clipboard items, custom tags, and ordering without duplicating large blobs."*
- **Testing**: *"Write unit tests for clipboard deduplication, history-limit eviction, and search filtering."*
- **Security Review**: *"Audit my clipboard manager for accidental content logging, overly broad permissions, and unsafe IPC."*

---

## 7. Testing Checklist
- [ ] Text, multiline, URL, and image capture
- [ ] Duplicate detection & history limit enforcement
- [ ] Persistence across app restarts
- [ ] Search, filtering, and deletion
- [ ] Global shortcut toggle & focus restoration
- [ ] Privacy: no external network calls, no content in logs

---

## 8. Final Project Deliverables
- Original source code & `README.md`
- Architecture & installation docs
- Automated tests & manual QA report
- Screenshots/demo of your running app
- Open-source `LICENSE`
