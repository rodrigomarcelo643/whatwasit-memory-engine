# 02 — Navigation, Layout & App Shell

The mobile app directly adopts the mobile layout already proven in `MobileBottomNav.vue` and `DashboardPage.vue`, upgraded for native gesture smoothness and safe areas.

---

## 1. Entry & Session Routing Logic

Mirror `src/router/index.ts`:

| Condition on App Launch | Destination |
| --- | --- |
| Active verified token (`whatwasit_auth_token`) OR Guest Mode active | Redirect immediately to **`/(tabs)/feed`** (Memory Feed) |
| Vault Lock is enabled for the active session | Present **`VaultLockScreen`** overlay before revealing vault content |
| No active session | Show **`/(auth)/welcome`** (Sign In / Create Account / Continue as Guest) |
| Deep link to `/checkout?plan=plus` | Open **`/(auth)/checkout`** (works both logged out and logged in) |

> **Default Landing Screen:** After signing in, completing signup, or reopening the app with an active session, always land on **Memory Feed (`/(tabs)/feed`)**.

---

## 2. Top App Header (Sticky, `h-14` + Safe Area Top)

Mirrors `DashboardPage.vue` mobile header (keep single-line labels — never wrap two words vertically):

- **Left:** App Logo button (`main_logo.png`, `36x36` rounded-xl) — taps jump to `/(tabs)/feed`.
- **Center:** Compact search bar (`Recall anything...`) — taps open `/(tabs)/recall` with keyboard focused.
- **Right:**
  - **Guide / Tour Icon (`CircleHelp`)** — opens mobile interactive tour menu.
  - **Resurfacing Bell (`BellRing`)** — shows `formatBadgeCount(activeReminders.length)` (`99+` cap); taps open `/workspace/resurfacing`.
  - **Profile Avatar Button** — shows user avatar or initial; taps open Profile menu (`Vault Settings`, `Sign Out`).

---

## 3. Curved 5-Slot Bottom Navigation Bar

Directly ports `src/components/dashboard/MobileBottomNav.vue`:

| Slot | Label | Icon (`lucide-react-native`) | Route / Action |
| --- | --- | --- | --- |
| **1 (Left)** | `Feed` | `Clapperboard` | `/(tabs)/feed` |
| **2 (Left-Mid)** | `Recall` | `Search` | `/(tabs)/recall` |
| **3 (Center Elevated)** | *(Floating FAB)* | `Plus` (rotates to `X` when open) | Toggles **All Apps Launcher Bottom Sheet** |
| **4 (Right-Mid)** | `Local` | `FolderSync` | `/(tabs)/local` |
| **5 (Right)** | `Profile` | `CircleUserRound` | `/(tabs)/profile` |

### Visual Geometry
- White curved bar (`bg-white/95`, subtle top shadow, `SafeAreaView` bottom inset).
- Center notch cradle holding the elevated `56x56` circular gradient button (`#1d4ed8` → `#2563eb` → `#a855f7`).
- Active tab uses `text-brand-deep` with a soft `bg-brand-ice` indicator pill.

---

## 4. All Apps Launcher Sheet (Center `+` Button)

When the user taps the center floating `+` button, slide up a native bottom sheet (`@gorhom/bottom-sheet` or Reanimated sheet) containing:

1. **Primary Quick Actions Row:**
   - **Quick Capture** (`Scan`) → opens `/modals/quick-capture`
   - **Vault AI** (`VaultPetMascot` / AI icon) → opens dedicated full-screen `/workspace/ai` (matches mobile rule: AI opens as its own full page, never a cramped floating widget)
2. **Sync & Plan Strip:**
   - Live Sync status toggle (`Synced` vs `Local Only`) + current plan & cloud usage label (`e.g. 12.4 MB / 250 MB`)
3. **Workspace Grid (3 columns on mobile):**
   - **Memory Library** (`LayoutGrid`) → `/workspace/library`
   - **Vault Board** (`Vault`) → `/workspace/board`
   - **Memory Book** (`BookOpen`) → `/workspace/book`
   - **Collections** (`FolderKanban`) → `/workspace/collections`
   - **Connections** (`Network`) → `/workspace/connections`
   - **Device Files** (`HardDrive`) → `/workspace/device-files`
   - **Resurfacing** (`BellRing`, with `99+` badge) → `/workspace/resurfacing`
4. **Spaces Strip:**
   - Horizontal chips for user's Spaces (`Galleries`, `Receipts`, `Study`, etc.) + `+ New Space` button.

---

## 5. Vault Lock Overlay (`VaultLockScreen`)

If the user enabled **Vault Lock** in Settings:
- Blur/cover the app whenever launched fresh or resumed from background.
- Support **Biometric Unlock** (Face ID / Fingerprint via `expo-local-authentication`) with fallback to the user's **Vault Password** verified via `POST /api/v1/profile/vault-lock/verify` (or local hash when offline).

---

## 6. Interactive Mobile Tour (`VaultTourOverlay`)

Mirror the updated mobile tour (no desktop "Vault Drawer" references):
- Highlight actual mobile controls: **Memory Feed**, **Center `+` Launcher**, **Recall**, **Local Vault**, **Resurfacing Bell**, and **Profile**.
- Persist completion state locally so it only auto-runs once for new users and can be replayed from the Header Guide icon.
