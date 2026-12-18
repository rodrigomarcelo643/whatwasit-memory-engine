# WHATWASIT Documentation Index

Welcome to the **WHATWASIT** project documentation. Docs are organized into numbered folders (`000`–`030`) by domain, with `zz-formatting/` reserved at the bottom for documentation standards and templates.

---

## Folder Map

| Folder | Document | Description |
| --- | --- | --- |
| `000-overview/` | [000-index.md](./000-index.md) | Master documentation index (this file) |
| `000-overview/` | [001-product-concept.md](./001-product-concept.md) | Full app concept, problem statement, core features (A–G), and expandable categories |
| `010-planning/` | [010-roadmap.md](../010-planning/010-roadmap.md) | Phased product roadmap from Offline MVP to Cloud Sync & AI Search |
| `010-planning/` | [011-mvp-implementation-plan.md](../010-planning/011-mvp-implementation-plan.md) | Actionable MVP build plan, views, milestones, and verification checklist |
| `010-planning/` | [012-platform-capture-plan.md](../010-planning/012-platform-capture-plan.md) | Capture strategy across Web/PWA, Android, and iOS (platform limits & permissions) |
| `020-architecture/` | [020-system-architecture.md](../020-architecture/020-system-architecture.md) | Frontend stack, offline-first principles, capture/search pipelines, and `src/` layout |
| `020-architecture/` | [021-sync-and-conflict-resolution.md](../020-architecture/021-sync-and-conflict-resolution.md) | Local-to-cloud sync protocol, outbox queue, tombstones, and conflict resolution |
| `030-database/` | [030-data-model.md](../030-database/030-data-model.md) | Domain TypeScript interfaces and entity relationships |
| `030-database/` | [031-sql-cloud-sync-schema.md](../030-database/031-sql-cloud-sync-schema.md) | Cloud relational SQL schema (PostgreSQL) with sync metadata & change logs |
| `030-database/` | [032-sql-offline-local-schema.md](../030-database/032-sql-offline-local-schema.md) | Offline local SQLite schema, FTS5 search index, and local sync queue tables |
| `zz-formatting/` | [zz-000-doc-formatting-guide.md](../zz-formatting/zz-000-doc-formatting-guide.md) | Naming rules (`000` / `zz`), Markdown formatting standards, and document templates |

---

## Quick Reading Order

1. Start with [001-product-concept.md](./001-product-concept.md) for the product vision.
2. Review [010-roadmap.md](../010-planning/010-roadmap.md) and [011-mvp-implementation-plan.md](../010-planning/011-mvp-implementation-plan.md) for execution phases.
3. Inspect [020-system-architecture.md](../020-architecture/020-system-architecture.md) and the SQL schemas in `030-database/` before writing storage or sync code.
4. Follow [zz-000-doc-formatting-guide.md](../zz-formatting/zz-000-doc-formatting-guide.md) when adding new docs.
