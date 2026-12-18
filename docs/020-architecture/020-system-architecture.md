# System Architecture & Offline-First Design

This document outlines the technical architecture for **WHATWASIT**, grounded in the current Vue 3 + Vite + TypeScript workspace and designed for mobile-first, offline-first operation.

---

## 1. Frontend Application Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| UI Framework | Vue 3 (`<script setup>`) | Reactive, component-based mobile-first UI |
| Language | TypeScript | End-to-end type safety across models, stores, and views |
| Routing | Vue Router | View navigation (Library, Capture, Search, Collections, Memory Detail) |
| Styling | Tailwind CSS v4 | Utility-first responsive mobile layouts |
| Icons | Lucide Vue (`lucide-vue-next`) | Consistent, lightweight UI and expandable category icons |
| Motion | Framer Motion | Smooth capture sheets, transitions, and resurfacing cards |
| Build Tool | Vite | Fast dev server and production bundling |
| Testing | Vitest + Playwright | Unit testing for logic/components and E2E user flows |
| Code Quality | Oxlint, ESLint, Prettier | Automated linting and consistent formatting |

---

## 2. Offline-First Architecture

WHATWASIT treats the local device as the primary source of truth so capturing and retrieving memories never blocks on network availability.

### Core Principles
1. **Local-First Writes:** Capturing a memory (text, link, photo, voice note) writes immediately to local storage (SQLite WASM / OPFS on web/PWA, or native SQLite + local file storage on mobile).
2. **Graceful Degradation:** Local keyword, tag, category, date, and OCR-text search work 100% offline. Semantic/AI search enhances results when online or when a lightweight local index is available.
3. **Deferred Sync & Backup:** Cloud backup and cross-device sync operate asynchronously via a local outbox queue once connectivity returns. See [021-sync-and-conflict-resolution.md](./021-sync-and-conflict-resolution.md).
4. **Local Reminders:** Resurfacing checks and scheduled reminders evaluate locally on-device.

---

## 3. Feature Pipelines

### Capture & Enrichment Pipeline

```text
Input (Screenshot / Photo / Link / Text / Voice / Manual)
   │
   ▼
Immediate Local Save (local SQLite + sync_outbox)
   │
   ├─► OCR Extraction (images & screenshots)
   ├─► Metadata Extraction (URLs, timestamps, optional location/price)
   ├─► Expandable Category & Title Suggestion
   └─► Related Memory / Collection Matching
   │
   ▼
User Confirmation (edit or accept) ──► Indexed in local FTS5 & queued for sync
```

### Search Pipeline ("Search by What You Remember")

1. **Query Parsing:** Extract intent hints such as relative dates (*"last week"*), media types (*"screenshot"*), categories (*"restaurant"*, *"shoes"*), and descriptive phrases.
2. **Local Index Match (Offline + Online):** Match via local FTS5 index across title, description, personal notes, OCR text, tags, category, and date range.
3. **Semantic Ranking (Online / Optional AI):** Re-rank or expand recall using cloud vector embeddings (`memory_embeddings`) for fuzzy, descriptive queries where exact keywords do not match.

---

## 4. Planned `src/` Module Organization

```text
src/
├── assets/          # Logos, icons, global CSS
├── components/      # Shared UI primitives (cards, sheets, badges, search bar)
├── features/
│   ├── capture/     # Universal capture flows, OCR helpers, suggestion UI
│   ├── library/     # Memory feed, detail view, expandable category filters
│   ├── search/      # Natural-language & keyword search UI and query engine
│   ├── collections/ # Manual & suggested collections
│   ├── connections/ # Related memory graph & suggestions
│   └── resurfacing/ # Rediscovery cards & frequency settings
├── services/
│   ├── db/          # Local SQLite / IndexedDB repositories & migrations
│   ├── sync/        # Outbox processor, delta puller, media uploader
│   ├── ocr/         # On-device / hybrid OCR adapter
│   └── ai/          # Optional semantic search & suggestion adapter
├── types/           # Core TypeScript interfaces (Memory, Category, Collection, etc.)
└── router/          # Vue Router route definitions
```
