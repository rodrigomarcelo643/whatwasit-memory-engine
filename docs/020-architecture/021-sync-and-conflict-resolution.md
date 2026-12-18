# Sync & Conflict Resolution Design

WHATWASIT works fully offline first, and optionally syncs across devices when the user enables cloud backup. This document describes how the local SQLite database ([032-sql-offline-local-schema.md](../030-database/032-sql-offline-local-schema.md)) synchronizes with the cloud SQL database ([031-sql-cloud-sync-schema.md](../030-database/031-sql-cloud-sync-schema.md)).

---

## 1. Sync Strategy Overview

WHATWASIT uses a **Local-First Outbox + Cursor-Based Delta Pull** model:

1. **Client-Generated UUIDs (UUIDv7):** Every record (`memories`, `categories`, `collections`, etc.) gets a globally unique ID on the device immediately—no server round-trip required.
2. **Soft Deletes (Tombstones):** Deleting a record sets `deleted_at` instead of hard-deleting immediately, ensuring deletions propagate cleanly to other devices.
3. **Monotonic Versions & Timestamps:** Each synced row tracks `version` (integer) and `updated_at` (UTC ISO timestamp) plus `last_modified_by_device_id`.
4. **Decoupled Media Sync:** Metadata syncs quickly as JSON; binary files (screenshots, photos, voice notes) upload/download asynchronously via `local_media_queue` and signed object-storage URLs.

---

## 2. Sync Flow Diagram

```mermaid
sequenceDiagram
    participant UI as Vue App (Offline/Online)
    participant LocalDB as Local SQLite + sync_outbox
    participant SyncWorker as Background Sync Worker
    participant CloudAPI as Cloud Sync API + SQL DB
    participant ObjStore as Object Storage (S3/R2)

    UI->>LocalDB: Write Memory + Enqueue sync_outbox row
    Note over UI,LocalDB: Instant offline save (< 50ms)

    alt Device is Online
        SyncWorker->>LocalDB: Read pending sync_outbox & local_media_queue
        SyncWorker->>ObjStore: Upload pending media blobs (chunked/resumable)
        ObjStore-->>SyncWorker: Media remote_key + checksum
        SyncWorker->>CloudAPI: POST /sync/push (idempotent batch)
        CloudAPI-->>SyncWorker: Accepted versions + server_seq + conflicts
        SyncWorker->>LocalDB: Mark outbox rows synced & store any conflicts
        SyncWorker->>CloudAPI: GET /sync/pull?cursor=last_server_seq
        CloudAPI-->>SyncWorker: Delta rows + tombstones + new_cursor
        SyncWorker->>LocalDB: Apply deltas & update local_sync_state.last_server_seq
    end
```

---

## 3. Conflict Resolution Rules

Conflicts happen when two devices edit the same record while offline before syncing.

| Data Type | Resolution Strategy | Rationale |
| --- | --- | --- |
| **Tags & Collection Memberships** | **Set Union (Add-Wins)** | Adding a tag on phone + adding another on tablet preserves both. |
| **Memory Metadata** (`title`, `category_id`, `price`, `location`) | **Last-Write-Wins (LWW)** by `updated_at` (tie-break by `device_id`) | Simple, predictable for single-user multi-device edits. |
| **Personal Notes** (`personal_notes`) | **LWW + Conflict Copy** saved in `sync_conflicts` if both sides changed non-trivially | Never silently lose a user's written note. |
| **Delete vs. Edit** | **Edit Wins** if `edit.updated_at > delete.deleted_at`, otherwise **Delete Wins** | Prevents accidental resurrection of intentionally deleted items. |
| **Expandable Categories** | **Name-deduplicated merge** (if two devices create the same custom category offline, merge references cleanly) | Keeps custom category lists tidy. |

---

## 4. Retry & Backoff Policy

- Outbox mutations carry an `idempotency_key` so retries never duplicate rows on the server.
- Failed push attempts increment `retry_count` and set `next_retry_at` using exponential backoff (`5s → 15s → 60s → 5m → 15m`).
- Media uploads only run on Wi-Fi by default if the user enables *"Sync media on Wi-Fi only"*.
