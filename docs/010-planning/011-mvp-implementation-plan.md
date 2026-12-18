# MVP Implementation Plan

This document outlines the concrete engineering milestones for **Phase 1 (Offline-First Core MVP)** in the current Vue 3 + Vite + TypeScript workspace.

---

## 1. Core User Flows (MVP)

1. **Zero-Friction Capture:** Open app → tap `+` → drop a screenshot, photo, link, or note → accept or adjust suggested category → save locally in `< 300ms`.
2. **Browse & Organize:** Scroll Memory Library → filter by expandable category, tag, or source type → open Memory Detail to edit notes, price, location, or add to a Collection.
3. **Instant Offline Search:** Type a keyword, tag, category, or timeframe → immediately filter local memories and OCR text.
4. **Collections:** Create/manage personal collections (e.g., *Things I Want to Buy*, *Places to Visit*) and assign memories to multiple collections.
5. **Expandable Categories:** Pick from starter categories or type a brand-new category inline without leaving the capture flow.

---

## 2. Engineering Milestones

### Milestone 1: Foundation & App Shell
- [ ] Configure Tailwind CSS v4 design tokens (mobile-first spacing, typography, light/dark surfaces) and Lucide Vue (`lucide-vue-next`) icons.
- [ ] Set up Vue Router routes: `/`, `/capture`, `/search`, `/collections`, `/memory/:id`, `/settings`.
- [ ] Build responsive mobile bottom navigation bar and desktop/tablet adaptive shell.
- [ ] Define core TypeScript types in `src/types/` matching [030-data-model.md](../030-database/030-data-model.md).

### Milestone 2: Local Storage & Sync-Ready Repository Layer
- [ ] Implement local repository abstraction (`MemoryRepository`, `CategoryRepository`, `CollectionRepository`).
- [ ] Back repositories with local SQLite (e.g., SQLite WASM / Capacitor SQLite) or IndexedDB mirror following [032-sql-offline-local-schema.md](../030-database/032-sql-offline-local-schema.md).
- [ ] Seed `STARTER_CATEGORIES` on initial app boot with `isStarter = true`.
- [ ] Record mutations in `sync_outbox` from day one so cloud sync can be enabled cleanly in Phase 4.

### Milestone 3: Universal Capture & Memory Library
- [ ] Build Quick Capture sheet supporting text, link, image/screenshot upload, price, location, and notes.
- [ ] Add inline "Create new category" flow so categories are never capped.
- [ ] Build Memory Card and Memory Detail views with edit and soft-delete (tombstone) support.

### Milestone 4: Search & Collections
- [ ] Implement offline search across title, description, notes, OCR text, tags, and categories.
- [ ] Add relative date filter chips (*Today*, *Last 7 days*, *Last 30 days*).
- [ ] Build Collections list, Collection detail view, and memory-to-collection assignment.

### Milestone 5: Testing & Quality Gates
- [ ] Unit tests (Vitest) for repositories, category expansion, search query parsing, and outbox enqueueing.
- [ ] End-to-end tests (Playwright) covering capture → search → edit → collection assignment → offline reload persistence.
- [ ] Verify `pnpm type-check`, `pnpm lint`, `pnpm test:unit`, and `pnpm build` pass cleanly.
