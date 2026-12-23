import { computed, ref } from 'vue'
import type { Component } from 'vue'
import type { Router } from 'vue-router'
import {
  BellRing,
  BookOpen,
  Calendar,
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
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  Vault,
  Wifi,
} from 'lucide-vue-next'

export interface TourStep {
  id: string
  route: string
  target: string
  mobileTarget?: string
  badge: string
  title: string
  mobileTitle?: string
  description: string
  mobileDescription?: string
  tip: string
  mobileTip?: string
  icon: Component
  mobileOnly?: boolean
}

export interface ResolvedTourStep {
  id: string
  route: string
  target: string
  badge: string
  title: string
  description: string
  tip: string
  icon: Component
}

// Arranged in exact top-to-bottom Sidebar order, explaining every feature's CRUD, filters, and controls
export const ALL_TOUR_STEPS: TourStep[] = [
  // ==================== 0. MOBILE MENU (MOBILE/TABLET ONLY) ====================
  {
    id: 'mobile-menu',
    route: '/dashboard',
    target: '[data-tour="mobile-menu-btn"]',
    badge: 'Mobile · Navigation',
    title: 'Open Your Vault Drawer',
    description:
      'Tap the menu button anytime to slide open your Workspace links, expandable Vault Spaces, Sync status, and Account menu.',
    tip: 'We’ll open the drawer automatically whenever a guide step points inside it.',
    icon: Menu,
    mobileOnly: true,
  },

  // ==================== 1. QUICK CAPTURE (CREATE) ====================
  {
    id: 'quick-capture',
    route: '/dashboard',
    target: '[data-tour="quick-capture"]',
    mobileTarget: '[data-tour="mobile-quick-capture"]',
    badge: 'Capture · Create',
    title: 'Quick Capture Anything',
    description:
      'Create new memories from gallery photos, camera snaps, clipboard screenshots (Ctrl+V), website links, or voice notes. Choose a Vault Space and a flexible Detail Type (₱ Price, Hours/Duration, Location, Schedule, or Metric).',
    mobileDescription:
      'Tap Quick Capture right here to snap a photo with your camera, pick from your gallery, save a link, or record a voice note with flexible details like ₱ Price or OJT hours.',
    tip: 'Detail Type auto-adapts to your chosen Space (e.g., OJT Tracker → Hours, Shopping → ₱ Price).',
    mobileTip: 'Tap "Take Photo" or "Choose from Gallery" inside Quick Capture for instant OCR.',
    icon: Scan,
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

  // ==================== 2. MEMORY LIBRARY (BROWSE, FILTER, CRUD) ====================
  {
    id: 'nav-library',
    route: '/dashboard',
    target: '[data-tour="nav-library"]',
    badge: 'Section 1 · Memory Library',
    title: 'Your Home Memory Vault',
    description:
      'Memory Library holds every saved capture sorted newest-first, with a live total badge. Let’s explore its views, filters, and CRUD controls.',
    tip: 'You can also press Ctrl+K anytime to filter from the top Command Search bar.',
    mobileTip: 'Tap the top search bar anytime to quickly filter your saved memories.',
    icon: LayoutGrid,
  },
  {
    id: 'library-views',
    route: '/dashboard',
    target: '[data-tour="library-views"]',
    badge: 'Library · View Modes',
    title: 'Scattered, Slides, Grid & Board',
    description:
      'Switch between the Scattered photo board, Coverflow Card Slides, Paginated Grid, or jump straight into the full-screen Vault Board.',
    tip: 'Your newest capture is automatically highlighted with a "Newest" badge.',
    icon: SlidersHorizontal,
  },
  {
    id: 'library-filters',
    route: '/dashboard',
    target: '[data-tour="library-filters"]',
    badge: 'Library · Filtering',
    title: 'Filter by Timeframe & Space',
    description:
      'Narrow your Vault by Timeframe (Any Time, Today, Last 7 Days, Last 30 Days) and by Vault Space (Shopping, OJT Tracker, Food, Fitness, or custom spaces).',
    tip: 'Timeframe defaults to "Any Time" while keeping newest captures highlighted first.',
    icon: Calendar,
  },
  {
    id: 'memory-card',
    route: '/dashboard',
    target: '[data-tour="memory-card"]',
    badge: 'Library · Read & Inspect',
    title: 'Visual Memory Cards',
    description:
      'Click any card to inspect its full image, OCR text, tags, location, and dynamic detail badge (₱ price, 8 hrs, 5.2 km, etc.).',
    tip: 'Pagination at the bottom keeps large vaults fast and easy to browse.',
    icon: Compass,
  },
  {
    id: 'library-crud',
    route: '/dashboard',
    target: '[data-tour="library-crud"]',
    badge: 'Library · Update & Delete',
    title: 'Edit & Delete Memories (CRUD)',
    description:
      'Use the Pencil button to edit title, Vault Space, Detail Type/value, notes, tags, or replace/remove the photo. Use the Trash button to safely delete with confirmation.',
    tip: 'Editing or deleting a memory syncs live across Vault Board, Collections, and Connections.',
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
    mobileTip: 'Edit and Delete icons stay visible on every card for easy one-handed touch control.',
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

  // ==================== 6B. DEVICE FILES (LOCAL FILE ORGANIZER & MONITOR) ====================
  {
    id: 'nav-local-files',
    route: '/dashboard/local-files',
    target: '[data-tour="nav-local-files"]',
    badge: 'Section 6 · Device Files',
    title: 'Auto-Organize Device Downloads',
    description:
      'Connect your computer or Electron Desktop App to automatically sort downloaded PDFs, PNGs, JPGs, videos, and archives into dated category folders.',
    tip: 'Use the Desktop App for 1-click root Downloads monitoring, or pick any subfolder in Chrome/Edge.',
    icon: FolderSync,
  },
  {
    id: 'local-files-connect',
    route: '/dashboard/local-files',
    target: '[data-tour="local-files-connect"]',
    badge: 'Device Files · Live Connection',
    title: 'Connect Folder & Toggle Auto-Organize',
    description:
      'Link your Downloads folder, turn on the Auto-Organize switch for real-time sorting, or click "Organize Now" to sort loose files into YYYY-MM / Category / YYYY-MM-DD_001_file folders.',
    tip: 'Incomplete browser downloads (.crdownload / .part) are automatically skipped until finished.',
    icon: FolderSync,
  },
  {
    id: 'local-files-categories',
    route: '/dashboard/local-files',
    target: '[data-tour="local-files-categories"]',
    badge: 'Device Files · Smart Categories',
    title: 'Filter by File Category',
    description:
      'Click any category card (PDFs & Documents, Images & Screenshots, Videos & Audio, Archives & Installers, Other Files) to filter your organized device files instantly.',
    tip: 'Click an active category card again to show all file types.',
    icon: FolderKanban,
  },
  {
    id: 'local-files-list',
    route: '/dashboard/local-files',
    target: '[data-tour="local-files-list"]',
    badge: 'Device Files · Monitor & Vault Link',
    title: 'Track Sequential Files & Add to Vault',
    description:
      'Search by filename or filter by YYYY-MM date, watch live auto-sorted activity on the right, and click "Add to Vault" on any file to save it into your Memory Vault.',
    tip: 'In the Electron Desktop App, click the external icon to open any organized file directly on your PC.',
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

  // ==================== 8. VAULT SPACES & OFFLINE SYNC ====================
  {
    id: 'vault-spaces',
    route: '/dashboard',
    target: '[data-tour="vault-spaces"]',
    badge: 'Sidebar · Expandable Spaces',
    title: 'Quick Space Filtering & Create',
    description:
      'Click any Space (Shopping, OJT Tracker, Food, Fitness…) to filter immediately, expand "More spaces", or click + to create a brand-new custom Space.',
    tip: 'Spaces are completely expandable to fit your workflow.',
    icon: Hash,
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
    .filter((s) => (mobile ? true : !s.mobileOnly))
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
      ? '/dashboard'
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
