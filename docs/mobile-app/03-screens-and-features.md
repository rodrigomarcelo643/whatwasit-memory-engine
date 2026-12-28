# 03 — Screens, Modals & User Functionalities

Every user-side feature built on the Web & Desktop application must be carried over to the mobile app with identical behavior and business rules.

---

## 1. Authentication, Onboarding & Checkout

### 1.1 Welcome / Sign In (`/(auth)/welcome` & `/(auth)/login`)
- **Continue with Google:** Uses native Google Sign-In → `POST /api/v1/auth/google`. If `needsSignup: true`, pre-fills Step 2 of Sign Up with Google profile (`displayName`, `email`, `avatar`).
- **Email & Password Sign In:** `POST /api/v1/auth/login`.
- **Continue as Guest (Offline-First):** Sets local guest flag and routes straight to `/(tabs)/feed` with zero network requirement.
- **Forgot Password link** → `/(auth)/forgot-password`.

### 1.2 4-Step Sign Up (`/(auth)/signup`)
Mirrors `SignUpPage.vue` cleanly on mobile screens (no clipped headers or overflowing display names):
- **Step 1 — Account:** Google button OR Email + Password + Confirm Password with live 4-rule password checklist (8+ chars, uppercase, lowercase, special char).
- **Step 2 — Details:** Display Name (auto-derived from email, safely wrapped/truncated in greeting), Primary Capture Device (`Android` / `iOS` / `Desktop`), Resurfacing Frequency (`Daily`, `Weekly`, `Off`).
- **Step 3 — Best Picks (Starter Spaces):** Select default spaces (Receipts, Study, Food, Shopping, Ideas, etc.) + add custom category input (clean responsive layout without wrapping glitches).
- **Step 4 — Storage & Plan:** Clean standard selection cards for **Free Vault**, **Vault Plus**, and **Vault Max** (no sparkling icons).
  - Selecting **Free Vault** completes signup → 6-Digit Email Verification → `/(tabs)/feed`.
  - Selecting **Vault Plus** or **Vault Max** completes account creation/verification and routes seamlessly into **Checkout** without interrupting or looping back to signup, then redirects straight to `/(tabs)/feed` after payment.
  - Editing a step after selecting a paid plan must never trigger duplicate-account errors when clicking Finish Setup again.

### 1.3 6-Digit Email Verification
- Dedicated clean card showing masked/target email, 6-digit numeric input, **Verify & Unlock Vault** button, and **Resend Code** with a **60-second countdown cooldown** + loading state to prevent duplicate emails.

### 1.4 Forgot Password (`/(auth)/forgot-password`)
- Step 1: Enter email → `POST /api/v1/auth/forgot-password` sends 6-digit OTP via PHPMailer.
- Step 2: Enter OTP + new password → `POST /api/v1/auth/reset-password` → return to Sign In.

### 1.5 Subscription Checkout (`/(auth)/checkout`)
- Accessible both publicly (before login) and from Settings/Sign Up.
- Displays WhatWasIT? logo, selected plan, billing cycle toggle (Monthly / Yearly), and transparent **Subtotal + VAT calculation** clearly itemized.
- Standard payment method selection (**no custom-drawn icons**):
  - **GCash:** Redirect-style confirmation flow (opens GCash app / payment handoff — does **not** ask user to type a GCash phone number).
  - **Card** & **PayPal:** Standard clean payment inputs/confirmation.
- On success: calls `PUT /api/v1/plan` and redirects to `/(tabs)/feed`.

---

## 2. Primary Vault Screens

### 2.1 Memory Feed (`/(tabs)/feed`) — Default Landing Screen
Mirrors `MemoryFeedView.vue` (TikTok/Reels-inspired vertical memory browser):
- **Top Scope Tabs:** `My Vault` | `Shared with Me` | `Shared by You` (with badge counts capped at `99+`).
- **Storage Filter Sequence:** **`All` → `Local` → `Cloud`** (always in this exact order).
- **Space Chips:** `All Spaces` + first few Spaces + **`More`** chip opening `/modals/space-filter` when there are many spaces.
- **Vertical Paging Feed (`FlatList` with `pagingEnabled` / Reanimated snap):**
  - Full-height memory card (properly padded above the curved bottom nav so nothing is cut off).
  - Top overlay badges: Space pill (left) + Live Storage Indicator pill (right: `Local Only` vs `Cloud Synced`).
  - Right-side vertical action rail: **Share** (opens Private Share modal for cloud-synced items), **Edit**, **Capture (`+`)**, **Sync to Cloud** (for local items — updates status in-place from Local to Cloud Synced without leaving a duplicate local copy), **Delete**.
  - Bottom-left metadata: Relative timestamp (accurate time calculation, never stuck on "Just now"), Title, Notes, Price/Location badge, and `#tags`.

### 2.2 Recall Search (`/(tabs)/recall`)
Mirrors `RecallView.vue`:
- Natural-language / keyword / OCR text search across all memories (local + cloud).
- Filter by Timeframe (`Any Time`, `Today`, `This Week`, `This Month`) and Space.
- Instant results list with highlighted match context; tapping opens memory detail / edit modal.

### 2.3 Local Vault & Custom Organizer (`/(tabs)/local`)
Mirrors `LocalFilesMonitorView.vue`:
- Monitors device-saved captures and imported files offline.
- **Auto-Organization Rules:** Lets the user organize files by **Custom Name Rules** (prefix/keyword matching), **Date/Month**, or **Default Space** (not forced into WhatWasIT? default).
- **Custom Editing:** Rename files, reassign categories/spaces, edit notes/tags, or promote individual items to Cloud Sync.

### 2.4 Vault Settings & Profile (`/(tabs)/profile`)
Mirrors `SettingsView.vue`:
- Profile header (Avatar upload from gallery, Display Name, Email, Bio).
- **Cloud Sync Toggle** + **Storage Quota Progress Bar** (`used MB / quota MB`) + Upgrade Plan CTA.
- **Vault Lock** toggle (set/change Vault Password + enable Face ID / Fingerprint).
- **Resurfacing Frequency** selector + On-Device Notification permission toggle.
- **Change Password** form (`POST /api/v1/auth/change-password`).
- **Log Out** button (prominently available on Settings page; opens `LogoutConfirmModal`).

---

## 3. Secondary Workspace Screens (Opened from All Apps Hub)

| Screen | Web Equivalent | Core Functionality |
| --- | --- | --- |
| **Memory Library** | `LibraryView.vue` | Responsive 2-column grid / list view of all memories or filtered by a single Space (`/workspace/library?space=...`). |
| **Vault Board** | `VaultBoardView.vue` | Visual pinboard / masonry layout for browsing visual captures side by side. |
| **Memory Book** | `VaultBookView.vue` | Compiles a Space's memories into a readable digital book (`chronological`, `newest`, or `custom` drag order), exclude specific items, save via `PUT /api/v1/books/:spaceId`, and export/share PDF. |
| **Collections** | `CollectionsView.vue` | Create/delete manual collections, toggle memories in/out, and accept smart suggested collections. |
| **Connections** | `ConnectionsView.vue` | Link related memories together with a title and reason (`GET`/`POST`/`DELETE /api/v1/connections`). |
| **Resurfacing** | `ResurfacingView.vue` | Displays timely memory reminders; supports **Snooze**, **Dismiss**, and **Restore**, synced with on-device local notifications. |
| **Device Files** | `ComputerExplorerView.vue` | Mobile equivalent: browse device photo albums / app document folders and batch-import screenshots or images into the Local Vault. |
| **Vault AI** | `VaultAiView.vue` | Dedicated full-screen chat assistant. Uses Local AI heuristics on Free Vault and Cloud Smart AI (`POST /api/v1/ai/orchestrate`) on Vault Plus / Max, with optional image attachment. |

---

## 4. Shared Modals

1. **Quick Capture Modal (`/modals/quick-capture`):**
   - Pick from Camera, Photo Library, or Clipboard image, or create a text/note memory.
   - Fields: Title, Space (Category), Detail Kind (General / Price / Location), Notes, Tags, OCR text extraction.
   - Saves immediately to Local SQLite (and syncs to Cloud if Cloud Sync is enabled).
2. **Edit Memory Modal (`/modals/edit-memory`):**
   - Update Title, Space, Price/Location, Notes, Tags, or replace image (`PUT /api/v1/memories/:id` or local update).
3. **Private Share Modal (`/modals/share-memory`):**
   - **Private user-to-user sharing only** (no public share links).
   - Search verified users by name or email (`GET /api/v1/share/users?q=...`), add an optional personal note, share (`POST /api/v1/share/memory/:id`), and view/revoke existing recipients (`DELETE /api/v1/share/memory/:id/:recipientUserId`).
   - If the memory is currently Local Only, prompt to sync to Cloud first before sharing.
4. **Sync Confirm Modal & Logout Confirm Modal:**
   - Clear confirmation dialogs before bulk cloud sync or signing out (preserves local-only data safely).
