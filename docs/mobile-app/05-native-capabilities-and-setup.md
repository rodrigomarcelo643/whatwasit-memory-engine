# 05 — Native Mobile Capabilities & Setup Guide (`pnpm` + NativeWind)

This document maps Desktop (`Electron`) native features to their **Android & iOS** equivalents and provides the exact `pnpm` setup blueprint when ready to scaffold the mobile app.

---

## 1. Desktop → Mobile Native Feature Mapping

| Desktop (Electron) Feature | Mobile App (Expo / React Native) Equivalent | Library |
| --- | --- | --- |
| Global PrintScreen / Clipboard Screenshot Capture | **OS Share Sheet / Share Intent** (share any screenshot, photo, or link directly into WhatWasIT?) + Camera & Gallery Quick Capture | `expo-share-intent`, `expo-image-picker`, `expo-clipboard` |
| Local Vault Folder (`useLocalVaultFolder`) | App-private persistent Vault folder + Media Library import with custom Name-Rule organization | `expo-file-system`, `expo-media-library` |
| On-Device Windows Toast Notifications (`useDeviceNotifications`, app name `WhatWasIT`) | Native iOS & Android local notifications for Resurfacing reminders & capture nudges | `expo-notifications` |
| Vault Lock Password (`VaultLockScreen`) | Vault Lock with **Face ID / Fingerprint** + fallback Vault Password | `expo-local-authentication`, `expo-secure-store` |
| Offline-First Local Storage | Local SQLite database + offline sync queue | `expo-sqlite`, `@react-native-community/netinfo` |
| Google OAuth RFC 8252 Loopback | Native Google OAuth (`expo-auth-session` / `@react-native-google-signin/google-signin`) | `expo-auth-session` |
| Smooth Framer Motion / Scroll Reveal | 60fps UI-thread transitions & swipe gestures | `react-native-reanimated`, `react-native-gesture-handler` |

---

## 2. Recommended `pnpm` Bootstrap Commands (For When Implementation Starts)

> **Reminder:** Always use **`pnpm`** (never `npm` or `yarn`).

```bash
# 1. Create Expo TypeScript app with pnpm
pnpm create expo-app whatwasit-mobile --template tabs

cd whatwasit-mobile

# 2. Install NativeWind v4 & Tailwind CSS
pnpm add nativewind react-native-reanimated react-native-safe-area-context
pnpm add -D tailwindcss@^3.4.17 prettier-plugin-tailwindcss

# 3. Install core navigation, UI, icons & fonts
pnpm add lucide-react-native react-native-svg expo-linear-gradient
pnpm add @expo-google-fonts/outfit @expo-google-fonts/plus-jakarta-sans expo-font expo-splash-screen

# 4. Install offline storage, security & native capabilities
pnpm add expo-sqlite expo-file-system expo-secure-store
pnpm add expo-image-picker expo-media-library expo-clipboard
pnpm add expo-notifications expo-local-authentication
pnpm add @react-native-community/netinfo expo-auth-session expo-crypto
```

---

## 3. NativeWind v4 Configuration Checklist

1. **`global.css`** at project root:
   ```css
   @tailwind base;
   @tailwind components;
   @tailwind utilities;
   ```
2. **`babel.config.js`**:
   ```js
   module.exports = function (api) {
     api.cache(true)
     return {
       presets: [
         ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
         'nativewind/babel',
       ],
     }
   }
   ```
3. **`metro.config.js`**:
   ```js
   const { getDefaultConfig } = require('expo/metro-config')
   const { withNativeWind } = require('nativewind/metro')

   const config = getDefaultConfig(__dirname)
   module.exports = withNativeWind(config, { input: './global.css' })
   ```
4. **`nativewind-env.d.ts`**:
   ```ts
   /// <reference types="nativewind/types" />
   ```
5. Import `../global.css` at the very top of `app/_layout.tsx`.

---

## 4. App Identity & Notification Naming (`app.json`)

- **`name`:** `"WhatWasIT?"`
- **`slug`:** `"whatwasit-app"`
- **`scheme`:** `"whatwasit"` (enables deep links like `whatwasit://checkout?plan=plus` and OAuth redirects)
- **`android.package`:** `"app.whatwasit.vault"`
- **`ios.bundleIdentifier`:** `"app.whatwasit.vault"`
- Ensure notification channel names use **`WhatWasIT?`** (never raw bundle IDs or generic Expo names).

---

## 5. QA & Release Verification Checklist (Before Play Store / App Store)

- [ ] Works 100% offline in Airplane Mode (Guest Mode + Local Vault + Recall Search + Local Feed).
- [ ] Active session auto-redirects directly to **Memory Feed** on cold app reopen.
- [ ] `All → Local → Cloud` filter sequence and `99+` badge cap enforced everywhere.
- [ ] Syncing a local memory updates its badge in-place to `Cloud Synced` without duplicating it.
- [ ] Private user-to-user sharing searches verified users and populates `Shared with Me` & `Shared by You`.
- [ ] 6-digit email verification includes 60s resend cooldown and loading state.
- [ ] Checkout calculates VAT accurately and uses standard payment UI (GCash redirect flow).
- [ ] Vault AI opens as a full-screen page on mobile.
- [ ] Curved Bottom Navigation Bar respects gesture bar / home indicator safe areas on both Android and iOS without cutting off Memory Feed captions.
