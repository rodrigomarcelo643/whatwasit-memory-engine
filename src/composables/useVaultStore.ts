import { computed, ref } from 'vue'
import type {
  DemoCollection,
  DemoConnection,
  DemoMemory,
  DemoReminder,
  MemoryDetailKind,
  PendingGoogleSignup,
  TimeRangeFilter,
  VaultPlanId,
  VaultPlanInfo,
} from '@/@types/vault'
import { loadOfflineMemories, saveOfflineMemories } from '@/utils/localMemoryDb'
import { useLocalVaultFolder } from '@/composables/useLocalVaultFolder'
import { useToast } from '@/composables/useToast'
import {
  api,
  getAuthToken,
  resolveMediaUrl,
  setAuthToken,
  USE_BACKEND,
  type ApiMemory,
  type ApiUser,
} from '@/services/api'
import keyboardImg from '@/assets/samples/capture-keyboard.jpg'

export type {
  DemoCollection,
  DemoConnection,
  DemoMemory,
  DemoReminder,
  PendingGoogleSignup,
  TimeRangeFilter,
  VaultPlanId,
  VaultPlanInfo,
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
    features: [
      'Unlimited local offline storage & Guest Mode',
      'Local-First AI Assistant with Ctrl+V logging',
      'Local Vault auto-organizer & My Computer explorer',
      '4-digit Vault MPIN Lock & Memory Book compiler',
      '250 MB free Cloud Sync across up to 2 devices',
    ],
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
    features: [
      'Everything in Free Vault',
      'Cloud Smart AI Boost for deeper recall & summaries',
      '5 GB Cloud Sync (~5,000 captures)',
      'Unlimited synced devices (Desktop, Android, Web)',
      'Original-quality photo & document backups',
    ],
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
    features: [
      'Everything in Vault Plus',
      'Cloud Smart AI + multimodal screenshot insights',
      '20 GB Cloud Sync (~20,000 captures)',
      '30-day version history & trash recovery',
      'Priority sync, Memory Book exports & shared collections',
    ],
  },
}

const GUEST_MODE_KEY = 'whatwasit_guest_mode'
const LOCAL_STATE_KEY = 'whatwasit_local_guest_state_v1'
const LEGACY_DEMO_MEMORY_IDS = new Set([
  'mem-ojt',
  'mem-fit',
  'mem-1',
  'mem-2',
  'mem-3',
  'mem-4',
  'mem-5',
  'mem-6',
  'mem-7',
])

export function isGuestModeActive(): boolean {
  try {
    return localStorage.getItem(GUEST_MODE_KEY) === '1'
  } catch {
    return false
  }
}

const initialized = ref(false)
const backendHydrated = ref(false)
const backendConnected = ref(false)
const isGuestMode = ref(isGuestModeActive())
const isAuthenticated = ref(Boolean(getAuthToken()) || isGuestMode.value)
const isCloudAuthModalOpen = ref(false)
const isSyncConfirmModalOpen = ref(false)
const pendingGoogleSignup = ref<PendingGoogleSignup | null>(null)
const serverCloudUsedBytes = ref<number | null>(null)
const serverCloudUsedMb = ref<number | null>(null)
const spaceIdByName = ref<Record<string, number>>({})

const userName = ref('Demo User')
const userEmail = ref('demo@whatwasit.app')
const hasPassword = ref(true)
const vaultLockEnabled = ref(false)
const hasVaultLockPassword = ref(false)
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

const memories = ref<DemoMemory[]>([])

const reminders = ref<DemoReminder[]>([])

const collectionsState = ref<DemoCollection[]>([])

const manualConnections = ref<DemoConnection[]>([])

function canCallBackend(): boolean {
  return USE_BACKEND && Boolean(getAuthToken())
}

function estimateImageBytes(src?: string | null): number {
  if (!src) return 0
  if (src.startsWith('data:image/')) {
    const commaIdx = src.indexOf(',')
    if (commaIdx !== -1) {
      const b64Len = src.length - commaIdx - 1
      return Math.max(0, Math.floor((b64Len * 3) / 4))
    }
  }
  return 0
}

function formatCloudBytes(bytes: number): string {
  if (bytes <= 0) return '0 MB'
  const mb = bytes / (1024 * 1024)
  if (mb < 1) {
    const kb = Math.max(1, Math.round(bytes / 1024))
    return `${kb} KB`
  }
  if (mb < 100) return `${mb.toFixed(2)} MB`
  return `${Math.round(mb)} MB`
}

function formatRelativeTime(createdAtMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - createdAtMs) / 1000))
  if (diffSec < 60) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  const days = Math.floor(diffSec / 86400)
  if (days < 7) return `${days}d ago`
  if (days < 30) return `${Math.floor(days / 7)}w ago`
  return `${Math.floor(days / 30)}mo ago`
}

function refreshMemoriesRelativeTime() {
  const nowMs = Date.now()
  let changed = false
  const next = memories.value.map((m) => {
    if (!m.createdAtMs) return m
    const nextAgo = formatRelativeTime(m.createdAtMs, nowMs)
    const nextDays = Math.max(0, Math.floor((nowMs - m.createdAtMs) / 86400000))
    if (nextAgo !== m.savedAgo || nextDays !== m.savedDaysAgo) {
      changed = true
      return { ...m, savedAgo: nextAgo, savedDaysAgo: nextDays }
    }
    return m
  })
  if (changed) {
    memories.value = next
  }
}

if (typeof window !== 'undefined') {
  window.setInterval(refreshMemoriesRelativeTime, 30_000)
}

function mapApiMemory(m: ApiMemory): DemoMemory {
  const createdAtMs = m.createdAtMs || Date.now()
  return {
    id: String(m.id),
    title: m.title,
    category: m.category,
    source: m.source || 'Quick Capture',
    savedAgo: formatRelativeTime(createdAtMs),
    savedDaysAgo: Math.max(0, Math.floor((Date.now() - createdAtMs) / 86400000)),
    createdAtMs,
    price: m.price || undefined,
    detailKind: m.detailKind || undefined,
    location: m.location || undefined,
    ocrText: m.ocrText || '',
    notes: m.notes || '',
    tags: Array.isArray(m.tags) ? m.tags : [],
    image: resolveMediaUrl(m.image),
    fileSizeBytes: m.fileSizeBytes ?? 0,
    isSynced: Boolean(m.isSynced),
    shareToken: m.shareToken ?? null,
    shareExpiresAt: m.shareExpiresAt ?? null,
  }
}

function applyApiUser(u: ApiUser) {
  userName.value = u.displayName
  userEmail.value = u.email
  hasPassword.value = u.hasPassword !== false
  vaultLockEnabled.value = Boolean(u.vaultLockEnabled)
  hasVaultLockPassword.value = Boolean(u.hasVaultLockPassword)
  userBio.value = u.bio
  userAvatar.value = resolveMediaUrl(u.avatar) ?? null
  primaryDevice.value = u.primaryDevice || 'Android'
  resurfacingFrequency.value = u.resurfacingFrequency || 'Weekly'
  currentPlanId.value = u.planId || 'free'
  isOfflineMode.value = !u.isSyncEnabled
  serverCloudUsedBytes.value = typeof u.cloudUsedBytes === 'number' ? u.cloudUsedBytes : null
  serverCloudUsedMb.value = u.cloudUsedMb
  isAuthenticated.value = true
}

function persistLocalGuestState() {
  try {
    localStorage.setItem(
      LOCAL_STATE_KEY,
      JSON.stringify({
        userName: userName.value,
        userEmail: userEmail.value,
        userBio: userBio.value,
        userAvatar: userAvatar.value,
        primaryDevice: primaryDevice.value,
        resurfacingFrequency: resurfacingFrequency.value,
        spaces: spaces.value,
        collections: collectionsState.value,
        manualConnections: manualConnections.value,
      }),
    )
  } catch {
    // Ignore storage errors
  }
}

function hydrateFromOnboarding() {
  if (initialized.value) return
  initialized.value = true
  void loadOfflineMemories().then((saved) => {
    if (!saved) return
    const cleaned = saved.filter((m) => !LEGACY_DEMO_MEMORY_IDS.has(m.id))
    if (cleaned.length !== saved.length) {
      void saveOfflineMemories(cleaned)
    }
    if (cleaned.length > 0 && !backendConnected.value) {
      memories.value = cleaned
    }
  })

  // Hydrate persisted Guest / local state (spaces, collections, connections, profile)
  try {
    const localRaw = localStorage.getItem(LOCAL_STATE_KEY)
    if (localRaw && !getAuthToken()) {
      const parsed = JSON.parse(localRaw)
      if (parsed.userName) userName.value = parsed.userName
      if (parsed.userEmail) userEmail.value = parsed.userEmail
      if (parsed.userBio !== undefined) userBio.value = parsed.userBio
      if (parsed.userAvatar !== undefined) userAvatar.value = parsed.userAvatar
      if (parsed.primaryDevice) primaryDevice.value = parsed.primaryDevice
      if (parsed.resurfacingFrequency) resurfacingFrequency.value = parsed.resurfacingFrequency
      if (Array.isArray(parsed.spaces)) spaces.value = parsed.spaces
      if (Array.isArray(parsed.collections)) collectionsState.value = parsed.collections
      if (Array.isArray(parsed.manualConnections)) manualConnections.value = parsed.manualConnections
    }
  } catch {
    // Ignore malformed local state
  }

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

async function hydrateFromBackend(force = false): Promise<boolean> {
  if (!canCallBackend()) return false
  if (backendHydrated.value && !force) return backendConnected.value

  try {
    const [meRes, spacesRes, memoriesRes, colsRes, connsRes, resurfRes] = await Promise.all([
      api.me(),
      api.getSpaces(),
      api.getMemories(),
      api.getCollections(),
      api.getConnections(),
      api.getResurfacing(),
    ])

    applyApiUser(meRes.user)

    const nextMap: Record<string, number> = {}
    const nextSpaces: string[] = []
    for (const s of spacesRes.spaces) {
      nextSpaces.push(s.name)
      nextMap[s.name.toLowerCase()] = Number(s.id)
    }
    if (nextSpaces.length > 0) {
      spaces.value = nextSpaces
      spaceIdByName.value = nextMap
    }

    const serverMemories = memoriesRes.memories.map(mapApiMemory)
    const serverSignatureSet = new Set(
      serverMemories.map(
        (m) =>
          `${m.title.trim().toLowerCase()}|${m.category.trim().toLowerCase()}|${(m.notes || '').trim().toLowerCase()}`,
      ),
    )
    const localSaved = ((await loadOfflineMemories()) ?? []).filter(
      (m) => !LEGACY_DEMO_MEMORY_IDS.has(m.id),
    )
    const localUnsynced = localSaved.filter((m) => {
      if (/^\d+$/.test(m.id)) return false
      const sig = `${m.title.trim().toLowerCase()}|${m.category.trim().toLowerCase()}|${(m.notes || '').trim().toLowerCase()}`
      return !serverSignatureSet.has(sig)
    })
    memories.value = [...localUnsynced, ...serverMemories]
    refreshMemoriesRelativeTime()
    void saveOfflineMemories(memories.value)

    collectionsState.value = colsRes.collections.map((c) => ({
      id: String(c.id),
      name: c.name,
      description: c.description,
      isSuggested: Boolean(c.isSuggested),
      memoryIds: c.memoryIds.map(String),
      createdAt: c.createdAt,
    }))

    manualConnections.value = connsRes.manualConnections.map((c) => ({
      id: String(c.id),
      title: c.title,
      reason: c.reason,
      memoryIds: c.memoryIds.map(String),
      createdAt: c.createdAt ? c.createdAt.slice(0, 10) : 'Recently',
    }))

    reminders.value = resurfRes.prompts.map((p) => ({
      id: String(p.id),
      prompt: p.text,
      meta: p.meta,
      kind: p.kind,
      memoryId: p.memoryId ? String(p.memoryId) : undefined,
      targetRoute: p.targetRoute || '/dashboard',
      dismissed: Boolean(p.isDismissed),
      snoozed: Boolean(p.isSnoozed),
    }))

    backendHydrated.value = true
    backendConnected.value = true
    return true
  } catch {
    backendConnected.value = false
    if (!getAuthToken()) {
      isAuthenticated.value = false
    }
    return false
  }
}

export function useVaultStore() {
  hydrateFromOnboarding()

  const currentPlan = computed<VaultPlanInfo>(() => VAULT_PLANS[currentPlanId.value])

  // Real byte size of synced images only (0 when nothing is synced)
  const cloudUsedBytes = computed(() => {
    if (backendConnected.value && serverCloudUsedBytes.value !== null) {
      return serverCloudUsedBytes.value
    }
    const syncedSum = memories.value.reduce((acc, m) => {
      if (!m.isSynced) return acc
      const bytes = m.fileSizeBytes && m.fileSizeBytes > 0 ? m.fileSizeBytes : estimateImageBytes(m.image)
      return acc + bytes
    }, 0)
    if (syncedSum > 0) return syncedSum
    if (backendConnected.value && serverCloudUsedMb.value !== null) {
      return Math.round(serverCloudUsedMb.value * 1024 * 1024)
    }
    return 0
  })

  const cloudUsedMb = computed(() => Number((cloudUsedBytes.value / (1024 * 1024)).toFixed(2)))
  const cloudUsedLabel = computed(() => formatCloudBytes(cloudUsedBytes.value))
  const syncedMemoriesCount = computed(() => memories.value.filter((m) => m.isSynced).length)
  const unsyncedLocalMemories = computed(() =>
    memories.value.filter((m) => !/^\d+$/.test(m.id)),
  )
  const unsyncedLocalCount = computed(() => unsyncedLocalMemories.value.length)

  const cloudUsagePercent = computed(() => {
    if (cloudUsedBytes.value <= 0) return 0
    const quotaBytes = currentPlan.value.quotaMb * 1024 * 1024
    return Math.min(100, Math.max(1, Math.round((cloudUsedBytes.value / quotaBytes) * 100)))
  })

  async function loginAsGuest(displayName = 'Guest User') {
    const wasGuest = isGuestMode.value
    setAuthToken(null)
    isGuestMode.value = true
    isAuthenticated.value = true
    isOfflineMode.value = true
    backendConnected.value = false
    backendHydrated.value = false
    vaultLockEnabled.value = false
    hasVaultLockPassword.value = false
    if (!wasGuest && (!localStorage.getItem(LOCAL_STATE_KEY) || userEmail.value === 'demo@whatwasit.app')) {
      userName.value = displayName
      userEmail.value = 'guest@local.device'
      userBio.value = 'Offline-first Guest Vault — all memories stay on this device.'
      spaces.value = []
      memories.value = []
      collectionsState.value = []
      manualConnections.value = []
      reminders.value = []
    }
    try {
      localStorage.setItem(GUEST_MODE_KEY, '1')
    } catch {
      // Ignore
    }
    persistLocalGuestState()
    void saveOfflineMemories(memories.value)
  }

  function exitGuestFlag() {
    isGuestMode.value = false
    try {
      localStorage.removeItem(GUEST_MODE_KEY)
    } catch {
      // Ignore
    }
  }

  async function loginWithBackend(email: string, password: string) {
    const wasGuest = isGuestMode.value
    const res = await api.login({ email, password, device: 'Web Browser' })
    exitGuestFlag()
    setAuthToken(res.token)
    applyApiUser(res.user)
    backendHydrated.value = false
    await hydrateFromBackend(true)
    if (wasGuest && unsyncedLocalCount.value > 0) {
      isSyncConfirmModalOpen.value = true
    }
    return res.user
  }

  async function registerWithBackend(payload: {
    displayName: string
    email: string
    password: string
    primaryDevice?: string
    resurfacingFrequency?: string
    bestPicks?: string[]
  }) {
    const res = await api.register(payload)
    if (res.token && res.user) {
      setAuthToken(res.token)
      applyApiUser(res.user)
      backendHydrated.value = false
      await hydrateFromBackend(true)
    }
    return res
  }

  async function verifyEmailWithBackend(email: string, code: string) {
    const res = await api.verifyEmail({ email, code, device: 'Web Browser' })
    exitGuestFlag()
    setAuthToken(res.token)
    applyApiUser(res.user)
    backendHydrated.value = false
    await hydrateFromBackend(true)
    return res.user
  }

  async function loginWithGoogleBackend(payload: { credential?: string; accessToken?: string }) {
    const res = await api.googleAuth({ ...payload, device: 'Web Browser' })
    if (res.needsSignup && res.googleProfile) {
      pendingGoogleSignup.value = {
        ...res.googleProfile,
        accessToken: payload.accessToken,
        credential: payload.credential,
      }
      return { needsSignup: true as const, googleProfile: res.googleProfile }
    }
    if (res.token && res.user) {
      const wasGuest = isGuestMode.value
      pendingGoogleSignup.value = null
      exitGuestFlag()
      setAuthToken(res.token)
      applyApiUser(res.user)
      backendHydrated.value = false
      await hydrateFromBackend(true)
      if (wasGuest && unsyncedLocalCount.value > 0) {
        isSyncConfirmModalOpen.value = true
      }
      return { needsSignup: false as const, user: res.user }
    }
    throw new Error('Unexpected Google sign-in response.')
  }

  async function completeGoogleSignupWithBackend(payload: {
    displayName: string
    password?: string
    primaryDevice?: string
    resurfacingFrequency?: string
    bestPicks?: string[]
  }) {
    const pending = pendingGoogleSignup.value
    if (!pending) {
      throw new Error('Google sign-in session expired. Please continue with Google again.')
    }
    const res = await api.googleAuth({
      accessToken: pending.accessToken,
      credential: pending.credential,
      completeSignup: true,
      displayName: payload.displayName,
      password: payload.password,
      primaryDevice: payload.primaryDevice,
      resurfacingFrequency: payload.resurfacingFrequency,
      bestPicks: payload.bestPicks,
      device: payload.primaryDevice || 'Web Browser',
    })
    if (!res.token || !res.user) {
      throw new Error('Could not complete Google account setup.')
    }
    pendingGoogleSignup.value = null
    exitGuestFlag()
    setAuthToken(res.token)
    applyApiUser(res.user)
    backendHydrated.value = false
    await hydrateFromBackend(true)
    return res.user
  }

  function clearPendingGoogleSignup() {
    pendingGoogleSignup.value = null
  }

  async function logout() {
    if (canCallBackend()) {
      try {
        await api.logout()
      } catch {
        // Proceed with local token cleanup even if offline
      }
    }
    exitGuestFlag()
    setAuthToken(null)
    isAuthenticated.value = false
    backendConnected.value = false
    backendHydrated.value = false
    serverCloudUsedBytes.value = null
    serverCloudUsedMb.value = null
  }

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

    if (canCallBackend()) {
      api
        .updatePlan(planId)
        .then((res) => applyApiUser(res.user))
        .catch(() => {})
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
    const tempId = `mem-${Date.now()}`
    const category = payload.category || 'Personal'
    const tags = [category.toLowerCase(), 'captured']

    const newMemory: DemoMemory = {
      id: tempId,
      title: payload.title,
      category,
      source: payload.source || 'Quick Capture',
      savedAgo: 'Just now',
      savedDaysAgo: 0,
      createdAtMs: Date.now(),
      price: payload.price || undefined,
      detailKind: payload.detailKind || undefined,
      location: payload.location || undefined,
      ocrText: payload.ocrText || '',
      notes: payload.notes || 'Saved offline to your local Memory Vault.',
      tags,
      image: payload.image || undefined,
    }
    memories.value.unshift(newMemory)
    void saveOfflineMemories(memories.value)
    void useLocalVaultFolder().saveMemoryToLocalFolder(newMemory)
    useToast().success(
      isOfflineMode.value
        ? `Saved "${newMemory.title}" locally in #${category}`
        : `Saved & synced "${newMemory.title}" to #${category}`,
      'Memory Saved',
    )

    // Offline-first: ONLY upload photos/memories to the server when Cloud Sync is enabled!
    if (canCallBackend() && !isOfflineMode.value) {
      const spaceId = spaceIdByName.value[category.toLowerCase()]
      api
        .createMemory({
          title: payload.title,
          category,
          spaceId,
          source: payload.source || 'Quick Capture',
          detailKind: payload.detailKind,
          price: payload.price,
          location: payload.location,
          ocrText: payload.ocrText || '',
          notes: payload.notes || '',
          tags,
          image: payload.image,
        })
        .then((res) => {
          const idx = memories.value.findIndex((m) => m.id === tempId)
          if (idx !== -1) {
            memories.value[idx] = mapApiMemory(res.memory)
            void saveOfflineMemories(memories.value)
          }
          if (typeof res.cloudUsedBytes === 'number') {
            serverCloudUsedBytes.value = res.cloudUsedBytes
          }
          if (typeof res.cloudUsedMb === 'number') {
            serverCloudUsedMb.value = res.cloudUsedMb
          }
          if (res.memory.spaceId) {
            spaceIdByName.value[res.memory.category.toLowerCase()] = res.memory.spaceId
          }
        })
        .catch(() => {})
    }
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
    const updatedMemory: DemoMemory = {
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
    memories.value[idx] = updatedMemory
    void saveOfflineMemories(memories.value)
    void useLocalVaultFolder().saveMemoryToLocalFolder(updatedMemory)
    useToast().success(`Updated "${updatedMemory.title}"`, 'Memory Updated')

    if (canCallBackend() && !isOfflineMode.value && /^\d+$/.test(id)) {
      const spaceId = spaceIdByName.value[patch.category.toLowerCase()]
      api
        .updateMemory(id, {
          title: patch.title,
          category: patch.category,
          spaceId,
          price: patch.price?.trim() || undefined,
          detailKind: patch.detailKind ?? existing.detailKind,
          location: patch.location?.trim() || undefined,
          notes: patch.notes,
          tags: patch.tags,
          image: patch.image,
        })
        .then((res) => {
          const nextIdx = memories.value.findIndex((m) => m.id === id)
          if (nextIdx !== -1) {
            memories.value[nextIdx] = mapApiMemory(res.memory)
          }
          if (typeof res.cloudUsedBytes === 'number') {
            serverCloudUsedBytes.value = res.cloudUsedBytes
          }
          if (typeof res.cloudUsedMb === 'number') {
            serverCloudUsedMb.value = res.cloudUsedMb
          }
        })
        .catch(() => {})
    }
  }

  function deleteMemory(id: string) {
    memories.value = memories.value.filter((m) => m.id !== id)
    void saveOfflineMemories(memories.value)
    useToast().info('Memory removed from your vault.')
    collectionsState.value.forEach((col) => {
      col.memoryIds = col.memoryIds.filter((mid) => mid !== id)
    })
    manualConnections.value = manualConnections.value
      .map((conn) => ({
        ...conn,
        memoryIds: conn.memoryIds.filter((mid) => mid !== id),
      }))
      .filter((conn) => conn.memoryIds.length >= 2)

    if (canCallBackend() && !isOfflineMode.value && /^\d+$/.test(id)) {
      api
        .deleteMemory(id)
        .then((res) => {
          if (typeof res.cloudUsedBytes === 'number') {
            serverCloudUsedBytes.value = res.cloudUsedBytes
          }
          if (typeof res.cloudUsedMb === 'number') {
            serverCloudUsedMb.value = res.cloudUsedMb
          }
        })
        .catch(() => {})
    }
  }

  function createManualConnection(payload: {
    title: string
    reason: string
    memoryIds: string[]
  }) {
    const trimmed = payload.title.trim()
    if (!trimmed || payload.memoryIds.length < 2) return
    const tempId = `conn-${Date.now()}`
    const uniqueIds = [...new Set(payload.memoryIds)]

    manualConnections.value.unshift({
      id: tempId,
      title: trimmed,
      reason: payload.reason.trim() || 'Linked manually',
      memoryIds: uniqueIds,
      createdAt: 'Just now',
    })
    persistLocalGuestState()

    if (canCallBackend()) {
      api
        .createConnection({
          title: trimmed,
          reason: payload.reason.trim() || 'Linked manually',
          memoryIds: uniqueIds,
        })
        .then((res) => {
          const idx = manualConnections.value.findIndex((c) => c.id === tempId)
          if (idx !== -1) {
            manualConnections.value[idx] = {
              id: String(res.connection.id),
              title: res.connection.title,
              reason: res.connection.reason,
              memoryIds: res.connection.memoryIds.map(String),
              createdAt: 'Just now',
            }
          }
        })
        .catch(() => {})
    }
  }

  function deleteManualConnection(id: string) {
    manualConnections.value = manualConnections.value.filter((c) => c.id !== id)
    persistLocalGuestState()
    if (canCallBackend() && /^\d+$/.test(id)) {
      api.deleteConnection(id).catch(() => {})
    }
  }

  function createCollection(payload: {
    name: string
    description?: string
    memoryIds?: string[]
  }) {
    const trimmed = payload.name.trim()
    if (!trimmed) return
    const tempId = `col-${Date.now()}`
    const description = payload.description?.trim() || 'Personal memory collection.'
    const memoryIds = payload.memoryIds ? [...payload.memoryIds] : []

    collectionsState.value.unshift({
      id: tempId,
      name: trimmed,
      description,
      isSuggested: false,
      memoryIds,
      createdAt: 'Just now',
    })
    persistLocalGuestState()

    if (canCallBackend()) {
      api
        .createCollection({ name: trimmed, description, memoryIds })
        .then((res) => {
          const idx = collectionsState.value.findIndex((c) => c.id === tempId)
          if (idx !== -1) {
            collectionsState.value[idx] = {
              id: String(res.collection.id),
              name: res.collection.name,
              description: res.collection.description,
              isSuggested: Boolean(res.collection.isSuggested),
              memoryIds: res.collection.memoryIds.map(String),
              createdAt: res.collection.createdAt || 'Just now',
            }
          }
        })
        .catch(() => {})
    }
  }

  function deleteCollection(id: string) {
    collectionsState.value = collectionsState.value.filter((c) => c.id !== id)
    persistLocalGuestState()
    if (canCallBackend() && /^\d+$/.test(id)) {
      api.deleteCollection(id).catch(() => {})
    }
  }

  function toggleMemoryInCollection(collectionId: string, memoryId: string) {
    const col = collectionsState.value.find((c) => c.id === collectionId)
    if (!col) return
    if (col.memoryIds.includes(memoryId)) {
      col.memoryIds = col.memoryIds.filter((id) => id !== memoryId)
    } else {
      col.memoryIds = [memoryId, ...col.memoryIds]
    }
    persistLocalGuestState()

    if (canCallBackend() && /^\d+$/.test(collectionId) && /^\d+$/.test(memoryId)) {
      api.toggleMemoryInCollection(collectionId, memoryId).catch(() => {})
    }
  }

  function acceptSuggestedCollection(collectionId: string) {
    const col = collectionsState.value.find((c) => c.id === collectionId)
    if (col) col.isSuggested = false
    if (canCallBackend() && /^\d+$/.test(collectionId)) {
      api.acceptSuggestedCollection(collectionId).catch(() => {})
    }
  }

  function addSpace(name: string) {
    const trimmed = name.trim()
    if (!trimmed) return
    if (!spaces.value.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      spaces.value.push(trimmed)
      persistLocalGuestState()
      useToast().success(`Created Vault Space "#${trimmed}"`, 'Vault Created')
      if (canCallBackend()) {
        api
          .createSpace(trimmed)
          .then((res) => {
            spaceIdByName.value[res.space.name.toLowerCase()] = Number(res.space.id)
          })
          .catch(() => {})
      }
    }
  }

  function renameSpace(oldName: string, newName: string) {
    const trimmed = newName.trim()
    if (!trimmed || oldName.toLowerCase() === trimmed.toLowerCase()) return
    if (spaces.value.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      useToast().warning(`A Vault Space named "#${trimmed}" already exists.`)
      return
    }

    const oldId = spaceIdByName.value[oldName.toLowerCase()]
    spaces.value = spaces.value.map((s) => (s === oldName ? trimmed : s))
    memories.value = memories.value.map((m) =>
      m.category.toLowerCase() === oldName.toLowerCase() ? { ...m, category: trimmed } : m,
    )
    void saveOfflineMemories(memories.value)
    persistLocalGuestState()
    useToast().success(`Renamed "#${oldName}" to "#${trimmed}"`, 'Vault Updated')

    if (oldId) {
      delete spaceIdByName.value[oldName.toLowerCase()]
      spaceIdByName.value[trimmed.toLowerCase()] = oldId
      if (canCallBackend()) {
        api.renameSpace(oldId, trimmed).catch(() => {})
      }
    }
  }

  function deleteSpace(name: string) {
    if (spaces.value.length <= 1) {
      useToast().warning('You need at least 1 Vault Space remaining.')
      return
    }
    const oldId = spaceIdByName.value[name.toLowerCase()]
    spaces.value = spaces.value.filter((s) => s !== name)
    const fallback = spaces.value[0] || 'Personal'
    memories.value = memories.value.map((m) =>
      m.category.toLowerCase() === name.toLowerCase() ? { ...m, category: fallback } : m,
    )
    void saveOfflineMemories(memories.value)
    persistLocalGuestState()
    useToast().info(`Deleted "#${name}". Its memories were moved to "#${fallback}".`, 'Vault Deleted')

    if (oldId) {
      delete spaceIdByName.value[name.toLowerCase()]
      if (canCallBackend()) {
        api.deleteSpace(oldId).catch(() => {})
      }
    }
  }

  function updateProfile(patch: {
    displayName?: string
    email?: string
    bio?: string
    avatar?: string | null
    primaryDevice?: string
    resurfacingFrequency?: string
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
    if (patch.primaryDevice !== undefined) {
      primaryDevice.value = patch.primaryDevice
    }
    if (patch.resurfacingFrequency !== undefined) {
      resurfacingFrequency.value = patch.resurfacingFrequency
    }
    persistLocalGuestState()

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

    if (canCallBackend()) {
      api
        .updateProfile({
          displayName: userName.value,
          email: userEmail.value,
          bio: userBio.value,
          avatar: patch.avatar,
          primaryDevice: primaryDevice.value,
          resurfacingFrequency: resurfacingFrequency.value,
        })
        .then((res) => applyApiUser(res.user))
        .catch(() => {})
    }
  }

  function dismissReminder(id: string) {
    const target = reminders.value.find((r) => r.id === id)
    if (target) {
      target.dismissed = true
      target.snoozed = false
    }
    if (canCallBackend() && /^\d+$/.test(id)) {
      api.dismissPrompt(id).catch(() => {})
    }
  }

  function snoozeReminder(id: string) {
    const target = reminders.value.find((r) => r.id === id)
    if (target) {
      target.snoozed = true
      target.dismissed = false
    }
    if (canCallBackend() && /^\d+$/.test(id)) {
      api.snoozePrompt(id).catch(() => {})
    }
  }

  function restoreReminder(id: string) {
    const target = reminders.value.find((r) => r.id === id)
    if (target) {
      target.dismissed = false
      target.snoozed = false
    }
    if (canCallBackend() && /^\d+$/.test(id)) {
      api.restorePrompt(id).catch(() => {})
    }
  }

  async function pushLocalUnsyncedToCloud() {
    if (!canCallBackend() || isOfflineMode.value) return
    const unsynced = memories.value.filter((m) => !/^\d+$/.test(m.id))
    if (unsynced.length === 0) return

    try {
      const payload = unsynced.map((m) => ({
        clientUid: m.id,
        title: m.title,
        category: m.category,
        spaceId: spaceIdByName.value[m.category.toLowerCase()],
        source: m.source,
        detailKind: m.detailKind,
        price: m.price,
        location: m.location,
        ocrText: m.ocrText,
        notes: m.notes,
        tags: m.tags,
        image: m.image,
      }))
      const pushedIds = new Set(unsynced.map((m) => m.id))
      const res = await api.syncPush(payload)
      if (typeof res.cloudUsedMb === 'number') {
        serverCloudUsedMb.value = res.cloudUsedMb
      }
      // Remove pushed local temp IDs from IndexedDB BEFORE re-hydrating so they don't remain as Local Only duplicates
      memories.value = memories.value.filter((m) => !pushedIds.has(m.id))
      await saveOfflineMemories(memories.value)
      // Re-hydrate so pushed items now appear cleanly with their real server IDs & isSynced = true
      await hydrateFromBackend(true)
      await saveOfflineMemories(memories.value)
    } catch {
      // Keep local memories safe if upload fails
    }
  }

  async function saveVaultLockSetting(
    enabled: boolean,
    vaultPassword?: string,
    currentVaultPassword?: string,
  ) {
    if (canCallBackend()) {
      const res = await api.updateVaultLock({ enabled, vaultPassword, currentVaultPassword })
      applyApiUser(res.user)
      return res.user
    }
    vaultLockEnabled.value = enabled
    if (vaultPassword && vaultPassword.length >= 4) {
      hasVaultLockPassword.value = true
    }
    return null
  }

  function openCloudAuthModal() {
    isCloudAuthModalOpen.value = true
  }

  function closeCloudAuthModal() {
    isCloudAuthModalOpen.value = false
  }

  async function confirmSyncLocalFilesToCloud() {
    if (!canCallBackend()) {
      isSyncConfirmModalOpen.value = false
      return
    }
    const countToSync = unsyncedLocalCount.value
    try {
      const profileRes = await api.updateProfile({ isSyncEnabled: true })
      applyApiUser(profileRes.user)
      isOfflineMode.value = false
      await pushLocalUnsyncedToCloud()
      isSyncConfirmModalOpen.value = false
      useToast().success(
        `Synced ${countToSync} local ${countToSync === 1 ? 'file' : 'files'} to ${userEmail.value}`,
        'Cloud Sync Complete',
      )
    } catch {
      useToast().error('Unable to sync local files right now. Your files remain safe locally.')
    }
  }

  function retainLocalFilesOnly() {
    isSyncConfirmModalOpen.value = false
    isOfflineMode.value = true
    useToast().info(
      `Retained ${unsyncedLocalCount.value} ${unsyncedLocalCount.value === 1 ? 'file' : 'files'} locally on this device.`,
      'Kept Local Only',
    )
  }

  function toggleOfflineMode() {
    // Guest users must sign in or create & verify an account before enabling Cloud Sync
    if (isGuestMode.value || !getAuthToken()) {
      isOfflineMode.value = true
      isCloudAuthModalOpen.value = true
      useToast().info(
        'Sign in or create a verified account to enable Cloud Sync.',
        'Account Required for Cloud Sync',
      )
      return
    }

    const turningOn = isOfflineMode.value
    if (turningOn && unsyncedLocalCount.value > 0) {
      // Ask the user first whether to sync their unsynced local files or retain them locally
      isSyncConfirmModalOpen.value = true
      return
    }

    isOfflineMode.value = !isOfflineMode.value
    const syncNowEnabled = !isOfflineMode.value
    useToast().info(
      syncNowEnabled
        ? 'Cloud Sync enabled for new captures.'
        : 'Cloud Sync paused — captures will stay local only.',
      syncNowEnabled ? 'Cloud Sync ON' : 'Offline-First Mode',
    )
    if (canCallBackend()) {
      api
        .updateProfile({ isSyncEnabled: syncNowEnabled })
        .then((res) => applyApiUser(res.user))
        .catch(() => {
          useToast().error('Could not reach server to update Cloud Sync preference.')
        })
    }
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

  function triggerVaultOpening(greeting?: string, options?: { force?: boolean }) {
    const unlockedThisSession =
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem('whatwasit_vault_unlocked_session') === '1'

    // If Vault MPIN Lock is enabled and not unlocked yet, defer the 3D chest animation
    // until AFTER the user verifies their 4-digit MPIN.
    if (vaultLockEnabled.value && !unlockedThisSession && !options?.force) {
      return
    }

    vaultOpeningGreeting.value = greeting || `Welcome, ${userName.value}`
    isVaultOpening.value = true
  }

  function finishVaultOpening() {
    isVaultOpening.value = false
  }

  function getSpaceId(spaceName: string): number | undefined {
    return spaceIdByName.value[spaceName.toLowerCase()]
  }

  return {
    isAuthenticated,
    isGuestMode,
    isCloudAuthModalOpen,
    isSyncConfirmModalOpen,
    backendConnected,
    pendingGoogleSignup,
    userName,
    userEmail,
    hasPassword,
    vaultLockEnabled,
    hasVaultLockPassword,
    userBio,
    userAvatar,
    primaryDevice,
    resurfacingFrequency,
    currentPlanId,
    currentPlan,
    cloudUsedBytes,
    cloudUsedMb,
    cloudUsedLabel,
    cloudUsagePercent,
    syncedMemoriesCount,
    unsyncedLocalMemories,
    unsyncedLocalCount,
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
    hydrateFromBackend,
    loginAsGuest,
    loginWithBackend,
    loginWithGoogleBackend,
    completeGoogleSignupWithBackend,
    clearPendingGoogleSignup,
    registerWithBackend,
    verifyEmailWithBackend,
    logout,
    openCloudAuthModal,
    closeCloudAuthModal,
    confirmSyncLocalFilesToCloud,
    retainLocalFilesOnly,
    getSpaceId,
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
    saveVaultLockSetting,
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
