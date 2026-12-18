# Offline Local SQL Database Schema (SQLite)

This document defines the proposed **local SQLite schema** for offline-first operation (usable via SQLite WASM / OPFS on web/PWA, or native SQLite on Android/iOS).

### Design Goals
- **100% Functional Offline:** Capture, browse, categorize, tag, search (including OCR text), and trigger local reminders with zero network access.
- **Sync-Ready Mirror:** Local domain tables mirror the cloud schema plus local-only columns (`sync_status`, `local_file_path`).
- **Dedicated Local Sync Tables:** `local_sync_state`, `sync_outbox`, `local_media_queue`, and `sync_conflicts` guarantee zero data loss across flaky connections.

---

## 1. Local Mirror Tables (Domain Data)

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE categories (
    id                          TEXT PRIMARY KEY, -- UUIDv7
    name                        TEXT NOT NULL,
    normalized_name             TEXT NOT NULL,
    icon                        TEXT,
    color                       TEXT,
    is_starter                  INTEGER NOT NULL DEFAULT 0, -- 0 = custom, 1 = starter
    sort_order                  INTEGER NOT NULL DEFAULT 0,
    version                     INTEGER NOT NULL DEFAULT 1,
    sync_status                 TEXT NOT NULL DEFAULT 'local'
                                CHECK (sync_status IN ('local', 'pending', 'synced', 'conflict')),
    created_at                  TEXT NOT NULL,    -- ISO 8601 UTC
    updated_at                  TEXT NOT NULL,
    deleted_at                  TEXT              -- Tombstone
);

CREATE INDEX idx_local_categories_active ON categories(normalized_name) WHERE deleted_at IS NULL;

CREATE TABLE memories (
    id                          TEXT PRIMARY KEY,
    category_id                 TEXT REFERENCES categories(id) ON DELETE SET NULL,
    title                       TEXT NOT NULL,
    description                 TEXT,
    source_type                 TEXT NOT NULL,
    original_source             TEXT,
    ocr_text                    TEXT,
    personal_notes              TEXT,
    location_label              TEXT,
    location_lat                REAL,
    location_lng                REAL,
    price_amount                REAL,
    price_currency              TEXT,
    price_store_name            TEXT,
    last_viewed_at              TEXT,
    version                     INTEGER NOT NULL DEFAULT 1,
    sync_status                 TEXT NOT NULL DEFAULT 'local'
                                CHECK (sync_status IN ('local', 'pending', 'synced', 'conflict')),
    created_at                  TEXT NOT NULL,
    updated_at                  TEXT NOT NULL,
    deleted_at                  TEXT
);

CREATE INDEX idx_local_memories_created ON memories(created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_local_memories_category ON memories(category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_local_memories_sync ON memories(sync_status);

CREATE TABLE memory_media (
    id                          TEXT PRIMARY KEY,
    memory_id                   TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    media_type                  TEXT NOT NULL,
    mime_type                   TEXT NOT NULL,
    file_size_bytes             INTEGER NOT NULL,
    sha256_checksum             TEXT NOT NULL,
    local_file_path             TEXT,             -- On-device path or OPFS handle key
    remote_storage_key          TEXT,             -- Populated after cloud upload
    width                       INTEGER,
    height                      INTEGER,
    duration_ms                 INTEGER,
    upload_status               TEXT NOT NULL DEFAULT 'local_only'
                                CHECK (upload_status IN ('local_only', 'queued', 'uploading', 'uploaded', 'failed')),
    version                     INTEGER NOT NULL DEFAULT 1,
    created_at                  TEXT NOT NULL,
    updated_at                  TEXT NOT NULL,
    deleted_at                  TEXT
);

CREATE INDEX idx_local_media_memory ON memory_media(memory_id) WHERE deleted_at IS NULL;

CREATE TABLE tags (
    id                          TEXT PRIMARY KEY,
    name                        TEXT NOT NULL,
    normalized_name             TEXT NOT NULL,
    version                     INTEGER NOT NULL DEFAULT 1,
    sync_status                 TEXT NOT NULL DEFAULT 'local',
    created_at                  TEXT NOT NULL,
    updated_at                  TEXT NOT NULL,
    deleted_at                  TEXT
);

CREATE TABLE memory_tags (
    memory_id                   TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    tag_id                      TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    sync_status                 TEXT NOT NULL DEFAULT 'local',
    created_at                  TEXT NOT NULL,
    deleted_at                  TEXT,
    PRIMARY KEY (memory_id, tag_id)
);

CREATE TABLE collections (
    id                          TEXT PRIMARY KEY,
    name                        TEXT NOT NULL,
    description                 TEXT,
    is_suggested                INTEGER NOT NULL DEFAULT 0,
    version                     INTEGER NOT NULL DEFAULT 1,
    sync_status                 TEXT NOT NULL DEFAULT 'local',
    created_at                  TEXT NOT NULL,
    updated_at                  TEXT NOT NULL,
    deleted_at                  TEXT
);

CREATE TABLE collection_memories (
    collection_id               TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    memory_id                   TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    sort_order                  INTEGER NOT NULL DEFAULT 0,
    sync_status                 TEXT NOT NULL DEFAULT 'local',
    added_at                    TEXT NOT NULL,
    deleted_at                  TEXT,
    PRIMARY KEY (collection_id, memory_id)
);

CREATE TABLE memory_connections (
    id                          TEXT PRIMARY KEY,
    source_memory_id            TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    target_memory_id            TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    reason                      TEXT,
    status                      TEXT NOT NULL CHECK (status IN ('suggested', 'confirmed', 'dismissed')),
    version                     INTEGER NOT NULL DEFAULT 1,
    sync_status                 TEXT NOT NULL DEFAULT 'local',
    created_at                  TEXT NOT NULL,
    updated_at                  TEXT NOT NULL,
    deleted_at                  TEXT
);
```

---

## 2. Offline Full-Text Search Index (FTS5)

Enables instant offline search across titles, descriptions, personal notes, OCR text, and original sources.

```sql
CREATE VIRTUAL TABLE memories_fts USING fts5(
    memory_id UNINDEXED,
    title,
    description,
    personal_notes,
    ocr_text,
    original_source,
    tags_text,
    category_name,
    tokenize = 'unicode61 remove_diacritics 2'
);
```

---

## 3. Local Sync Tables

These tables live **only on the device** and manage offline queueing, incremental sync cursors, media uploads, and conflict preservation.

```sql
-- Singleton table storing device identity and last pulled cloud cursor
CREATE TABLE local_sync_state (
    id                          INTEGER PRIMARY KEY CHECK (id = 1),
    device_id                   TEXT NOT NULL,
    user_id                     TEXT,             -- NULL while in local-only mode
    cloud_sync_enabled          INTEGER NOT NULL DEFAULT 0,
    wifi_only_media_sync        INTEGER NOT NULL DEFAULT 1,
    last_server_seq             INTEGER NOT NULL DEFAULT 0,
    last_successful_sync_at     TEXT,
    last_sync_error             TEXT
);

-- Durable queue of local mutations waiting to be pushed to the cloud
CREATE TABLE sync_outbox (
    id                          INTEGER PRIMARY KEY AUTOINCREMENT,
    idempotency_key             TEXT NOT NULL UNIQUE, -- UUID sent to server to prevent duplicate writes
    entity_type                 TEXT NOT NULL CHECK (
                                    entity_type IN (
                                        'category', 'memory', 'memory_media', 'tag',
                                        'memory_tag', 'collection', 'collection_memory',
                                        'memory_connection', 'resurfacing_settings'
                                    )
                                ),
    entity_id                   TEXT NOT NULL,
    operation                   TEXT NOT NULL CHECK (operation IN ('upsert', 'delete')),
    payload_json                TEXT NOT NULL,    -- Snapshot of changed record fields
    base_version                INTEGER NOT NULL, -- Version before this edit (for conflict detection)
    status                      TEXT NOT NULL DEFAULT 'pending'
                                CHECK (status IN ('pending', 'in_flight', 'failed', 'synced')),
    retry_count                 INTEGER NOT NULL DEFAULT 0,
    next_retry_at               TEXT,
    last_error                  TEXT,
    created_at                  TEXT NOT NULL
);

CREATE INDEX idx_sync_outbox_pending ON sync_outbox(status, next_retry_at, id);

-- Tracks binary screenshot/photo/voice uploads & downloads independently from JSON sync
CREATE TABLE local_media_queue (
    id                          INTEGER PRIMARY KEY AUTOINCREMENT,
    media_id                    TEXT NOT NULL REFERENCES memory_media(id) ON DELETE CASCADE,
    direction                   TEXT NOT NULL CHECK (direction IN ('upload', 'download')),
    status                      TEXT NOT NULL DEFAULT 'pending'
                                CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
    bytes_transferred           INTEGER NOT NULL DEFAULT 0,
    retry_count                 INTEGER NOT NULL DEFAULT 0,
    next_retry_at               TEXT,
    last_error                  TEXT,
    created_at                  TEXT NOT NULL,
    updated_at                  TEXT NOT NULL
);

CREATE INDEX idx_local_media_queue_status ON local_media_queue(status, next_retry_at);

-- Preserves conflicting versions (e.g., personal_notes edited on two devices offline)
CREATE TABLE sync_conflicts (
    id                          TEXT PRIMARY KEY,
    entity_type                 TEXT NOT NULL,
    entity_id                   TEXT NOT NULL,
    local_payload_json          TEXT NOT NULL,
    remote_payload_json         TEXT NOT NULL,
    resolution_status           TEXT NOT NULL DEFAULT 'unresolved'
                                CHECK (resolution_status IN ('unresolved', 'kept_local', 'kept_remote', 'merged')),
    detected_at                 TEXT NOT NULL,
    resolved_at                 TEXT
);
```

---

## 4. Local Resurfacing & Reminder Tables

Supports offline local reminders without requiring push servers.

```sql
CREATE TABLE local_resurfacing_settings (
    id                              INTEGER PRIMARY KEY CHECK (id = 1),
    enabled                         INTEGER NOT NULL DEFAULT 1,
    frequency                       TEXT NOT NULL DEFAULT 'weekly'
                                    CHECK (frequency IN ('daily', 'weekly', 'biweekly', 'off')),
    quiet_hours_start               TEXT,         -- e.g., "22:00"
    quiet_hours_end                 TEXT,         -- e.g., "08:00"
    include_unfinished_collections  INTEGER NOT NULL DEFAULT 1,
    version                         INTEGER NOT NULL DEFAULT 1,
    updated_at                      TEXT NOT NULL
);

CREATE TABLE local_reminders (
    id                          TEXT PRIMARY KEY,
    memory_id                   TEXT REFERENCES memories(id) ON DELETE CASCADE,
    collection_id               TEXT REFERENCES collections(id) ON DELETE CASCADE,
    prompt_text                 TEXT NOT NULL,    -- e.g., "You saved this 20 days ago."
    scheduled_for               TEXT NOT NULL,
    status                      TEXT NOT NULL DEFAULT 'scheduled'
                                CHECK (status IN ('scheduled', 'shown', 'dismissed', 'snoozed')),
    created_at                  TEXT NOT NULL
);

CREATE INDEX idx_local_reminders_due ON local_reminders(status, scheduled_for);
```
