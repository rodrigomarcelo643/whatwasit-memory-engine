# 01 — Design System & NativeWind v4 Guide

The mobile app must feel like a native sibling of the WhatWasIT? Web & Desktop app — clean, formal, calm, and responsive, with **zero sparkling/gimmicky UI** and **zero technical jargon** in user-facing copy.

---

## 1. Brand Color Tokens (`src/assets/main.css` → `tailwind.config.js`)

Port these exact hex values into `tailwind.config.js` under `theme.extend.colors`:

```js
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontFamily: {
        display: ['Outfit_700Bold', 'Outfit_800ExtraBold'],
        sans: ['PlusJakartaSans_400Regular', 'PlusJakartaSans_500Medium'],
      },
      colors: {
        brand: {
          deep: '#1d4ed8',
          blue: '#2563eb',
          azure: '#3b82f6',
          indigo: '#6366f1',
          violet: '#8b5cf6',
          purple: '#a855f7',
          ice: '#eef2ff',
        },
        input: {
          border: '#e2e8f0',
          label: '#64748b',
          text: '#0f172a',
          icon: '#94a3b8',
          focus: '#2563eb',
          required: '#ef4444',
        },
      },
      borderRadius: {
        btn: '12px',
      },
    },
  },
  plugins: [],
}
```

### Primary Brand Gradient
Use `expo-linear-gradient` for primary CTAs and brand accents:
- **Colors:** `['#1d4ed8', '#2563eb', '#a855f7']`
- **Direction:** Horizontal-diagonal (`start={{ x: 0, y: 0 }}`, `end={{ x: 1, y: 1 }}`)

---

## 2. Typography

Install via `pnpm`:
- `@expo-google-fonts/outfit` (`Outfit_600SemiBold`, `Outfit_700Bold`, `Outfit_800ExtraBold`) — headings, brand lockup, KPI numbers, card titles.
- `@expo-google-fonts/plus-jakarta-sans` (`PlusJakartaSans_400Regular`, `PlusJakartaSans_500Medium`, `PlusJakartaSans_600SemiBold`, `PlusJakartaSans_700Bold`) — body text, labels, inputs, navigation.

Keep splash screen visible (`expo-splash-screen`) until fonts finish loading so there is zero font flicker.

---

## 3. Core UI Component Patterns

### 3.1 Buttons (`BaseButton`)
- **Primary:** Linear gradient (`#1d4ed8` → `#2563eb` → `#a855f7`), white bold text, `rounded-xl` (`12px`), press scale `0.98`, disabled opacity `0.55`.
- **Secondary:** White surface (`bg-white`), `border border-slate-200`, `text-slate-700`, active press tint `bg-brand-ice`.
- **Danger:** Soft rose (`bg-rose-50 border border-rose-200 text-rose-600`) for destructive confirmations.

### 3.2 Inputs (`BaseInput`)
- Clean **bottom-border** style (`border-b border-slate-200`, focused `border-brand-blue`) with leading Lucide icon, floating/top label, optional red `*` required marker, and password visibility toggle (`Eye` / `EyeOff`).
- **6-Digit OTP Input:** Digits-only numeric keyboard (`keyboardType="number-pad"`), `maxLength={6}`, monospace tracking, auto-submit or clear Verify CTA.

### 3.3 Tabs & Filter Bars
- **Underline Active State:** Prefer clean bottom-border tabs (`border-b-2 border-brand-indigo text-brand-deep font-bold`) or subtle segmented pills for compact mobile switcher bars (`My Vault` / `Shared with Me` / `Shared by You`).
- **Storage Sequence Rule:** Always keep filter sequence as **`All` → `Local` → `Cloud`** (never Cloud before Local).

### 3.4 Badges & Count Formatting (`99+` Rule)
- Every counter badge across headers, tabs, resurfacing bell, and lists MUST use the shared `formatBadgeCount(count)` utility:
  - `count <= 0` → hidden
  - `1..99` → display exact number (`99`)
  - `>= 100` → display **`99+`**

### 3.5 Cards & Border Radius
- Standard cards: `rounded-2xl` (`16px`) on `bg-white border border-slate-200/90` over `bg-slate-50` screen canvas.
- Memory Feed media cards: slightly restrained corners (`rounded-2xl`, not overly pill-rounded) so screenshots and photos remain readable without clipped corners.

### 3.6 Loading Skeletons (Shimmer)
- Mirror `PageSkeleton.vue` and `BaseSkeleton.vue`:
  - Show shimmering skeleton placeholders on initial vault boot and during screen data fetches before fading/sliding content in.
  - Use `react-native-reanimated` horizontal opacity/gradient sweep over `#eef2f7` → `#f8fafc` → `#e2e8f0`.

### 3.7 Toast Notifications
- Top-safe-area floating toast (`useToast`) with icon, concise title + message, auto-dismiss (`3.5s`), and swipe-up/tap dismiss. Never allow toasts to overlap the bottom navigation bar or status bar notch.

---

## 4. Copy & UX Rules
- **No technical jargon** in user-facing screens (avoid "SQLite", "API", "Bearer token", "HTTP 500", "LocalStorage"). Use plain language like *"Saved on this device"*, *"Cloud Synced"*, *"Cloud service is temporarily unavailable — your memories stay safe on this device"*.
- **No sparkling/AI-magic icons** on subscription plans, pricing tiers, or signup storage cards.
- **Safe Area Compliance:** Wrap all screens with `react-native-safe-area-context` and reserve bottom padding (`pb-28`) on scrollable views so content is never cut off by the Curved Bottom Navigation Bar.
