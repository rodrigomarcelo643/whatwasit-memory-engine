# Product Roadmap

This roadmap breaks **WHATWASIT** into incremental, shippable phases—starting with a rock-solid offline-first foundation before layering on OCR, AI semantic search, and multi-device cloud sync.

---

## Phase Overview

| Phase | Name | Focus | Status |
| --- | --- | --- | --- |
| **Phase 1** | Offline-First Core MVP | Local capture, Memory Library, expandable categories, tags, collections, local keyword search | Planned |
| **Phase 2** | Smart Capture & OCR | Image/screenshot OCR, auto-suggested title/category, voice notes, URL metadata extraction | Planned |
| **Phase 3** | Recall, Connections & Resurfacing | Fuzzy "Search by What You Remember", related memory suggestions, user-controlled resurfacing | Planned |
| **Phase 4** | Cloud Backup & Cross-Device Sync | User accounts, cloud SQL backend, outbox/delta sync, media blob sync, conflict resolution | Planned |
| **Phase 5** | Native Mobile Capture Polish | iOS Share Sheet & Photos import, optional Android screenshot monitoring, local push reminders | Planned |

---

## Phase Details

### Phase 1 — Offline-First Core MVP
- Mobile-first Vue 3 shell with bottom navigation (Library, Capture, Search, Collections).
- Local-first database layer with full offline CRUD for memories, expandable categories, tags, and collections.
- Quick Capture sheet for text, links, photos/screenshots, price, location, and personal notes.
- Offline keyword, tag, category, and date-range search.
- Starter categories seeded on first launch with full support for creating/renaming/archiving custom categories.

### Phase 2 — Smart Capture & OCR
- On-device or hybrid OCR text extraction from screenshots and camera photos.
- Auto-title and category suggestion flow with one-tap confirmation.
- Voice note recording and playback (with optional transcription when online).
- Link preview metadata (title, domain, favicon/thumbnail).

### Phase 3 — Recall, Connections & Resurfacing
- Natural-language query parsing (relative dates like *"last week"*, media types like *"screenshot"*, price/place cues).
- Optional AI semantic search via embeddings when online.
- Automatic Memory Connection suggestions (grouping related saves such as product research).
- Configurable Memory Resurfacing engine with quiet hours and frequency controls.

### Phase 4 — Cloud Backup & Cross-Device Sync
- Optional account sign-in (app remains usable locally without an account).
- Cloud SQL persistence and object storage for media attachments.
- Incremental sync engine (`sync_outbox` push + cursor-based delta pull + tombstone propagation).
- Graceful conflict handling with user-visible resolution only when needed.

### Phase 5 — Native Mobile Capture Polish
- Capacitor / native bridge (or native companion extensions) for:
  - **iOS:** Share Sheet extension + authorized Photos library screenshot importer.
  - **Android:** Share intent + opt-in screenshot detection with explicit permissions.
- Offline local notification reminders for resurfacing prompts.
