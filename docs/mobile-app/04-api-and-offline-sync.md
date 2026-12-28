# 04 — Backend API v1 & Offline-First Sync Architecture

The mobile app connects directly to the existing **Pure PHP 8+ REST API** at `/backend/api/v1` — identical to `src/services/api.ts`.

---

## 1. Environment & Base URL Configuration

Store in mobile `.env` (`EXPO_PUBLIC_*`):

```env
EXPO_PUBLIC_API_ORIGIN=https://your-domain.com
EXPO_PUBLIC_API_BASE_URL=https://your-domain.com/whatwasit-app/backend/api/v1
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=...
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...
```

> **Local Development Note:** On an Android Emulator, `localhost` points to the emulator itself — use `http://10.0.2.2/whatwasit-app/backend/api/v1` (or your LAN IP `http://192.168.x.x/...` for a physical phone via Expo Go).

### Media URL Resolution
Port `resolveMediaUrl(url)` from `src/services/api.ts`:
- Absolute URLs (`http://`, `https://`, `file://`, `data:`) pass through unchanged.
- Relative backend paths (`/whatwasit-app/backend/uploads/...`) are prefixed with `EXPO_PUBLIC_API_ORIGIN`.

---

## 2. Authentication & Secure Storage

- Store Bearer token in **`expo-secure-store`** under key `whatwasit_auth_token`.
- Attach `Authorization: Bearer <token>` on all authenticated requests.
- On `401 Unauthorized`, clear `whatwasit_auth_token` and route back to `/(auth)/login` (unless Guest Mode is active).
- If the network is unreachable (`fetch` throws or returns non-JSON), **never crash or block the user** — keep all local features usable and show a friendly toast.

---

## 3. Complete User-Side API v1 Endpoint Reference

### Auth & Verification
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service health check |
| `POST` | `/auth/register` | Register account & trigger 6-digit email verification |
| `POST` | `/auth/verify-email` | Verify 6-digit OTP and receive Bearer token |
| `POST` | `/auth/resend-verification` | Resend 6-digit verification code (60s UI cooldown) |
| `POST` | `/auth/google` | Sign in or complete signup with Google OAuth |
| `POST` | `/auth/login` | Email + password login |
| `POST` | `/auth/logout` | Revoke current device session |
| `GET` | `/auth/me` | Fetch authenticated user profile & plan quota |
| `POST` | `/auth/change-password` | Change password |
| `POST` | `/auth/forgot-password` | Request 6-digit reset OTP |
| `POST` | `/auth/reset-password` | Reset password with OTP |

### Profile, Plan & Vault Lock
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `PUT` | `/profile` | Update display name, bio, avatar, device, resurfacing, sync toggle |
| `PUT` | `/plan` | Activate `free`, `plus`, or `max` plan |
| `PUT` | `/profile/vault-lock` | Enable/disable or change Vault Lock password |
| `POST` | `/profile/vault-lock/verify` | Verify Vault Lock password |

### Spaces & Memories
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/spaces` | List user spaces |
| `POST` | `/spaces` | Create new space |
| `PUT` | `/spaces/:id` | Rename space |
| `DELETE` | `/spaces/:id` | Delete space & reassign memories |
| `GET` | `/memories` | List memories (`?space=&time=&q=`) |
| `POST` | `/memories` | Create & upload memory (returns updated `cloudUsedMb`) |
| `PUT` | `/memories/:id` | Update memory metadata/image |
| `DELETE` | `/memories/:id` | Soft-delete memory & reclaim cloud quota |

### Collections, Connections, Resurfacing & Books
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` / `POST` | `/collections` | List / create collections |
| `POST` | `/collections/:id/toggle-memory` | Add/remove memory in collection |
| `POST` | `/collections/:id/accept` | Accept smart suggested collection |
| `DELETE` | `/collections/:id` | Delete collection |
| `GET` / `POST` / `DELETE` | `/connections` (`/:id`) | List, create, delete memory connections |
| `GET` | `/resurfacing` | Fetch resurfacing prompts & frequency |
| `POST` | `/resurfacing/:id/(snooze\|dismiss\|restore)` | Update resurfacing prompt state |
| `GET` / `PUT` | `/books/:spaceId` | Load or save Memory Book config & custom ordering |

### Offline-First Sync, Vault AI & Private Sharing
| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/sync/pull?since=...` | Pull delta spaces, memories, and deleted IDs |
| `POST` | `/sync/push` | Push locally queued memories (returns `synced` & `skippedQuota`) |
| `POST` | `/ai/orchestrate` | Cloud Smart AI Orchestrator (Vault Plus / Max) |
| `GET` | `/share/users?q=...` | Search verified members to share a cloud memory with |
| `GET` | `/share/memory/:id/recipients` | List current recipients of a memory |
| `POST` | `/share/memory/:id` | Privately share cloud memory with `recipientUserId` + optional `note` |
| `DELETE` | `/share/memory/:id/:recipientUserId` | Revoke share access for a recipient |
| `GET` | `/share/incoming` | Fetch memories shared **with** the user (`Shared with Me` tab) |
| `GET` | `/share/outgoing` | Fetch memories shared **by** the user (`Shared by You` tab) |

---

## 4. Offline-First Sync Strategy (`expo-sqlite`)

1. **Write Local First:** Every capture or edit writes immediately to local SQLite (`memories`, `spaces`, `pending_sync_queue`) and saves compressed images into `FileSystem.documentDirectory + 'vault/'`.
2. **Instant UI Update:** The Memory Feed, Library, and Recall views read directly from local SQLite so the app works at 60fps even in Airplane Mode.
3. **Background / Foreground Sync (when `isSyncEnabled = true` and online):**
   - Run `POST /sync/push` for pending local items.
   - Upon success, update the local row's `is_synced = 1` and `remote_id` **in-place** (never create a duplicate local card).
   - Run `GET /sync/pull?since=<lastSyncAt>` to merge changes from Desktop/Web and prune `deletedMemoryIds`.
4. **Quota Protection:** If `skippedQuota` is returned, keep the memory safely saved locally, display a friendly non-technical notice, and offer a one-tap link to upgrade to Vault Plus / Max.
