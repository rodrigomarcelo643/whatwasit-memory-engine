# Documentation Formatting & Naming Guide (`zz-000`)

This guide defines the structure, naming convention, and Markdown formatting standards for all files in `docs/`.

---

## 1. Folder & File Numbering (`000` – `zz`)

Documents use a zero-padded numeric prefix so file explorers and Git views always sort them in logical reading order:

| Prefix Range | Folder | Purpose |
| --- | --- | --- |
| `000` | `000-overview/` | Index, vision, and full product concept |
| `010` | `010-planning/` | Roadmaps, MVP implementation plans, platform plans |
| `020` | `020-architecture/` | System architecture, pipelines, sync & conflict resolution |
| `030` | `030-database/` | TypeScript data models, Cloud SQL schema, Offline Local SQL schema |
| `040`–`990` | *(Future)* | Reserved for API specs (`040-api/`), UI/UX (`050-design/`), testing (`060-testing/`), etc. |
| `zz` | `zz-formatting/` | Meta-docs, formatting rules, and templates (always sorts last) |

### File Naming Rules
- Use **kebab-case** with a 3-digit prefix matching the parent folder's block:
  - Example: `010-planning/011-mvp-implementation-plan.md`
  - Meta/formatting files use `zz-000-...`: `zz-formatting/zz-000-doc-formatting-guide.md`
- Always add new documents to the master table in [000-index.md](../000-overview/000-index.md).

---

## 2. Markdown Style Conventions

1. **Single H1 (`#`)** at the top of every file matching the document title.
2. **Numbered H2 (`## 1. ...`)** for major sections, separated by `---` horizontal rules for scannability.
3. **Tables** for comparisons, feature matrices, and roadmaps (align header columns cleanly).
4. **Fenced Code Blocks** with explicit language tags:
   - `sql` for PostgreSQL / SQLite DDL
   - `ts` for TypeScript interfaces
   - `mermaid` for ER diagrams, flowcharts, and sequence diagrams
   - `text` for directory trees and ASCII pipelines
5. **Relative Links** between docs (`../030-database/031-sql-cloud-sync-schema.md`) so links work both locally and on GitHub/GitLab.

---

## 3. SQL Documentation Conventions

- Separate **Cloud Sync SQL** (`031-sql-cloud-sync-schema.md`) from **Offline Local SQL** (`032-sql-offline-local-schema.md`).
- Use `snake_case` for all SQL table and column names.
- Every synced table must include `version`, `created_at`, `updated_at`, and `deleted_at` (soft-delete tombstone).
- Document key indexes immediately beneath each `CREATE TABLE` statement.

---

## 4. New Document Template

```markdown
# <Document Title>

Brief 1–2 sentence summary of what this document covers and who it is for.

---

## 1. Context / Goals

- Bullet points describing scope and constraints.

---

## 2. Details

Add tables, diagrams, or specifications here.

---

## 3. Related Docs

- [000-index.md](../000-overview/000-index.md)
```
