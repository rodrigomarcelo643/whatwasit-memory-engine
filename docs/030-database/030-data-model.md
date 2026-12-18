# Domain Data Model

This document defines the core TypeScript domain entities for **WHATWASIT**. For relational SQL table definitions, see:
- **Cloud Sync SQL Schema:** [031-sql-cloud-sync-schema.md](./031-sql-cloud-sync-schema.md)
- **Offline Local SQL Schema:** [032-sql-offline-local-schema.md](./032-sql-offline-local-schema.md)

---

## 1. Expandable Categories

Categories are **not limited to a fixed list**. Starter presets are seeded for zero-friction onboarding and auto-suggestions, while users (or dynamic app suggestions) can add, rename, or archive custom categories at any time.

```ts
export const STARTER_CATEGORIES = [
  'Shopping',
  'Places',
  'Learning',
  'Food',
  'Ideas',
  'Entertainment',
  'Important Information',
  'Personal',
] as const

export interface Category {
  id: string
  name: string
  isStarter: boolean           // true for built-in presets, false for user-created/expanded categories
  icon?: string
  color?: string
  createdAt: string
  updatedAt: string
  deletedAt?: string | null    // Soft-delete tombstone for sync
}
```

---

## 2. Capture Source Types

```ts
export type CaptureSourceType =
  | 'screenshot'
  | 'photo'
  | 'link'
  | 'text'
  | 'voice'
  | 'manual'
  | 'product'
  | 'place'
```

---

## 3. Core Entities

### `Memory`

Every saved item in the Memory Library is stored as a `Memory`.

```ts
export interface MemoryPrice {
  amount: number
  currency: string
  storeName?: string
}

export interface MemoryLocation {
  label: string
  latitude?: number
  longitude?: number
}

export interface Memory {
  id: string
  title: string
  description?: string
  sourceType: CaptureSourceType
  originalSource?: string      // URL, app name (e.g., "TikTok"), or referrer
  mediaUri?: string            // Local image, screenshot, or audio reference
  ocrText?: string             // Extracted text from screenshots/photos
  categoryId?: string          // References an expandable Category (starter or custom)
  tags: string[]
  personalNotes?: string
  location?: MemoryLocation
  price?: MemoryPrice
  collectionIds: string[]
  relatedMemoryIds: string[]
  createdAt: string            // ISO 8601 timestamp
  updatedAt: string            // ISO 8601 timestamp
  lastViewedAt?: string        // Used for resurfacing prompts
  deletedAt?: string | null    // Soft-delete tombstone
  version: number              // Monotonic revision for sync
  syncStatus: 'local' | 'pending' | 'synced' | 'conflict'
}
```

### `Collection`

Groups related memories manually or via app suggestions.

```ts
export interface Collection {
  id: string
  name: string
  description?: string
  isSuggested: boolean
  memoryIds: string[]
  createdAt: string
  updatedAt: string
  deletedAt?: string | null
  version: number
}
```

### `MemoryConnection`

Represents an explicit or suggested link between two memories (e.g., laptop screenshot ↔ product link ↔ store price ↔ personal note).

```ts
export interface MemoryConnection {
  id: string
  sourceMemoryId: string
  targetMemoryId: string
  reason?: string              // e.g., "Shared topic: laptop research"
  status: 'suggested' | 'confirmed' | 'dismissed'
  createdAt: string
  updatedAt: string
  deletedAt?: string | null
  version: number
}
```

### `ResurfacingSettings`

Controls when and how frequently resurfacing prompts appear.

```ts
export interface ResurfacingSettings {
  enabled: boolean
  frequency: 'daily' | 'weekly' | 'biweekly' | 'off'
  quietHoursStart?: string     // e.g., "22:00"
  quietHoursEnd?: string       // e.g., "08:00"
  includeUnfinishedCollections: boolean
}
```

---

## 4. Entity Relationships

```mermaid
erDiagram
    CATEGORY ||--o{ MEMORY : "categorizes"
    MEMORY ||--o{ MEMORY_MEDIA : "attaches"
    MEMORY ||--o{ MEMORY_CONNECTION : "connects"
    COLLECTION }o--o{ MEMORY : "groups"
    TAG }o--o{ MEMORY : "labels"
    CATEGORY {
        string id PK
        string name
        boolean isStarter
    }
    MEMORY {
        string id PK
        string title
        string sourceType
        string categoryId FK
        string ocrText
        string createdAt
        int version
        string syncStatus
    }
    MEMORY_MEDIA {
        string id PK
        string memoryId FK
        string mediaType
        string storageKey
    }
    TAG {
        string id PK
        string name
    }
    COLLECTION {
        string id PK
        string name
        boolean isSuggested
    }
    MEMORY_CONNECTION {
        string id PK
        string sourceMemoryId FK
        string targetMemoryId FK
        string status
    }
```
