import { computed, ref } from 'vue'
import type { Router } from 'vue-router'
import {
  BellRing,
  BookOpen,
  Calendar,
  Clapperboard,
  Cloud,
  Compass,
  CreditCard,
  Download,
  FolderKanban,
  FolderPlus,
  FolderSync,
  GripVertical,
  HardDrive,
  Hash,
  LayoutGrid,
  Link2,
  Menu,
  Network,
  Pencil,
  Scan,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  Vault,
  Wifi,
} from 'lucide-vue-next'
import type { ResolvedTourStep, TourStep } from '@/@types/ui'

export type { ResolvedTourStep, TourStep }

// Arranged in exact top-to-bottom Sidebar order, explaining every feature's CRUD, filters, and controls
export const ALL_TOUR_STEPS: TourStep[] = [
  // ==================== 0. MOBILE BOTTOM NAV & ALL APPS HUB (MOBILE/TABLET ONLY) ====================
  {
    id: 'mobile-bottom-nav',
    route: '/dashboard',
    target: '[data-tour="mobile-bottom-nav"]',
    badge: 'Mobile · Bottom Navigation',
    title: 'Native Mobile App Navigation',
    description:
      'Switch instantly between Memory Feed, Recall Search, Local Vault, and your Profile right from the curved bottom navigation bar.',
    tip: 'Your core features are always one thumb-tap away at the bottom of the screen.',
    icon: Menu,
    mobileOnly: true,
  },
  {
    id: 'mobile-all-apps',
    route: '/dashboard',
    target: '[data-tour="mobile-hub-btn"]',
    badge: 'Mobile · All Apps Hub',
    title: 'All Apps, Quick Capture & Vault AI',
    description:
      'Tap the elevated center + button anytime to open Quick Capture, WhatWasIT? AI (full-page), Memory Library, Vault Board, Memory Book, Collections, Connections, My Computer, and your Vault Spaces.',
    tip: 'You can also toggle Cloud Sync or create a new Vault Space right inside the All Apps launcher.',
    icon: Scan,
    mobileOnly: true,
  },

  // ==================== 1. QUICK CAPTURE (CREATE — DESKTOP SIDEBAR) ====================
  {
    id: 'quick-capture',
    route: '/dashboard',
    target: '[data-tour="quick-capture"]',
    badge: 'Capture · Create',
    title: 'Quick Capture Anything',
    description:
      'Create new memories from gallery photos, camera snaps, clipboard screenshots (Ctrl+V), website links, or voice notes. Choose a Vault Space and a flexible Detail Type (₱ Price, Hours/Duration, Location, Schedule, or Metric).',
    tip: 'Detail Type auto-adapts to your chosen Space (e.g., Shopping → ₱ Price).',
    icon: Scan,
    desktopOnly: true,
  },

  // ==================== 1B. GLOBAL QUICK SEARCH ====================
  {
    id: 'global-search',
    route: '/dashboard',
    target: '[data-tour="global-search"]',
    badge: 'Navbar · Quick Search',
    title: 'Instant Quick Search',
    description:
      'Type any keyword, price, OJT hours, or tag right in the top bar to filter your memories, collections, and connections live from any page.',
    mobileDescription:
      'Tap this top search bar anytime to filter your saved memories, collections, and threads live by keyword, price, or hours.',
    tip: 'Keyboard shortcut: Press Ctrl+K from anywhere in the dashboard.',
    mobileTip: 'Tap the X button inside the bar to clear your search immediately.',
    icon: Search,
  },

  // ==================== 2. MEMORY FEED (DEFAULT LANDING, SWIPE REELS & PRIVATE SHARING) ====================
  {
    id: 'nav-feed',
    route: '/dashboard',
    target: '[data-tour="nav-feed"]',
    badge: 'Section 1 · Memory Feed',
    title: 'Your Vertical Memory Feed',
    description:
      'Memory Feed is your default home view — scroll or swipe vertically through all your saved screenshots, photos, and notes with smooth reel transitions.',
    tip: 'Use mouse wheel, ↑ / ↓ arrow keys, or swipe on mobile to glide through memories.',
    icon: Clapperboard,
    desktopOnly: true,
  },
  {
    id: 'feed-tabs',
    route: '/dashboard',
    target: '[data-tour="feed-tabs"]',
    badge: 'Feed · Private Sharing',
    title: 'My Vault, Shared with Me & Shared by You',
    description:
      'Switch between your own memories, memories other WhatWasIT? users shared privately with you, and memories you shared to specific people.',
    tip: 'Only Cloud Synced memories can be shared privately — no public links.',
    icon: Share2,
  },
  {
    id: 'feed-filters',
    route: '/dashboard',
    target: '[data-tour="feed-filters"]',
    badge: 'Feed · Local vs Cloud',
    title: 'Filter Local Only & Cloud Synced',
    description:
      'Instantly see which memories are stored strictly on your device (Local) vs backed up in Cloud Sync (Cloud), and filter by Space or open the More filter modal.',
    tip: 'Every memory card shows its live Local Only or Cloud Synced status badge.',
    icon: Cloud,
  },
  {
    id: 'feed-stage',
    route: '/dashboard',
    target: '[data-tour="feed-stage"]',
    badge: 'Feed · Quick Actions',
    title: 'Share, Edit, Capture & Inspect',
    description:
      'Tap Share to send a Cloud Synced memory privately to a specific user, Edit to update details, or Capture to add a new save — with full details and Up Next on the right.',
    tip: 'On mobile, swipe up/down directly on the feed card for smooth spring-snap transitions.',
    icon: Clapperboard,
  },

  // ==================== 2B. MEMORY LIBRARY (BROWSE, FILTER, CRUD) ====================
  {
    id: 'nav-library',
    route: '/dashboard/library',
    target: '[data-tour="nav-library"]',
    badge: 'Section 2 · Memory Library',
    title: 'Grid & Slides Library',
    description:
      'Memory Library holds every saved capture sorted newest-first in Grid, Slides, or Vault Board view — with live Local Only / Cloud Synced pills and Share controls.',
    tip: 'You can also press Ctrl+K anytime to filter from the top Command Search bar.',
    mobileTip: 'Tap the top search bar anytime to quickly filter your saved memories.',
    icon: LayoutGrid,
    desktopOnly: true,
  },
  {
    id: 'library-views',
    route: '/dashboard/library',
    target: '[data-tour="library-views"]',
    badge: 'Library · View Modes',
    title: 'Grid, Slides, Feed & Board',
    description:
      'Switch between Paginated Grid, Coverflow Card Slides, vertical Memory Feed, or jump straight into the full-screen Vault Board.',
    tip: 'Your newest capture is automatically highlighted with a "Newest" badge.',
    icon: SlidersHorizontal,
  },
  {
    id: 'library-filters',
    route: '/dashboard/library',
    target: '[data-tour="library-filters"]',
    badge: 'Library · Filtering',
    title: 'Filter by Timeframe & Space',
    description:
      'Narrow your Vault by Timeframe (Any Time, Today, Last 7 Days, Last 30 Days) and by Vault Space (Shopping, Food, Fitness, or custom spaces).',
    tip: 'Timeframe defaults to "Any Time" while keeping newest captures highlighted first.',
    icon: Calendar,
  },
  {
    id: 'memory-card',
    route: '/dashboard/library',
    target: '[data-tour="memory-card"]',
    badge: 'Library · Read & Inspect',
    title: 'Visual Memory Cards',
    description:
      'Click any card to inspect its full image, OCR text, tags, location, sync badge, and dynamic detail pill (₱ price, duration, location, etc.).',
    tip: 'Pagination at the bottom keeps large vaults fast and easy to browse.',
    icon: Compass,
  },
  {
    id: 'library-crud',
    route: '/dashboard/library',
    target: '[data-tour="library-crud"]',
    badge: 'Library · Update & Delete',
    title: 'Share, Edit & Delete Memories',
    description:
      'Use Share to send Cloud Synced items to specific users, Pencil to edit title/space/notes/photo, and Trash to safely delete with confirmation.',
    tip: 'Changes sync live across Memory Feed, Vault Board, Collections, and Connections.',
    icon: Pencil,
  },

  // ==================== 3. VAULT BOARD (FILTER, DRAG & DROP, CRUD) ====================
  {
    id: 'nav-board',
    route: '/dashboard/vault-board',
    target: '[data-tour="nav-board"]',
    badge: 'Section 2 · Vault Board',
    title: 'Categorized Space Lanes',
    description:
      'Vault Board displays all your Vault Spaces side-by-side (and stacks cleanly on mobile/tablet) so you can organize captures visually.',
    tip: 'Even empty Spaces appear as drop lanes so you can organize into them right away.',
    icon: Vault,
    desktopOnly: true,
  },
  {
    id: 'board-filters',
    route: '/dashboard/vault-board',
    target: '[data-tour="board-filters"]',
    badge: 'Vault Board · Filtering',
    title: 'Filter Board Lanes',
    description:
      'Focus the board on a specific Timeframe or a single Vault Space using the top dropdown filters.',
    tip: 'Combine with the top search bar to find and move specific captures quickly.',
    icon: Calendar,
  },
  {
    id: 'vault-board-lane',
    route: '/dashboard/vault-board',
    target: '[data-tour="vault-board-lane"]',
    badge: 'Vault Board · Drag & Drop CRUD',
    title: 'Drag Cards to Recategorize',
    mobileTitle: 'Tap Cards to Move Spaces',
    description:
      'Drag any card from one Space lane and drop it into another to update its Space instantly. Click any card to inspect, edit, delete, or tap "Move to Space" pills on mobile.',
    mobileDescription:
      'Your Vault Spaces stack cleanly for scrolling on mobile. Tap any memory card to inspect it and use the one-tap "Move to Space" pills to recategorize it instantly.',
    tip: 'Curved arrows visually connect cards within and across your Spaces.',
    mobileTip:
      'Edit and Delete icons stay visible on every card for easy one-handed touch control.',
    icon: Vault,
  },

  // ==================== 3B. MEMORY BOOK (CATEGORY PORTFOLIO COMPILATION) ====================
  {
    id: 'nav-book',
    route: '/dashboard/book',
    target: '[data-tour="nav-book"]',
    badge: 'Section 3 · Memory Book',
    title: 'Compile Any Space into a Book',
    description:
      'Turn any Vault Space (like OJT Tracker, Food, or Shopping) into its own personal photo portfolio & event compilation book.',
    tip: 'You can also click "Compile Book" directly from Memory Library or any Vault Board lane.',
    icon: BookOpen,
    desktopOnly: true,
  },
  {
    id: 'book-controls',
    route: '/dashboard/book',
    target: '[data-tour="book-controls"]',
    badge: 'Memory Book · Space & Order',
    title: 'Switch Category Books & Timeline',
    description:
      'Pick which Vault Space book to view and organize pages Chronologically (Oldest → Newest), Newest First, or in your own Custom Drag Order.',
    tip: 'Use "Download Book" on the top right to save as PDF, offline HTML book, or JSON.',
    icon: Download,
  },
  {
    id: 'book-cover',
    route: '/dashboard/book',
    target: '[data-tour="book-cover"]',
    badge: 'Memory Book · Interactive 3D Book',
    title: 'Edit Cover & Flip Real Pages',
    description:
      'Customize the cover title and caption right on the cover, click "Open Book" below to swing it open in 3D, and flip or swipe spreads just like a real album.',
    tip: 'Click any page text inside the open book to quick-edit, or use the Pencil icon for full edit.',
    mobileTip: 'Swipe left or right directly on the book to open the cover and flip pages.',
    icon: BookOpen,
  },
  {
    id: 'book-organizer',
    route: '/dashboard/book',
    target: '[data-tour="book-organizer"]',
    badge: 'Memory Book · Drag Sequence',
    title: 'Reorder Pages Anytime',
    description:
      'Drag and drop cards in the sequence strip (or tap the left/right arrows on mobile) to arrange your story in any custom order.',
    tip: 'Click any card in the strip to flip straight to that page inside the book.',
    icon: GripVertical,
  },

  // ==================== 4. RECALL SEARCH (DYNAMIC SEARCH & FILTER) ====================
  {
    id: 'nav-recall',
    route: '/dashboard/recall',
    target: '[data-tour="nav-recall"]',
    badge: 'Section 3 · Recall Search',
    title: 'Search by What You Remember',
    description:
      'Recall Search lets you find captures using imperfect descriptions — not just exact titles.',
    tip: 'It searches titles, personal notes, OCR text, tags, spaces, and locations together.',
    icon: Search,
    desktopOnly: true,
  },
  {
    id: 'recall-search-box',
    route: '/dashboard/recall',
    target: '[data-tour="recall-search-box"]',
    badge: 'Recall · Natural Query',
    title: 'Dynamic Keyword & Synonym Matching',
    description:
      'Type clues like "black keyboard last week", "shoes", or "8 hrs". Synonyms (like shoes → sneakers) and relative dates ("last week") are parsed automatically.',
    tip: 'Use the Timeframe dropdown on the right to further narrow older or recent results.',
    icon: Search,
  },
  {
    id: 'recall-result',
    route: '/dashboard/recall',
    target: '[data-tour="recall-result"]',
    badge: 'Recall · Highlighted Matches',
    title: 'Inline Highlights & Lazy Loading',
    description:
      'Matched keywords highlight directly inside titles, notes, and OCR lines. Click any result to inspect its full details, and scroll to lazy-load more batches smoothly.',
    tip: 'Works offline locally without needing cloud access.',
    icon: Compass,
  },

  // ==================== 5. COLLECTIONS (FILTER, CREATE, LINK/UNLINK, DELETE) ====================
  {
    id: 'nav-collections',
    route: '/dashboard/collections',
    target: '[data-tour="nav-collections"]',
    badge: 'Section 4 · Collections',
    title: 'Goal & Project Collections',
    description:
      'Collections group memories from different Spaces into curated boards (like Weekend Plans or Things I Want to Buy) without moving their primary Space.',
    tip: 'One memory can be linked to multiple Collections at the same time.',
    icon: FolderKanban,
    desktopOnly: true,
  },
  {
    id: 'collections-tabs',
    route: '/dashboard/collections',
    target: '[data-tour="collections-tabs"]',
    badge: 'Collections · Filter Tabs',
    title: 'All, Personal & Suggested',
    description:
      'Filter between all collections, your Personal boards, or app-Suggested collections that you can promote to Personal with one click.',
    tip: 'Use "New Collection" on the right to create a board and pick memories immediately.',
    icon: FolderPlus,
  },
  {
    id: 'collection-card',
    route: '/dashboard/collections',
    target: '[data-tour="collection-card"]',
    badge: 'Collections · Link & CRUD',
    title: 'Open, Link, Unlink & Delete',
    description:
      'Each card shows a live 3-photo preview from its newest linked memories. Click a card to link/unlink any Vault memory, save Suggested boards, or delete the collection.',
    tip: 'Deleting a collection only removes the grouping — your Vault memories stay safe.',
    icon: FolderKanban,
  },

  // ==================== 6. CONNECTIONS (AUTO & MANUAL THREADS) ====================
  {
    id: 'nav-connections',
    route: '/dashboard/connections',
    target: '[data-tour="nav-connections"]',
    badge: 'Section 5 · Connections',
    title: 'Connected Research Threads',
    description:
      'Connections spots scattered captures that share tags or topics and ties them together into visual research threads.',
    tip: 'Great for comparing prices, desk gear, trip stops, or study guides side-by-side.',
    icon: Network,
    desktopOnly: true,
  },
  {
    id: 'connections-create',
    route: '/dashboard/connections',
    target: '[data-tour="connections-create"]',
    badge: 'Connections · Manual Link CRUD',
    title: 'Link Memories Manually',
    description:
      'Click "Link Memories" to connect any 2+ captures with a reason (Price comparison, Same itinerary, Companion item, etc.), or filter tabs by All, Auto-Detected, and Manual Links.',
    tip: 'Manual threads can be deleted anytime without affecting your saved memories.',
    icon: Link2,
  },
  {
    id: 'connection-thread',
    route: '/dashboard/connections',
    target: '[data-tour="connection-thread"]',
    badge: 'Connections · Promote Thread',
    title: 'Turn Threads into Collections',
    description:
      'Follow the arrow-linked memory nodes in each thread, and click "Save as Collection" to turn any thread into a permanent Collection in one click.',
    tip: 'Add matching #tags when editing memories to auto-link them into new threads.',
    icon: Network,
  },

  // ==================== 6B. LOCAL VAULT (CUSTOM FILE ORGANIZER & MONITOR) ====================
  {
    id: 'nav-local-files',
    route: '/dashboard/local-files',
    target: '[data-tour="nav-local-files"]',
    badge: 'Section 6 · Local Vault',
    title: 'Organize Device Files Your Way',
    description:
      'Connect your Downloads or device folder to sort PDFs, PNGs, JPGs, and docs by custom name keyword rules, A–Z folders, file type, or date — and rename or move files directly on disk.',
    tip: 'Click "Customize Rules" to set your own root folder name, keyword rules, and filename style.',
    icon: FolderSync,
    desktopOnly: true,
  },
  {
    id: 'local-files-connect',
    route: '/dashboard/local-files',
    target: '[data-tour="local-files-connect"]',
    badge: 'Local Vault · Live Connection',
    title: 'Connect Folder & Toggle Auto-Organize',
    description:
      'Link your Downloads folder, turn on Auto-Organize for real-time sorting, or click "Organize Now" to sort loose files using your chosen rules.',
    tip: 'Incomplete browser downloads (.crdownload / .part) are automatically skipped until finished.',
    icon: FolderSync,
  },
  {
    id: 'local-files-categories',
    route: '/dashboard/local-files',
    target: '[data-tour="local-files-categories"]',
    badge: 'Local Vault · Dynamic Folders',
    title: 'Filter by Custom or Auto Folders',
    description:
      'Click any folder card (your custom keyword folders, A–Z folders, or file categories) to filter your organized device files instantly.',
    tip: 'Click an active folder card again to show all organized files.',
    icon: FolderKanban,
  },
  {
    id: 'local-files-list',
    route: '/dashboard/local-files',
    target: '[data-tour="local-files-list"]',
    badge: 'Local Vault · Custom Edit & Vault Link',
    title: 'Rename, Move & Add to Vault',
    description:
      'Search by filename, choose how many files to display (30–200 or All), click Edit to rename or move any file to a custom folder on disk, or click "Add to Vault".',
    tip: 'In the Desktop App, click the external icon to open any organized file directly on your PC.',
    icon: HardDrive,
  },
  {
    id: 'nav-my-computer',
    route: '/dashboard/my-computer',
    target: '[data-tour="nav-my-computer"]',
    badge: 'Section 7 · My Computer',
    title: 'Strictly-Local Visual File Explorer',
    description:
      'Browse, preview, and navigate your laptop folders right inside WhatWasIT? without opening your OS File Manager — 100% local and never uploaded.',
    tip: 'Pin favorite folders, select multiple items, and preview images, PDFs, and code instantly.',
    icon: HardDrive,
  },

  // ==================== 7. RESURFACING (TABS, SCHEDULE, SNOOZE, THROWBACKS) ====================
  {
    id: 'nav-resurfacing',
    route: '/dashboard/resurfacing',
    target: '[data-tour="nav-resurfacing"]',
    badge: 'Section 6 · Resurfacing',
    title: 'Rediscover Older Captures',
    description:
      'Resurfacing gently reminds you of older saves, price watches, and unfinished collections so great finds never get buried.',
    tip: 'The sidebar badge tracks your active prompts in real time.',
    icon: BellRing,
    desktopOnly: true,
  },
  {
    id: 'resurfacing-schedule',
    route: '/dashboard/resurfacing',
    target: '[data-tour="resurfacing-schedule"]',
    badge: 'Resurfacing · Schedule Control',
    title: 'Set Your Cadence & Tabs',
    description:
      'Choose Daily, Weekly, Monthly, or Manual only here, and use the Active / Snoozed / Reviewed tabs on the left to manage your queue.',
    tip: 'Scroll down on this page to browse Throwbacks from captures saved 12+ days ago.',
    icon: Calendar,
  },
  {
    id: 'resurfacing-card',
    route: '/dashboard/resurfacing',
    target: '[data-tour="resurfacing-card"]',
    badge: 'Resurfacing · Prompt Actions',
    title: 'Open, Snooze, Dismiss or Restore',
    description:
      'Jump straight to the linked memory or collection with Open, Snooze it for later, mark "Got it" when reviewed, or Restore it anytime from the Snoozed/Reviewed tabs.',
    tip: 'You stay in complete control of what resurfaces and when.',
    icon: BellRing,
  },

  // ==================== 8. VAULT SPACES & OFFLINE SYNC (DESKTOP SIDEBAR) ====================
  {
    id: 'vault-spaces',
    route: '/dashboard',
    target: '[data-tour="vault-spaces"]',
    badge: 'Sidebar · Expandable Spaces',
    title: 'Quick Space Filtering & Create',
    description:
      'Click any Space (Shopping, Food, Fitness…) to filter immediately, expand "More spaces", or click + to create a brand-new custom Space.',
    tip: 'Spaces are completely expandable to fit your workflow.',
    icon: Hash,
    desktopOnly: true,
  },
  {
    id: 'sidebar-plan',
    route: '/dashboard',
    target: '[data-tour="sidebar-plan"]',
    badge: 'Sidebar · Cloud Plan',
    title: 'Track Cloud Storage & Upgrade',
    description:
      'See your current plan (Free 250 MB cloud sync, Vault Plus 5 GB, or Vault Max 20 GB) and live cloud usage bar at a glance. Click Upgrade anytime to expand storage.',
    tip: 'Local offline storage on your own device is always unlimited and free.',
    icon: CreditCard,
    desktopOnly: true,
  },
  {
    id: 'sync-status',
    route: '/dashboard',
    target: '[data-tour="sync-status"]',
    badge: 'Sidebar · Offline-First Sync',
    title: 'Toggle Synced / Offline Mode',
    description:
      'Switch between Local + Cloud Synced and pure Offline mode right here. Click your profile row below to open Settings or Log Out safely.',
    tip: 'Everything works fast locally even when you have zero internet connection.',
    icon: Wifi,
    desktopOnly: true,
  },

  // ==================== 9. SETTINGS (ALL 4 TABS EXPLAINED LIVE) ====================
  {
    id: 'settings-profile',
    route: '/dashboard/settings?tab=profile',
    target: '[data-tour="settings-profile"]',
    badge: 'Settings · Profile CRUD',
    title: 'Edit Your Profile & Photo',
    description:
      'Upload or remove your custom avatar photo, and update your Display Name, Email Address, and Bio. Changes update immediately across your Vault and save locally.',
    tip: 'Use Discard anytime to revert unsaved edits before clicking Save Profile.',
    icon: UserRound,
  },
  {
    id: 'settings-security',
    route: '/dashboard/settings?tab=security',
    target: '[data-tour="settings-security"]',
    badge: 'Settings · Security',
    title: 'Change Password & Vault Lock',
    description:
      'Update your password with live 4-rule strength checks (length, uppercase, lowercase, special character) and live confirmation matching, plus view active sessions and toggle the Vault Unlock lock.',
    tip: 'Toggle "Require Vault Unlock Animation" below to control the 3D chest key unlock.',
    icon: ShieldCheck,
  },
  {
    id: 'settings-vault',
    route: '/dashboard/settings?tab=vault',
    target: '[data-tour="settings-vault"]',
    badge: 'Settings · Vault & Spaces CRUD',
    title: 'Preferences & Manage Spaces',
    description:
      'Configure your Primary Capture Device, Resurfacing Schedule, and Offline/Synced mode — and scroll down to Add, Rename, or Delete custom Vault Spaces anytime.',
    tip: 'Renaming a Space automatically updates every memory inside it.',
    icon: SlidersHorizontal,
  },
  {
    id: 'settings-billing',
    route: '/dashboard/settings?tab=billing',
    target: '[data-tour="settings-billing"]',
    badge: 'Settings · Plan & Cloud',
    title: 'Expand Cloud Sync Storage',
    description:
      'Monitor your live cloud sync quota (250 MB Free), switch between Monthly and Yearly (-17%) billing, and upgrade to Vault Plus (5 GB · ₱129/mo) or Vault Max (20 GB · ₱299/mo).',
    tip: 'Exceeding the free cloud limit never locks your local captures — offline stays unlimited.',
    icon: CreditCard,
  },
  {
    id: 'settings-data',
    route: '/dashboard/settings?tab=data',
    target: '[data-tour="settings-data"]',
    badge: 'Settings · Data & Storage',
    title: 'Vault Summary & JSON Backup',
    description:
      'Review live counts of your Memories, Collections, and Spaces, download a portable JSON backup of your entire Vault, or clear cached local preferences.',
    tip: 'You’re all set! Replay "Full Vault Tour" or "Tour This Page" anytime from the top Guide button.',
    icon: HardDrive,
  },
]

const TOUR_STORAGE_KEY = 'whatwasit_dashboard_tour_seen_v1'

const isTourActive = ref(false)
const activeSteps = ref<ResolvedTourStep[]>([])
const currentIndex = ref(0)

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 1024
}

function buildStepsForViewport(steps: TourStep[]): ResolvedTourStep[] {
  const mobile = isMobileViewport()
  return steps
    .filter((s) => (mobile ? !s.desktopOnly : !s.mobileOnly))
    .map((s) => ({
      id: s.id,
      route: s.route,
      target: mobile && s.mobileTarget ? s.mobileTarget : s.target,
      badge: s.badge,
      title: mobile && s.mobileTitle ? s.mobileTitle : s.title,
      description: mobile && s.mobileDescription ? s.mobileDescription : s.description,
      tip: mobile && s.mobileTip ? s.mobileTip : s.tip,
      icon: s.icon,
    }))
}

export function useVaultTour() {
  const currentStep = computed<ResolvedTourStep | null>(
    () => activeSteps.value[currentIndex.value] ?? null,
  )
  const totalSteps = computed(() => activeSteps.value.length)
  const isFirstStep = computed(() => currentIndex.value === 0)
  const isLastStep = computed(() => currentIndex.value >= activeSteps.value.length - 1)

  async function navigateForStep(router: Router, step: ResolvedTourStep | null) {
    if (!step) return
    if (router.currentRoute.value.fullPath !== step.route) {
      await router.push(step.route)
    }
  }

  async function startFullTour(router: Router) {
    activeSteps.value = buildStepsForViewport(ALL_TOUR_STEPS)
    currentIndex.value = 0
    isTourActive.value = true
    await navigateForStep(router, activeSteps.value[0] ?? null)
  }

  async function startPageTour(router: Router) {
    const currentPath = router.currentRoute.value.path
    const normalizedPath = currentPath.startsWith('/dashboard/space/')
      ? '/dashboard/library'
      : currentPath.startsWith('/dashboard/book/')
        ? '/dashboard/book'
        : currentPath
    const matching = ALL_TOUR_STEPS.filter((s) => s.route.split('?')[0] === normalizedPath)
    activeSteps.value = buildStepsForViewport(matching.length > 0 ? matching : ALL_TOUR_STEPS)
    currentIndex.value = 0
    isTourActive.value = true
    await navigateForStep(router, activeSteps.value[0] ?? null)
  }

  async function nextStep(router: Router) {
    if (isLastStep.value) {
      endTour()
      return
    }
    currentIndex.value += 1
    await navigateForStep(router, currentStep.value)
  }

  async function prevStep(router: Router) {
    if (isFirstStep.value) return
    currentIndex.value -= 1
    await navigateForStep(router, currentStep.value)
  }

  function endTour() {
    isTourActive.value = false
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, '1')
    } catch {
      // Ignore storage errors
    }
  }

  function hasSeenTour(): boolean {
    try {
      return localStorage.getItem(TOUR_STORAGE_KEY) === '1'
    } catch {
      return false
    }
  }

  return {
    isTourActive,
    activeSteps,
    currentIndex,
    currentStep,
    totalSteps,
    isFirstStep,
    isLastStep,
    startFullTour,
    startPageTour,
    nextStep,
    prevStep,
    endTour,
    hasSeenTour,
  }
}
