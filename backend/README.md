# WHATWASIT? (Unsa Gani To?) — Pure PHP REST API (XAMPP)

Zero-framework Pure PHP 8+ backend designed to run directly inside `C:\xampp\htdocs\whatwasit-app\backend` with Apache + MySQL/MariaDB.

## Quick Setup (XAMPP)
1. Start **Apache** and **MySQL** in the XAMPP Control Panel.
2. Import the database schema from `database/001_schema.sql` (and optionally `database/002_seed.sql`) via phpMyAdmin or MySQL CLI.
3. Verify the API is live:
   - `GET http://localhost/whatwasit-app/backend/api/health`
4. Demo account (when `002_seed.sql` is imported):
   - **Email:** `demo@whatwasit.app`
   - **Password:** `WhatWasIT!2026`

## Authentication
All protected endpoints require a Bearer token returned by `/api/auth/login` or `/api/auth/register`:
```http
Authorization: Bearer <token>
```

## Endpoint Reference

### Health
- `GET /api/health` — Checks PHP & MySQL connectivity

### Auth
- `POST /api/auth/register` — Create account + 8 starter Vault Spaces (default Free 250 MB plan, Cloud Sync OFF)
- `POST /api/auth/login` — Sign in & issue 30-day Bearer token
- `POST /api/auth/logout` — Revoke current Bearer token
- `GET /api/auth/me` — Get current user profile & cloud usage
- `POST /api/auth/change-password` — Change password
- `POST /api/auth/forgot-password` — Request 6-digit OTP code
- `POST /api/auth/reset-password` — Reset password using email + 6-digit OTP

### Profile & Cloud Plan
- `PUT /api/profile` — Update display name, bio, avatar (base64 or URL), primary device, resurfacing frequency, or toggle `isSyncEnabled`
- `PUT /api/plan` — Switch cloud plan (`free` 250 MB / `plus` 5 GB ₱129/mo / `max` 20 GB ₱299/mo)

### Vault Spaces
- `GET /api/spaces` — List all Vault Spaces with memory counts
- `POST /api/spaces` — Create a custom Vault Space
- `PUT /api/spaces/{id}` — Rename a Vault Space
- `DELETE /api/spaces/{id}` — Delete a Vault Space (reassigns memories to another Space first)

### Memories & Recall Search
- `GET /api/memories?space=&time=today|week|month|all&q=` — List or recall memories
- `GET /api/memories/recall?q=...` — Alias for keyword recall search
- `POST /api/memories` — Create memory (supports base64 image upload to `backend/uploads/`, platform source, flexible `detailKind`/`price`, tags, and cloud quota check)
- `PUT /api/memories/{id}` — Update memory & tags
- `DELETE /api/memories/{id}` — Soft-delete memory

### Collections
- `GET /api/collections` — List collections with linked `memoryIds`
- `POST /api/collections` — Create collection
- `PUT /api/collections/{id}` — Rename/update description or accept suggested collection (`acceptSuggested: true`)
- `DELETE /api/collections/{id}` — Delete collection
- `POST /api/collections/{id}/memories` — Link a memory (`{ "memoryId": 1 }`)
- `DELETE /api/collections/{id}/memories/{memoryId}` — Unlink a memory

### Connections (Manual Threads)
- `GET /api/connections` — List manual connection threads
- `POST /api/connections` — Create thread (`{ "title": "...", "reason": "...", "memoryIds": [1, 2] }`)
- `DELETE /api/connections/{id}` — Delete thread

### Resurfacing
- `GET /api/resurfacing` — List active, snoozed, and dismissed prompts
- `POST /api/resurfacing/{id}/snooze` — Snooze prompt
- `POST /api/resurfacing/{id}/dismiss` — Dismiss prompt
- `POST /api/resurfacing/{id}/restore` — Restore prompt

### Memory Books (Per-Space Portfolio Compilation)
- `GET /api/books/{spaceId}` — Get saved cover & sequence settings for a Space's book
- `PUT /api/books/{spaceId}` — Save cover title, subtitle, author, `sequenceOrder`, `customOrderIds`, and `excludedIds`

### Offline-First Sync
- `GET /api/sync/pull?since=ISO8601` — Pull updated spaces, memories, and soft-deleted IDs
- `POST /api/sync/push` — Upsert offline memories by `clientUid` (enforces `cloud_quota_mb`)
