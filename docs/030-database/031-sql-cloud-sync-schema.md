# Cloud Sync SQL Database Schema (PostgreSQL)

This document defines the proposed relational SQL tables for **WHATWASIT Cloud Backup & Cross-Device Sync**.

### Design Conventions
- **Dialect:** PostgreSQL 15+ (portable to MySQL/MariaDB with minor type adjustments; `pgvector` optional for AI semantic search).
- **Primary Keys:** Client-generated `UUID` (UUIDv7 recommended) so offline devices never collide.
- **Sync Columns:** Every synced table includes `version`, `created_at`, `updated_at`, `deleted_at` (soft-delete tombstone), and `last_modified_by_device_id`.
- **Delta Pulls:** A monotonic `sync_change_log.seq` allows devices to pull exact incremental changes since their last cursor.

---

## 1. Identity & Devices

```sql
CREATE TABLE users (
    id              UUID PRIMARY KEY,
    email           TEXT UNIQUE NOT NULL,
    display_name    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE devices (
    id              UUID PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_name     TEXT NOT NULL,
    platform        TEXT NOT NULL CHECK (platform IN ('ios', 'android', 'web', 'desktop')),
    app_version     TEXT,
    last_seen_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_devices_user_id ON devices(user_id);
```

---

## 2. Expandable Categories

Users are never restricted to fixed categories. Starter categories are seeded with `is_starter = TRUE`, and users can create unlimited custom categories (`is_starter = FALSE`).

```sql
CREATE TABLE categories (
    id                          UUID PRIMARY KEY,
    user_id                     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                        TEXT NOT NULL,
    normalized_name             TEXT NOT NULL, -- lowercase trimmed for deduplication
    icon                        TEXT,
    color                       TEXT,
    is_starter                  BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order                  INTEGER NOT NULL DEFAULT 0,
    version                     INTEGER NOT NULL DEFAULT 1,
    last_modified_by_device_id  UUID REFERENCES devices(id),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                  TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_categories_user_name_active
    ON categories(user_id, normalized_name)
    WHERE deleted_at IS NULL;

CREATE INDEX idx_categories_user_updated ON categories(user_id, updated_at);
```

---

## 3. Memories & Media Attachments

```sql
CREATE TABLE memories (
    id                          UUID PRIMARY KEY,
    user_id                     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id                 UUID REFERENCES categories(id) ON DELETE SET NULL,
    title                       TEXT NOT NULL,
    description                 TEXT,
    source_type                 TEXT NOT NULL CHECK (
                                    source_type IN (
                                        'screenshot', 'photo', 'link', 'text',
                                        'voice', 'manual', 'product', 'place'
                                    )
                                ),
    original_source             TEXT,          -- URL, app name ("TikTok"), or referrer
    ocr_text                    TEXT,          -- Extracted readable text from screenshots/photos
    personal_notes              TEXT,
    location_label              TEXT,
    location_lat                DOUBLE PRECISION,
    location_lng                DOUBLE PRECISION,
    price_amount                NUMERIC(12, 2),
    price_currency              CHAR(3),
    price_store_name            TEXT,
    last_viewed_at              TIMESTAMPTZ,
    version                     INTEGER NOT NULL DEFAULT 1,
    last_modified_by_device_id  UUID REFERENCES devices(id),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                  TIMESTAMPTZ
);

CREATE INDEX idx_memories_user_created ON memories(user_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_memories_user_category ON memories(user_id, category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_memories_user_updated ON memories(user_id, updated_at);

CREATE TABLE memory_media (
    id                          UUID PRIMARY KEY,
    user_id                     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    memory_id                   UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    media_type                  TEXT NOT NULL CHECK (media_type IN ('image', 'screenshot', 'audio', 'thumbnail')),
    mime_type                   TEXT NOT NULL,
    file_size_bytes             BIGINT NOT NULL,
    sha256_checksum             TEXT NOT NULL,
    storage_key                 TEXT NOT NULL, -- Object storage path (e.g., S3/R2 key)
    width                       INTEGER,
    height                      INTEGER,
    duration_ms                 INTEGER,       -- For voice notes
    version                     INTEGER NOT NULL DEFAULT 1,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                  TIMESTAMPTZ
);

CREATE INDEX idx_memory_media_memory_id ON memory_media(memory_id) WHERE deleted_at IS NULL;
```

---

## 4. Tags, Collections & Memory Connections

```sql
CREATE TABLE tags (
    id                          UUID PRIMARY KEY,
    user_id                     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                        TEXT NOT NULL,
    normalized_name             TEXT NOT NULL,
    version                     INTEGER NOT NULL DEFAULT 1,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                  TIMESTAMPTZ
);

CREATE UNIQUE INDEX uq_tags_user_name_active
    ON tags(user_id, normalized_name)
    WHERE deleted_at IS NULL;

CREATE TABLE memory_tags (
    memory_id                   UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    tag_id                      UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    user_id                     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                  TIMESTAMPTZ,
    PRIMARY KEY (memory_id, tag_id)
);

CREATE TABLE collections (
    id                          UUID PRIMARY KEY,
    user_id                     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                        TEXT NOT NULL,
    description                 TEXT,
    is_suggested                BOOLEAN NOT NULL DEFAULT FALSE,
    version                     INTEGER NOT NULL DEFAULT 1,
    last_modified_by_device_id  UUID REFERENCES devices(id),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                  TIMESTAMPTZ
);

CREATE INDEX idx_collections_user_updated ON collections(user_id, updated_at);

CREATE TABLE collection_memories (
    collection_id               UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    memory_id                   UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    user_id                     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sort_order                  INTEGER NOT NULL DEFAULT 0,
    added_at                    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                  TIMESTAMPTZ,
    PRIMARY KEY (collection_id, memory_id)
);

CREATE TABLE memory_connections (
    id                          UUID PRIMARY KEY,
    user_id                     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source_memory_id            UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    target_memory_id            UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
    reason                      TEXT,
    status                      TEXT NOT NULL CHECK (status IN ('suggested', 'confirmed', 'dismissed')),
    version                     INTEGER NOT NULL DEFAULT 1,
    last_modified_by_device_id  UUID REFERENCES devices(id),
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                  TIMESTAMPTZ,
    CONSTRAINT chk_no_self_connection CHECK (source_memory_id <> target_memory_id)
);

CREATE UNIQUE INDEX uq_memory_connections_pair
    ON memory_connections(user_id, source_memory_id, target_memory_id)
    WHERE deleted_at IS NULL;
```

---

## 5. Resurfacing Settings & Optional AI Embeddings

```sql
CREATE TABLE resurfacing_settings (
    user_id                         UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    enabled                         BOOLEAN NOT NULL DEFAULT TRUE,
    frequency                       TEXT NOT NULL DEFAULT 'weekly'
                                    CHECK (frequency IN ('daily', 'weekly', 'biweekly', 'off')),
    quiet_hours_start               TIME,
    quiet_hours_end                 TIME,
    include_unfinished_collections  BOOLEAN NOT NULL DEFAULT TRUE,
    version                         INTEGER NOT NULL DEFAULT 1,
    updated_at                      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Optional table for online AI semantic search ("Search by What You Remember")
-- Requires PostgreSQL pgvector extension: CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE memory_embeddings (
    memory_id       UUID PRIMARY KEY REFERENCES memories(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    model_name      TEXT NOT NULL,
    content_hash    TEXT NOT NULL,             -- Re-embed only when memory text/OCR changes
    embedding       VECTOR(1536) NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 6. Cloud Sync Control Tables

These tables power incremental delta sync and idempotent push batches across multiple devices.

```sql
-- Append-only change log per user for cursor-based GET /sync/pull
CREATE TABLE sync_change_log (
    seq             BIGSERIAL PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entity_type     TEXT NOT NULL CHECK (
                        entity_type IN (
                            'category', 'memory', 'memory_media', 'tag',
                            'memory_tag', 'collection', 'collection_memory',
                            'memory_connection', 'resurfacing_settings'
                        )
                    ),
    entity_id       UUID NOT NULL,
    operation       TEXT NOT NULL CHECK (operation IN ('upsert', 'delete')),
    entity_version  INTEGER NOT NULL,
    device_id       UUID REFERENCES devices(id),
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sync_change_log_user_seq ON sync_change_log(user_id, seq);

-- Tracks each device's last acknowledged pull cursor and push idempotency
CREATE TABLE sync_checkpoints (
    device_id           UUID PRIMARY KEY REFERENCES devices(id) ON DELETE CASCADE,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_pulled_seq     BIGINT NOT NULL DEFAULT 0,
    last_pushed_at      TIMESTAMPTZ,
    last_pulled_at      TIMESTAMPTZ,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sync_idempotency_keys (
    idempotency_key     UUID PRIMARY KEY,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_id           UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
    processed_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```
