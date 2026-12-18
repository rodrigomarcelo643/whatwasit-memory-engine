import { computed, ref } from 'vue'
import type { MemoryDetailKind } from '@/utils/memoryDetails'
import fitnessImg from '@/assets/samples/capture-fitness.jpg'
import keyboardImg from '@/assets/samples/capture-keyboard.jpg'
import ojtImg from '@/assets/samples/capture-ojt.jpg'
import ramenImg from '@/assets/samples/capture-ramen.jpg'
import sneakersImg from '@/assets/samples/capture-sneakers.jpg'
import tutorialImg from '@/assets/samples/capture-tutorial.jpg'

export interface DemoMemory {
  id: string
  title: string
  category: string
  source: string
  savedAgo: string
  savedDaysAgo: number
  createdAtMs: number
  price?: string
  detailKind?: MemoryDetailKind
  location?: string
  ocrText: string
  notes: string
  tags: string[]
  image?: string
}

export type TimeRangeFilter = 'all' | 'today' | 'week' | 'month'

export interface DemoReminder {
  id: string
  prompt: string
  meta: string
  kind: 'memory' | 'collection' | 'connection'
  memoryId?: string
  targetRoute: string
  dismissed: boolean
  snoozed: boolean
}

export interface DemoCollection {
  id: string
  name: string
  description: string
  isSuggested: boolean
  memoryIds: string[]
  createdAt: string
}

export type VaultPlanId = 'free' | 'plus' | 'max'

export interface VaultPlanInfo {
  id: VaultPlanId
  name: string
  shortLabel: string
  monthlyPrice: string
  yearlyPrice: string
  yearlyNote?: string
  quotaMb: number
  quotaLabel: string
  deviceLimitLabel: string
}

export const VAULT_PLANS: Record<VaultPlanId, VaultPlanInfo> = {
  free: {
    id: 'free',
    name: 'Free Vault',
    shortLabel: 'Free',
    monthlyPrice: '₱0',
    yearlyPrice: '₱0',
    quotaMb: 250,
    quotaLabel: '250 MB',
    deviceLimitLabel: 'Up to 2 devices',
  },
  plus: {
    id: 'plus',
    name: 'Vault Plus',
    shortLabel: 'Plus',
    monthlyPrice: '₱129',
    yearlyPrice: '₱107',
    yearlyNote: 'Billed ₱1,290/year (2 months free)',
    quotaMb: 5 * 1024,
    quotaLabel: '5 GB',
    deviceLimitLabel: 'Unlimited devices',
  },
  max: {
    id: 'max',
    name: 'Vault Max',
    shortLabel: 'Max',
    monthlyPrice: '₱299',
    yearlyPrice: '₱249',
    yearlyNote: 'Billed ₱2,990/year (2 months free)',
    quotaMb: 20 * 1024,
    quotaLabel: '20 GB',
    deviceLimitLabel: 'Unlimited devices + 30d history',
  },
}

export interface DemoConnection {
  id: string
  title: string
  reason: string
  memoryIds: string[]
  createdAt: string
}

const DAY_MS = 86_400_000
const now = Date.now()

const initialized = ref(false)
const userName = ref('Demo User')
const userEmail = ref('demo@whatwasit.app')
const userBio = ref('Capturing everyday finds, OJT logs, and ideas offline.')
const userAvatar = ref<string | null>(null)
const primaryDevice = ref('Android')
const resurfacingFrequency = ref('Weekly')
const currentPlanId = ref<VaultPlanId>('free')
const isOfflineMode = ref(true)
const searchQuery = ref('')
const isCaptureModalOpen = ref(false)
const isAddSpaceModalOpen = ref(false)
const isVaultOpening = ref(false)
const vaultOpeningGreeting = ref('Welcome back')

const spaces = ref<string[]>([
  'Shopping',
  'OJT Tracker',
  'Places',
  'Learning',
  'Food',
  'Fitness',
  'Ideas',
  'Personal',
])

const memories = ref<DemoMemory[]>([
  {
    id: 'mem-ojt',
    title: 'OJT Hours Log — Week 4 DTR',
    category: 'OJT Tracker',
    source: 'Camera Photo',
    savedAgo: 'Today',
    savedDaysAgo: 0,
    createdAtMs: now - 3_600_000,
    price: '8 hrs',
    detailKind: 'duration',
    location: 'Frontend Dev Team',
    ocrText: 'Daily Time Record OJT Hours Log 8:00 AM - 5:00 PM Total 144/486 hrs',
    notes: 'Completed dashboard skeleton & modal refactor. Supervisor signed Week 4 sheet.',
    tags: ['ojt', 'hours', 'dtr'],
    image: ojtImg,
  },
  {
    id: 'mem-fit',
    title: 'Morning 5.2 km Tempo Run',
    category: 'Fitness',
    source: 'Watch Photo',
    savedAgo: '1d ago',
    savedDaysAgo: 1,
    createdAtMs: now - 1 * DAY_MS,
    price: '5.2 km',
    detailKind: 'metric',
    location: 'BGC Greenway',
    ocrText: '5.2 km 26:18 avg pace 5:03/km',
    notes: 'New personal best pace on morning loop before work.',
    tags: ['fitness', 'running', 'pr'],
    image: fitnessImg,
  },
  {
    id: 'mem-4',
    title: 'New Balance 9060 Sea Salt',
    category: 'Shopping',
    source: 'Store Photo',
    savedAgo: '2d ago',
    savedDaysAgo: 2,
    createdAtMs: now - 2 * DAY_MS,
    price: '₱8,495',
    detailKind: 'price',
    location: 'BGC Flagship',
    ocrText: 'New Balance 9060 Sea Salt US 9.5',
    notes: 'Super comfy colorway spotted on shelf.',
    tags: ['sneakers', 'shoes', 'wishlist'],
    image: sneakersImg,
  },
  {
    id: 'mem-1',
    title: 'Keychron Q1 Pro Matte Black',
    category: 'Shopping',
    source: 'TikTok Screenshot',
    savedAgo: '6d ago',
    savedDaysAgo: 6,
    createdAtMs: now - 6 * DAY_MS,
    price: '₱11,490',
    detailKind: 'price',
    ocrText: 'Wireless QMK/VIA Aluminum Mechanical Keyboard Hot-swappable',
    notes: 'Saw this in a minimalist desk tour. Wait for payday sale.',
    tags: ['keyboard', 'desk', 'wishlist'],
    image: keyboardImg,
  },
  {
    id: 'mem-2',
    title: 'Ramen Nagi — Westgate',
    category: 'Food',
    source: 'Camera Photo',
    savedAgo: '12d ago',
    savedDaysAgo: 12,
    createdAtMs: now - 12 * DAY_MS,
    location: 'Westgate Alabang',
    ocrText: 'Black King Tonkotsu Ramen Chashu Menu',
    notes: 'Alex recommended the Black King broth. Go before 7 PM.',
    tags: ['ramen', 'friends', 'dinner'],
    image: ramenImg,
  },
  {
    id: 'mem-3',
    title: 'React Native Reanimated Guide',
    category: 'Learning',
    source: 'Tutorial Screenshot',
    savedAgo: '3w ago',
    savedDaysAgo: 21,
    createdAtMs: now - 21 * DAY_MS,
    price: '45 mins',
    detailKind: 'duration',
    ocrText: 'useSharedValue withSpring layout animations App.tsx',
    notes: 'Great reference for smooth mobile sheet gestures.',
    tags: ['react-native', 'code', 'tutorial'],
    image: tutorialImg,
  },
  {
    id: 'mem-5',
    title: 'Minimalist Monitor Light Bar',
    category: 'Shopping',
    source: 'Website Link',
    savedAgo: '24d ago',
    savedDaysAgo: 24,
    createdAtMs: now - 24 * DAY_MS,
    price: '₱2,150',
    detailKind: 'price',
    ocrText: 'Asymmetric Desk Lamp USB-C Dimmer',
    notes: 'Pairs well with the Keychron desk setup.',
    tags: ['desk', 'lighting'],
    image: keyboardImg,
  },
  {
    id: 'mem-6',
    title: 'Weekend Kyoto Cafe List',
    category: 'Places',
    source: 'Saved Note',
    savedAgo: '26d ago',
    savedDaysAgo: 26,
    createdAtMs: now - 26 * DAY_MS,
    location: 'Kyoto · Arashiyama',
    ocrText: 'Arabica Coffee · Matcha House',
    notes: 'Save for next Japan trip itinerary.',
    tags: ['travel', 'coffee'],
    image: ramenImg,
  },
  {
    id: 'mem-7',
    title: 'Offline SQLite FTS5 Cheat Sheet',
    category: 'Learning',
    source: 'Tutorial Screenshot',
    savedAgo: '29d ago',
    savedDaysAgo: 29,
    createdAtMs: now - 29 * DAY_MS,
    price: '1.5 hrs',
    detailKind: 'duration',
    ocrText: 'CREATE VIRTUAL TABLE memories_fts USING fts5',
    notes: 'Useful for instant offline keyword search.',
    tags: ['sqlite', 'offline', 'code'],
    image: tutorialImg,
  },
])

const reminders = ref<DemoReminder[]>([
  {
    id: 'r1',
    prompt: 'You saved Keychron Q1 Pro Matte Black 6 days ago.',
    meta: 'Shopping · ₱11,490',
    kind: 'memory',
    memoryId: 'mem-1',
    targetRoute: '/dashboard',
    dismissed: false,
    snoozed: false,
  },
  {
    id: 'r2',
    prompt: 'You have an unfinished collection called Weekend Plans.',
    meta: 'Collection · 2 memories',
    kind: 'collection',
    memoryId: 'mem-4',
    targetRoute: '/dashboard/collections',
    dismissed: false,
    snoozed: false,
  },
  {
    id: 'r3',
    prompt: '2 items linked to your Desk & Gear Research thread.',
    meta: 'Connections · Shared #desk',
    kind: 'connection',
    memoryId: 'mem-5',
    targetRoute: '/dashboard/connections',
    dismissed: false,
    snoozed: false,
  },
  {
    id: 'r4',
    prompt: 'You haven’t revisited Weekend Kyoto Cafe List in 26 days.',
    meta: 'Places · Kyoto · Arashiyama',
    kind: 'memory',
    memoryId: 'mem-6',
    targetRoute: '/dashboard',
    dismissed: false,
    snoozed: false,
  },
])

const collectionsState = ref<DemoCollection[]>([
  {
    id: 'col-buy',
    name: 'Things I Want to Buy',
    description: 'Desk gear, sneakers, and store finds to track prices.',
    isSuggested: false,
    memoryIds: ['mem-4', 'mem-1', 'mem-5'],
    createdAt: '2w ago',
  },
  {
    id: 'col-places',
    name: 'Places & Food Spots',
    description: 'Friend recommendations and cafes to visit.',
    isSuggested: false,
    memoryIds: ['mem-2', 'mem-6'],
    createdAt: '1w ago',
  },
  {
    id: 'col-learning',
    name: 'Learning Resources',
    description: 'Auto-grouped coding guides and offline cheat sheets.',
    isSuggested: true,
    memoryIds: ['mem-3', 'mem-7'],
    createdAt: '5d ago',
  },
  {
    id: 'col-weekend',
    name: 'Weekend Plans',
    description: 'Unfinished spots and shopping stops for the weekend.',
    isSuggested: true,
    memoryIds: ['mem-4', 'mem-2'],
    createdAt: '3d ago',
  },
])

const manualConnections = ref<DemoConnection[]>([
  {
    id: 'conn-weekend-trip',
    title: 'Weekend Outing Plan',
    reason: 'Same itinerary',
    memoryIds: ['mem-2', 'mem-4'],
    createdAt: '2d ago',
  },
])

function hydrateFromOnboarding() {
  if (initialized.value) return
  initialized.value = true
  try {
    const raw = localStorage.getItem('whatwasit_onboarding_demo')
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed.displayName) userName.value = parsed.displayName
    if (parsed.email) userEmail.value = parsed.email
    if (parsed.bio) userBio.value = parsed.bio
    if (parsed.avatar) userAvatar.value = parsed.avatar
    if (parsed.primaryDevice) primaryDevice.value = String(parsed.primaryDevice)
    if (parsed.resurfacingFrequency) resurfacingFrequency.value = parsed.resurfacingFrequency
    if (parsed.planId && ['free', 'plus', 'max'].includes(parsed.planId)) {
      currentPlanId.value = parsed.planId as VaultPlanId
    }
    if (Array.isArray(parsed.bestPicks) && parsed.bestPicks.length > 0) {
      spaces.value = parsed.bestPicks
    }
  } catch {
    // Ignore malformed localStorage
  }
}

export function useVaultStore() {
  hydrateFromOnboarding()

  const currentPlan = computed<VaultPlanInfo>(() => VAULT_PLANS[currentPlanId.value])
  const cloudUsedMb = computed(() => 64 + memories.value.length * 6)
  const cloudUsagePercent = computed(() => {
    return Math.min(100, Math.max(2, Math.round((cloudUsedMb.value / currentPlan.value.quotaMb) * 100)))
  })

  function upgradePlan(planId: VaultPlanId) {
    currentPlanId.value = planId
    try {
      const existing = JSON.parse(localStorage.getItem('whatwasit_onboarding_demo') || '{}')
      localStorage.setItem(
        'whatwasit_onboarding_demo',
        JSON.stringify({ ...existing, planId }),
      )
    } catch {
      // Ignore storage errors
    }
  }

  const activeReminders = computed(() =>
    reminders.value.filter((r) => !r.dismissed && !r.snoozed),
  )

  const collections = computed(() =>
    collectionsState.value.map((col) => {
      const linkedMemories = col.memoryIds
        .map((id) => memories.value.find((m) => m.id === id))
        .filter((m): m is DemoMemory => Boolean(m))
        .sort((a, b) => b.createdAtMs - a.createdAtMs)

      return {
        ...col,
        items: linkedMemories,
        count: linkedMemories.length,
        cover: linkedMemories.find((m) => m.image)?.image ?? keyboardImg,
        badge: col.isSuggested ? 'Suggested' : 'Personal',
      }
    }),
  )

  // Always sorted newest first (createdAtMs desc)
  function filterMemories(category?: string | null, timeRange: TimeRangeFilter = 'all') {
    const q = searchQuery.value.trim().toLowerCase()
    return [...memories.value]
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .filter((m) => {
        if (category && m.category.toLowerCase() !== category.toLowerCase()) {
          return false
        }
        if (timeRange === 'today' && m.savedDaysAgo > 0) return false
        if (timeRange === 'week' && m.savedDaysAgo > 7) return false
        if (timeRange === 'month' && m.savedDaysAgo > 30) return false
        if (!q) return true
        return [
          m.title,
          m.category,
          m.source,
          m.price ?? '',
          m.location ?? '',
          m.ocrText,
          m.notes,
          ...m.tags,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
  }

  function addMemory(payload: {
    title: string
    category: string
    source?: string
    price?: string
    detailKind?: MemoryDetailKind
    location?: string
    notes?: string
    ocrText?: string
    image?: string
  }) {
    memories.value.unshift({
      id: `mem-${Date.now()}`,
      title: payload.title,
      category: payload.category || 'Personal',
      source: payload.source || 'Quick Capture',
      savedAgo: 'Just now',
      savedDaysAgo: 0,
      createdAtMs: Date.now(),
      price: payload.price || undefined,
      detailKind: payload.detailKind || undefined,
      location: payload.location || undefined,
      ocrText: payload.ocrText || '',
      notes: payload.notes || 'Saved offline to your local Memory Vault.',
      tags: [(payload.category || 'personal').toLowerCase(), 'captured'],
      image: payload.image || undefined,
    })
  }

  function updateMemory(
    id: string,
    patch: {
      title: string
      category: string
      price?: string
      detailKind?: MemoryDetailKind
      location?: string
      notes: string
      tags: string[]
      image?: string
    },
  ) {
    const idx = memories.value.findIndex((m) => m.id === id)
    if (idx === -1) return
    const existing = memories.value[idx]!
    memories.value[idx] = {
      ...existing,
      title: patch.title,
      category: patch.category,
      price: patch.price?.trim() || undefined,
      detailKind: patch.detailKind ?? existing.detailKind,
      location: patch.location?.trim() || undefined,
      notes: patch.notes,
      tags: patch.tags,
      image: patch.image || undefined,
    }
  }

  function deleteMemory(id: string) {
    memories.value = memories.value.filter((m) => m.id !== id)
    collectionsState.value.forEach((col) => {
      col.memoryIds = col.memoryIds.filter((mid) => mid !== id)
    })
    manualConnections.value = manualConnections.value
      .map((conn) => ({
        ...conn,
        memoryIds: conn.memoryIds.filter((mid) => mid !== id),
      }))
      .filter((conn) => conn.memoryIds.length >= 2)
  }

  function createManualConnection(payload: {
    title: string
    reason: string
    memoryIds: string[]
  }) {
    const trimmed = payload.title.trim()
    if (!trimmed || payload.memoryIds.length < 2) return
    manualConnections.value.unshift({
      id: `conn-${Date.now()}`,
      title: trimmed,
      reason: payload.reason.trim() || 'Linked manually',
      memoryIds: [...new Set(payload.memoryIds)],
      createdAt: 'Just now',
    })
  }

  function deleteManualConnection(id: string) {
    manualConnections.value = manualConnections.value.filter((c) => c.id !== id)
  }

  function createCollection(payload: {
    name: string
    description?: string
    memoryIds?: string[]
  }) {
    const trimmed = payload.name.trim()
    if (!trimmed) return
    collectionsState.value.unshift({
      id: `col-${Date.now()}`,
      name: trimmed,
      description: payload.description?.trim() || 'Personal memory collection.',
      isSuggested: false,
      memoryIds: payload.memoryIds ? [...payload.memoryIds] : [],
      createdAt: 'Just now',
    })
  }

  function deleteCollection(id: string) {
    collectionsState.value = collectionsState.value.filter((c) => c.id !== id)
  }

  function toggleMemoryInCollection(collectionId: string, memoryId: string) {
    const col = collectionsState.value.find((c) => c.id === collectionId)
    if (!col) return
    if (col.memoryIds.includes(memoryId)) {
      col.memoryIds = col.memoryIds.filter((id) => id !== memoryId)
    } else {
      col.memoryIds = [memoryId, ...col.memoryIds]
    }
  }

  function acceptSuggestedCollection(collectionId: string) {
    const col = collectionsState.value.find((c) => c.id === collectionId)
    if (col) col.isSuggested = false
  }

  function addSpace(name: string) {
    const trimmed = name.trim()
    if (!trimmed) return
    if (!spaces.value.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      spaces.value.push(trimmed)
    }
  }

  function renameSpace(oldName: string, newName: string) {
    const trimmed = newName.trim()
    if (!trimmed || oldName.toLowerCase() === trimmed.toLowerCase()) return
    if (spaces.value.some((s) => s.toLowerCase() === trimmed.toLowerCase())) return
    spaces.value = spaces.value.map((s) => (s === oldName ? trimmed : s))
    memories.value = memories.value.map((m) =>
      m.category.toLowerCase() === oldName.toLowerCase() ? { ...m, category: trimmed } : m,
    )
  }

  function deleteSpace(name: string) {
    if (spaces.value.length <= 1) return
    spaces.value = spaces.value.filter((s) => s !== name)
    const fallback = spaces.value[0] || 'Personal'
    memories.value = memories.value.map((m) =>
      m.category.toLowerCase() === name.toLowerCase() ? { ...m, category: fallback } : m,
    )
  }

  function updateProfile(patch: {
    displayName?: string
    email?: string
    bio?: string
    avatar?: string | null
  }) {
    if (patch.displayName !== undefined && patch.displayName.trim()) {
      userName.value = patch.displayName.trim()
    }
    if (patch.email !== undefined && patch.email.trim()) {
      userEmail.value = patch.email.trim()
    }
    if (patch.bio !== undefined) {
      userBio.value = patch.bio.trim()
    }
    if (patch.avatar !== undefined) {
      userAvatar.value = patch.avatar
    }
    try {
      const existing = JSON.parse(localStorage.getItem('whatwasit_onboarding_demo') || '{}')
      localStorage.setItem(
        'whatwasit_onboarding_demo',
        JSON.stringify({
          ...existing,
          displayName: userName.value,
          email: userEmail.value,
          bio: userBio.value,
          avatar: userAvatar.value,
          primaryDevice: primaryDevice.value,
          resurfacingFrequency: resurfacingFrequency.value,
        }),
      )
    } catch {
      // Ignore storage errors
    }
  }

  function dismissReminder(id: string) {
    const target = reminders.value.find((r) => r.id === id)
    if (target) {
      target.dismissed = true
      target.snoozed = false
    }
  }

  function snoozeReminder(id: string) {
    const target = reminders.value.find((r) => r.id === id)
    if (target) {
      target.snoozed = true
      target.dismissed = false
    }
  }

  function restoreReminder(id: string) {
    const target = reminders.value.find((r) => r.id === id)
    if (target) {
      target.dismissed = false
      target.snoozed = false
    }
  }

  function toggleOfflineMode() {
    isOfflineMode.value = !isOfflineMode.value
  }

  function openCaptureModal() {
    isCaptureModalOpen.value = true
  }

  function closeCaptureModal() {
    isCaptureModalOpen.value = false
  }

  function openAddSpaceModal() {
    isAddSpaceModalOpen.value = true
  }

  function closeAddSpaceModal() {
    isAddSpaceModalOpen.value = false
  }

  function triggerVaultOpening(greeting?: string) {
    vaultOpeningGreeting.value = greeting || `Welcome, ${userName.value}`
    isVaultOpening.value = true
  }

  function finishVaultOpening() {
    isVaultOpening.value = false
  }

  return {
    userName,
    userEmail,
    userBio,
    userAvatar,
    primaryDevice,
    resurfacingFrequency,
    currentPlanId,
    currentPlan,
    cloudUsedMb,
    cloudUsagePercent,
    isOfflineMode,
    searchQuery,
    isCaptureModalOpen,
    isAddSpaceModalOpen,
    isVaultOpening,
    vaultOpeningGreeting,
    spaces,
    memories,
    reminders,
    activeReminders,
    collections,
    manualConnections,
    filterMemories,
    addMemory,
    updateMemory,
    deleteMemory,
    createManualConnection,
    deleteManualConnection,
    createCollection,
    deleteCollection,
    toggleMemoryInCollection,
    acceptSuggestedCollection,
    addSpace,
    renameSpace,
    deleteSpace,
    updateProfile,
    upgradePlan,
    dismissReminder,
    snoozeReminder,
    restoreReminder,
    toggleOfflineMode,
    openCaptureModal,
    closeCaptureModal,
    openAddSpaceModal,
    closeAddSpaceModal,
    triggerVaultOpening,
    finishVaultOpening,
  }
}
