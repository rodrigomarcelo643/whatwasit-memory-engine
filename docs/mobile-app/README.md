# WhatWasIT? (Unsa Gani To?) — Mobile App Documentation

This folder is the **authoritative product, UI/UX, and technical blueprint** for building the **WhatWasIT? Mobile App** (Android & iOS) with 100% feature parity to the User-Side Web & Desktop (`Electron`) application.

> **Scope:** User-side application only. Admin monitoring remains isolated on web (`/admin/v1`).

---

## 1. Core Stack (Required)

| Layer | Technology | Notes |
| --- | --- | --- |
| **Package Manager** | **`pnpm`** | Workspace & dependency management (`pnpm install`, `pnpm dlx`, `pnpm expo start`) |
| **Framework** | **Expo (React Native + TypeScript)** | Managed workflow with Expo Prebuild / EAS Build for Android APK/AAB & iOS IPA |
| **Routing** | **Expo Router** | File-based navigation mirroring `src/router/index.ts` |
| **Styling** | **NativeWind v4 (Tailwind CSS)** | 1:1 port of brand tokens from `src/assets/main.css` |
| **Icons** | **`lucide-react-native`** | Same Lucide icon set used across Web & Desktop |
| **Animations** | **`react-native-reanimated` + `react-native-gesture-handler`** | Smooth vertical Memory Feed swipes, bottom sheets, and reveal transitions |
| **Local Storage (Offline-First)** | **`expo-sqlite` + `expo-file-system`** | Local-first memories, spaces, offline sync queue, and local image files |
| **Secure Storage** | **`expo-secure-store`** | Auth Bearer token (`whatwasit_auth_token`) & Vault Lock hash |
| **Notifications** | **`expo-notifications`** | On-device resurfacing reminders & quick-capture nudges |
| **Auth (Google)** | **`expo-auth-session` / `@react-native-google-signin/google-signin`** | Google OAuth 2.0 native flow backed by `POST /api/v1/auth/google` |
| **Backend API** | **Existing Pure PHP 8+ REST API (`/backend/api/v1`)** | Zero backend rewrite required — reuses all existing v1 user endpoints |

---

## 2. Documentation Index

1. **[01 — Design System & NativeWind v4](./01-design-system-nativewind.md)**
   Brand colors, typography (`Outfit` & `Plus Jakarta Sans`), NativeWind `tailwind.config.js`, buttons, border-bottom inputs & tabs, `99+` badge formatting, skeleton shimmer loaders, toasts, and plain-language UI copy rules.
2. **[02 — Navigation, Layout & App Shell](./02-navigation-and-layout.md)**
   Exact mapping from Web/Desktop (`DashboardPage`, `DashboardSidebar`, `MobileBottomNav`) to Expo Router: Curved 5-tab Bottom Bar, All Apps Launcher Sheet, Sticky Header, Session Auto-Redirect, Vault Lock Screen, and Interactive Tour.
3. **[03 — Screens, Modals & User Functionalities](./03-screens-and-features.md)**
   Complete specification of every user-side screen and modal: Auth & 4-Step Sign Up, 6-Digit Email Verification, Checkout, Memory Feed, Private User-to-User Sharing, Memory Library, Vault Board, Memory Book, Recall Search, Collections, Connections, Resurfacing, Local Vault & Custom Name-Rule Organizer, Vault AI, and Settings.
4. **[04 — Backend API v1 & Offline-First Sync](./04-api-and-offline-sync.md)**
   Full REST endpoint reference from `src/services/api.ts`, Bearer token & Guest mode behavior, media URL resolution, offline capture queue, `sync/pull` + `sync/push`, and cloud quota enforcement.
5. **[05 — Native Mobile Capabilities & Setup Guide](./05-native-capabilities-and-setup.md)**
   Share Sheet / Share Intent screenshot capture, Camera & Media Library import, on-device notifications, Biometric/PIN Vault Lock, `pnpm` + NativeWind setup checklist, and phased build order.

---

## 3. Proposed Mobile App Folder Structure (`apps/mobile/` or `whatwasit-mobile/`)

```text
whatwasit-mobile/
├── app/                          # Expo Router screens
│   ├── _layout.tsx               # Root layout: fonts, auth gate, VaultLockScreen, Toast host
│   ├── index.tsx                 # Entry redirect (active session -> /(tabs)/feed, else /(auth)/welcome)
│   ├── (auth)/
│   │   ├── welcome.tsx           # Clean onboarding landing (Sign In / Create Account / Guest)
│   │   ├── login.tsx             # Email/Password + Google Sign-In
│   │   ├── signup.tsx            # 4-Step Signup + 6-Digit Email OTP Verification
│   │   ├── forgot-password.tsx   # Email OTP password reset
│   │   └── checkout.tsx          # Public & in-app Plan Checkout (GCash / Card / PayPal + VAT)
│   ├── (tabs)/                   # Main authenticated / guest shell (Curved Bottom Nav)
│   │   ├── _layout.tsx           # Custom Curved Bottom Bar + Floating '+' All Apps Hub
│   │   ├── feed.tsx              # Default landing: Vertical Memory Feed + Shared tabs
│   │   ├── recall.tsx            # Natural-language & OCR Recall Search
│   │   ├── local.tsx             # Local Vault & Custom Name-Rule File Organizer
│   │   └── profile.tsx           # Vault Settings, Plan, Sync, Vault Lock & Logout
│   ├── workspace/                # Secondary screens opened from All Apps Hub / Header
│   │   ├── library.tsx           # Memory Library (Grid/List & Space view)
│   │   ├── board.tsx             # Vault Board
│   │   ├── book.tsx              # Memory Book compiler & viewer
│   │   ├── collections.tsx       # Collections (Manual & Smart)
│   │   ├── connections.tsx       # Linked Memory Connections
│   │   ├── resurfacing.tsx       # Smart Resurfacing nudges & schedule
│   │   ├── device-files.tsx      # Device Gallery & Folder Explorer
│   │   └── ai.tsx                # Dedicated full-screen Vault AI Assistant
│   └── modals/
│       ├── quick-capture.tsx     # Quick Capture (Camera / Photo / Clipboard / Note)
│       ├── edit-memory.tsx       # Edit Memory metadata, tags, space, notes
│       ├── share-memory.tsx      # Private User-to-User Cloud Share modal
│       └── space-filter.tsx      # Space filter selector ("More" modal from Feed)
├── src/
│   ├── types/                    # Shared TypeScript interfaces (port of web src/@types/*)
│   ├── services/
│   │   ├── api.ts                # Typed /api/v1 client (port of src/services/api.ts)
│   │   └── localDb.ts            # expo-sqlite local vault & offline sync queue
│   ├── stores/                   # Zustand / Context store (port of useVaultStore, useVaultAi)
│   ├── hooks/                    # useDeviceNotifications, useFileOrganizer, useToast
│   └── components/               # Reusable UI (BaseButton, BaseInput, PageSkeleton, etc.)
├── global.css                    # NativeWind v4 Tailwind entry
├── tailwind.config.js            # Brand color & font tokens
└── package.json                  # Managed strictly with pnpm
```

---

## 4. Phased Implementation Roadmap (When Building Begins)

| Phase | Milestone | Key Deliverables |
| --- | --- | --- |
| **Phase 1** | Foundation & Auth | Expo + `pnpm` + NativeWind v4 setup, Design tokens, SecureStore token handling, Sign In, 4-Step Sign Up + 6-digit OTP, Google OAuth, Guest Mode, Auto-redirect to Feed |
| **Phase 2** | Core Vault & Feed | Curved Bottom Nav + All Apps Hub, Local SQLite vault, Vertical **Memory Feed** (`My Vault` / `Shared with Me` / `Shared by You`), Quick Capture (Camera/Gallery), Edit Memory, Space filters |
| **Phase 3** | Sync, Sharing & Discovery | Offline-first `sync/pull` & `sync/push`, Private User-to-User Share modal, Memory Library, Recall Search, Collections, Connections, Resurfacing + `expo-notifications` |
| **Phase 4** | Power Features & Polish | Vault Board, Memory Book, Dedicated Vault AI screen, Local Vault Custom Name-Rule Organizer, Checkout (GCash/Card/PayPal + VAT), Vault Lock (PIN/Biometrics), Skeleton loaders & Tour |
