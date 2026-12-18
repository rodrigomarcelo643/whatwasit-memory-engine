# Platform Capture Plan (Web, Android, iOS)

Universal Capture must feel effortless on every platform while strictly respecting OS security and privacy boundaries.

---

## 1. Capture Matrix by Platform

| Capture Method | Web / PWA | Android | iOS |
| --- | --- | --- | --- |
| Manual entry (text, price, location) | Yes | Yes | Yes |
| Camera / photo gallery picker | Yes | Yes | Yes |
| Voice note recording | Yes (`MediaRecorder`) | Yes | Yes |
| Clipboard paste (text, URL, image) | Yes | Yes | Yes |
| OS Share Sheet / Share Target | Limited (PWA Share Target on Android) | Yes (Native Share Intent) | Yes (iOS Share Extension) |
| Authorized recent screenshot import | No | Yes | Yes (Photos Library permission) |
| Background screenshot monitoring | No | Opt-in only (platform API + permission) | **No** (restricted by iOS) |

---

## 2. Android Strategy

1. **Primary (Zero Special Permissions):** Standard Android `ACTION_SEND` / `ACTION_SEND_MULTIPLE` Share Intent for images, screenshots, URLs, and selected text from TikTok, Instagram, browsers, and messaging apps.
2. **Optional Smart Screenshot Monitoring:**
   - Strictly opt-in during onboarding or in Settings.
   - Uses platform-approved screenshot detection / media observer APIs with explicit runtime media permissions.
   - Displays a lightweight non-intrusive prompt (*"Save screenshot to WHATWASIT?"*) rather than silently importing everything.

---

## 3. iOS Strategy

1. **Primary — Share Sheet Extension:**
   - Immediately after taking a screenshot (or viewing content in TikTok, Safari, Instagram, etc.), the user taps **Share → WHATWASIT**.
   - Share Extension writes to a shared App Group container so the memory is immediately available in the main app.
2. **Secondary — Authorized Photos Import:**
   - Optional *"Import Recent Screenshots"* inbox inside WHATWASIT using Apple's `PHPicker` / authorized Photos access (`Screenshots` smart album).
   - User selects which screenshots to turn into memories with one tap.
3. **Explicitly Avoided:** No unsupported background screenshot polling or private APIs.

---

## 4. OCR & Suggestion Flow (All Platforms)

```text
Captured Image / Screenshot
   │
   ▼
Run OCR (on-device preferred for offline privacy)
   │
   ▼
Extract Keywords, URLs, Prices, Dates
   │
   ▼
Suggest Title + Category (existing starter/custom or propose new)
   │
   ▼
Quick Confirm Sheet (1-tap Save or Edit)
```
