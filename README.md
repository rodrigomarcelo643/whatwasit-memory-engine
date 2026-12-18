<div align="center">
  <img src="./src/assets/logo/no_bg_logo.png" alt="WHATWASIT Logo" width="120" />
  <h1>WHATWASIT?</h1>
  <p><strong>Your personal memory engine. Save now. Find it whenever you need it.</strong></p>
  <p>A mobile-first application that captures everyday discoveries and transforms them into a searchable personal knowledge collection.</p>
</div>

---

## Overview

Everyday discoveries are scattered across screenshots, browser history, chat messages, quick notes, and photo galleries:

- A pair of shoes spotted on TikTok whose brand you forgot
- A restaurant recommended by a friend whose name slipped your mind
- A tutorial screenshot you can no longer locate three weeks later
- A product seen in a physical store whose price you want to remember
- A useful website someone sent you in an unknown app
- A commuting idea you don't want to lose

**WHATWASIT** brings all of these into one calm, offline-first, searchable personal memory space.

---

## Core Features

| Feature | Summary |
| --- | --- |
| **Universal Capture** | Save screenshots, camera/gallery photos, links, text, voice notes, manual entries, and product/place references without organizing immediately. Includes OCR text extraction and suggested titles/categories. |
| **Memory Library** | Every saved item becomes a structured Memory with image/screenshot, title, description, source, date, expandable/customizable category, tags, notes, optional location/price, and related memories. |
| **Search by What You Remember** | Find items using imperfect memories (e.g., *"that black keyboard I saw last week"*) rather than exact filenames or keywords, combining text, OCR, tags, dates, and optional AI semantic search. |
| **Memory Connections** | Automatically suggest links between related items (e.g., grouping a laptop screenshot, product link, store price, and personal note into one research thread). |
| **Memory Resurfacing** | Gently rediscover forgotten saves and unfinished collections on a user-controlled schedule. |
| **Collections** | Group related memories manually or via app suggestions (*Things I Want to Buy*, *Places to Visit*, *Learning Resources*, etc.). |
| **Offline-First Storage** | Capture, browse, tag, search by keyword, and receive local reminders even with no internet connection. |

### Offline vs. Online Capabilities

| Feature | Offline | Online |
| --- | :---: | :---: |
| Save photos and notes | Yes | Yes |
| Browse memories | Yes | Yes |
| Keyword search | Yes | Yes |
| Categories and tags | Yes | Yes |
| Local reminders | Yes | Yes |
| AI semantic search | Limited | Yes |
| Cloud backup | No | Yes |
| Cross-device sync | No | Yes |

---

## Documentation

Detailed project documentation is organized into numbered category folders inside [`docs/`](./docs/) (see [`docs/000-overview/000-index.md`](./docs/000-overview/000-index.md) for the full map):

- **Overview (`docs/000-overview/`)**
  - [Documentation Index](./docs/000-overview/000-index.md)
  - [Product Concept & Feature Spec](./docs/000-overview/001-product-concept.md)
- **Planning (`docs/010-planning/`)**
  - [Product Roadmap](./docs/010-planning/010-roadmap.md)
  - [MVP Implementation Plan](./docs/010-planning/011-mvp-implementation-plan.md)
  - [Platform Capture Plan (Web, Android, iOS)](./docs/010-planning/012-platform-capture-plan.md)
- **Architecture (`docs/020-architecture/`)**
  - [System Architecture & Offline-First Design](./docs/020-architecture/020-system-architecture.md)
  - [Sync & Conflict Resolution Design](./docs/020-architecture/021-sync-and-conflict-resolution.md)
- **Database (`docs/030-database/`)**
  - [Domain Data Model](./docs/030-database/030-data-model.md)
  - [Cloud Sync SQL Schema (PostgreSQL)](./docs/030-database/031-sql-cloud-sync-schema.md)
  - [Offline Local SQL Schema & Sync Tables (SQLite)](./docs/030-database/032-sql-offline-local-schema.md)
- **Formatting (`docs/zz-formatting/`)**
  - [Doc Formatting & Naming Guide (`zz-000`)](./docs/zz-formatting/zz-000-doc-formatting-guide.md)

---

## Tech Stack

- **Framework:** Vue 3 (`^3.5`) + TypeScript (`~6.0`)
- **Build Tool:** Vite (`^8.4`)
- **Routing:** Vue Router (`^5.7`)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide Vue (`lucide-vue-next`)
- **Motion:** Framer Motion (`^15.0`)
- **Testing:** Vitest (unit) & Playwright (end-to-end)
- **Linting & Formatting:** Oxlint, ESLint, Prettier
- **Package Manager:** pnpm (Node `^22.18.0 || >=24.12.0`)

---

## Project Structure

```text
whatwasit-app/
├── docs/
│   ├── 000-overview/      # Index & full product concept
│   ├── 010-planning/      # Roadmap, MVP plan & platform capture plan
│   ├── 020-architecture/  # System architecture & sync/conflict design
│   ├── 030-database/      # Data model, Cloud SQL & Offline Local SQL schemas
│   └── zz-formatting/     # Doc formatting & naming conventions (zz-000)
├── e2e/                   # Playwright end-to-end tests
├── public/                # Static public assets
├── src/
│   ├── assets/            # Stylesheets and brand assets (logos, icons)
│   ├── components/        # Reusable Vue components and unit tests
│   ├── App.vue            # Root application component
│   └── main.ts            # Application entry point
├── index.html             # HTML entry point
├── package.json           # Dependencies and scripts
├── vite.config.ts         # Vite configuration
├── vitest.config.ts       # Vitest configuration
└── playwright.config.ts   # Playwright configuration
```

---

## Getting Started

### Prerequisites

- **Node.js** `^22.18.0` or `>=24.12.0`
- **pnpm**

### Installation

```sh
pnpm install
```

### Development

```sh
pnpm dev
```

### Build & Preview

```sh
# Type-check and build for production
pnpm build

# Preview production build locally
pnpm preview
```

### Testing

```sh
# Run unit tests (Vitest)
pnpm test:unit

# Install Playwright browsers (first time only)
npx playwright install

# Run end-to-end tests (Playwright)
pnpm test:e2e
```

### Code Quality

```sh
# Type-check with vue-tsc
pnpm type-check

# Lint with Oxlint + ESLint
pnpm lint

# Format source files with Prettier
pnpm format
```

---

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) with [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (disable Vetur if installed).
