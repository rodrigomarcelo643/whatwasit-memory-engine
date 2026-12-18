# Product Concept: WHATWASIT

> **Your personal memory engine.**  
> **Save now. Find it whenever you need it.**

WHATWASIT is a mobile-first application that captures everyday discoveries and transforms them into a searchable personal knowledge collection.

---

## 1. The Problem It Solves

People constantly encounter useful or interesting things in daily life:

- Seeing a pair of shoes on TikTok and forgetting the brand
- Getting a restaurant recommendation from a friend and forgetting its name
- Screenshotting a tutorial and being unable to find it three weeks later
- Spotting a product in a physical store and wanting to remember its price
- Hearing about a useful website and forgetting where the link was sent
- Having an idea while commuting and not wanting to lose it

Phones already store fragments of these moments, but they end up scattered across screenshots, browser history, messaging apps, quick notes, and photo galleries. **WHATWASIT unifies them into one searchable memory space.**

---

## 2. Core Differentiator

**Search using imperfect memories, not just exact keywords.**

Users should never have to remember an exact title, brand name, or folder path. Natural, fuzzy queries like *"that black keyboard I saw last week"* or *"the restaurant my friend recommended"* should surface the right memory immediately.

---

## 3. Core Features

### A. Universal Capture

Capture almost anything with zero friction—no forced folder creation or tagging upfront.

**Supported capture inputs:**
- Screenshots from TikTok, Instagram, Facebook, browsers, and other apps
- Photos from camera or photo gallery
- Website links
- Text and copied content
- Voice notes
- Manual entries
- Product and place references

#### Smart Screenshot Capture

1. User takes or shares a screenshot.
2. WHATWASIT extracts readable text using OCR.
3. The app suggests a category and title.
4. The user confirms and saves it.

> **Platform Constraints**
> - **Android:** Users can optionally enable supported screenshot monitoring (requiring platform-specific implementation and permissions) so the app can offer a quick save action, or share directly to WHATWASIT.
> - **iOS:** Unrestricted background screenshot monitoring is not permitted by iOS. The primary iOS workflow must use the **Share Sheet** and **authorized Photos library import**.

---

### B. Memory Library

Every saved item becomes a structured **Memory**.

**Memory fields:**
- Image or screenshot
- Title
- Description
- Original source
- Date saved
- Category (auto-suggested, user-editable, and expandable)
- Tags
- Personal notes
- Location *(optional)*
- Price *(optional)*
- Related memories

**Expandable Categories (no rigid taxonomy):**
Instead of forcing users into a fixed list or requiring manual folder setup upfront, WHATWASIT provides lightweight starter categories for instant suggestions while allowing users to **freely create, rename, and expand categories** to match how they think. A memory is never limited to predefined buckets—users can also combine custom categories with freeform tags and collections as their library grows.

*Starter examples (extensible):*
- Shopping
- Places
- Learning
- Food
- Ideas
- Entertainment
- Important Information
- Personal
- *+ Any custom user-defined or dynamically suggested categories (e.g., Fitness, Recipes, Work Research, Home DIY, Gift Ideas)*

---

### C. Search by What You Remember

WHATWASIT's primary differentiator is tolerant, intent-aware search.

**Example queries:**
- *"That black keyboard I saw last week."*
- *"The restaurant my friend recommended."*
- *"The screenshot about React Native."*
- *"That website with the free icons."*
- *"The shoes I wanted to buy."*

Search combines:
1. Title, description, and personal notes
2. OCR-extracted text from images/screenshots
3. Categories and tags
4. Saved dates and relative timeframes
5. Optional AI-powered semantic search (when online / enabled)

---

### D. Memory Connections

Automatically detect and suggest relationships between separate saved memories.

**Example — Laptop Research:**
- Laptop screenshot
- Product link
- Store price note/photo
- Personal note

Four separate captures automatically connect into a single cohesive research group.

---

### E. Memory Resurfacing

WHATWASIT does not just archive items; it helps users rediscover them when relevant.

**Example resurfacing prompts:**
- *"You saved this 20 days ago."*
- *"You haven't revisited your saved travel ideas."*
- *"You saved three products related to your laptop research."*
- *"You have an unfinished collection called Weekend Plans."*

Users stay in full control of **when** and **how frequently** resurfacing prompts appear.

---

### F. Collections

Users can group related memories into personal collections, either manually or by accepting app suggestions.

**Example collections:**
- Things I Want to Buy
- Places to Visit
- Learning Resources
- Future Projects
- Gift Ideas
- Travel Plans
- Useful Websites

---

### G. Offline-First Memory Storage

The app remains fast and genuinely useful without an internet connection.

| Capability | Offline | Online |
| --- | :---: | :---: |
| Save photos and notes | Yes | Yes |
| Browse memories | Yes | Yes |
| Keyword search | Yes | Yes |
| Categories and tags | Yes | Yes |
| Local reminders | Yes | Yes |
| AI semantic search | Limited | Yes |
| Cloud backup | No | Yes |
| Cross-device sync | No | Yes |
