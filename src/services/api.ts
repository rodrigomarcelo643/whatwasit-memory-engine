import type { MemoryDetailKind } from '@/utils/memoryDetails'

const TOKEN_STORAGE_KEY = 'whatwasit_auth_token'

export const API_VERSION = 'v1'

const RAW_API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost/whatwasit-app/backend/api'
).replace(/\/+$/, '')

// Automatically version all API calls under /v1 (e.g. /api/v1/auth/register) without duplicating /v1
export const API_BASE_URL = new RegExp(`/${API_VERSION}$`, 'i').test(RAW_API_BASE_URL)
  ? RAW_API_BASE_URL
  : `${RAW_API_BASE_URL}/${API_VERSION}`

export const API_ORIGIN = (
  import.meta.env.VITE_API_ORIGIN || 'http://localhost'
).replace(/\/+$/, '')

export const USE_BACKEND = import.meta.env.VITE_USE_BACKEND !== 'false'
export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()

export interface ApiUser {
  id: number
  displayName: string
  email: string
  emailVerified?: boolean
  emailVerifiedAt?: string | null
  hasPassword?: boolean
  bio: string
  avatar: string | null
  primaryDevice: string
  resurfacingFrequency: string
  planId: 'free' | 'plus' | 'max'
  cloudQuotaMb: number
  cloudUsedBytes?: number
  cloudUsedMb: number
  isSyncEnabled: boolean
  vaultLockEnabled?: boolean
  hasVaultLockPassword?: boolean
  createdAt?: string
}

export interface ApiSpace {
  id: number
  name: string
  sort_order?: number
  memory_count?: number
}

export interface ApiMemory {
  id: string
  clientUid?: string | null
  title: string
  category: string
  spaceId: number
  source: string
  detailKind?: MemoryDetailKind | null
  price?: string | null
  location?: string | null
  ocrText: string
  notes: string
  image?: string | null
  fileSizeBytes?: number
  isSynced?: boolean
  tags: string[]
  savedAgo: string
  savedDaysAgo: number
  createdAtMs: number
  createdAt?: string
  updatedAt?: string
}

export interface ApiCollection {
  id: string
  name: string
  description: string
  isSuggested: boolean
  memoryIds: string[]
  createdAt: string
}

export interface ApiConnection {
  id: string
  title: string
  reason: string
  memoryIds: string[]
  createdAt?: string
}

export interface ApiResurfacingPrompt {
  id: string
  memoryId?: string | null
  memoryTitle?: string | null
  memoryImage?: string | null
  kind: 'memory' | 'collection' | 'connection'
  text: string
  meta: string
  targetRoute: string
  isSnoozed: boolean
  isDismissed: boolean
  createdAt?: string
}

export interface ApiBookConfig {
  id?: number
  spaceId: number
  spaceName: string
  title: string
  subtitle: string
  authorName: string
  sequenceOrder: 'chronological' | 'newest' | 'custom'
  customOrderIds: string[]
  excludedIds: string[]
  updatedAt?: string
}

export class ApiError extends Error {
  status: number
  data?: Record<string, unknown>
  constructor(message: string, status: number, data?: Record<string, unknown>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed
  }
  if (trimmed.startsWith('/')) {
    return `${API_ORIGIN}${trimmed}`
  }
  return trimmed
}

const CLOUD_UNAVAILABLE_MSG =
  'Cloud service is currently unavailable. Please try again later, or continue as Guest to save everything locally on this device.'

function isBackendConfiguredForCurrentHost(): boolean {
  if (typeof window === 'undefined') return true
  const pageHost = window.location.hostname.toLowerCase()
  const isHostedSite = pageHost !== 'localhost' && pageHost !== '127.0.0.1'
  const pointsToLocalhost =
    API_BASE_URL.includes('://localhost') || API_BASE_URL.includes('://127.0.0.1')
  return !(isHostedSite && pointsToLocalhost)
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    body?: Record<string, unknown>
    auth?: boolean
  } = {},
): Promise<T> {
  if (!isBackendConfiguredForCurrentHost()) {
    throw new ApiError(CLOUD_UNAVAILABLE_MSG, 503)
  }

  const { method = 'GET', body, auth = true } = options
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = getAuthToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(CLOUD_UNAVAILABLE_MSG, 0)
  }

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new ApiError(CLOUD_UNAVAILABLE_MSG, response.status || 503)
  }

  let payload: Record<string, unknown> = {}
  try {
    payload = (await response.json()) as Record<string, unknown>
  } catch {
    throw new ApiError(CLOUD_UNAVAILABLE_MSG, response.status || 503)
  }

  if (!response.ok || payload.ok === false) {
    const message =
      typeof payload.error === 'string' && payload.error
        ? payload.error
        : `Request failed with status ${response.status}`
    if (response.status === 401 && auth) {
      setAuthToken(null)
    }
    throw new ApiError(message, response.status, payload)
  }

  return payload as T
}

export const api = {
  // Health
  health: () =>
    request<{ service: string; status: string; phpVersion: string }>('/health', { auth: false }),

  // Auth
  register: (data: {
    displayName: string
    email: string
    password: string
    primaryDevice?: string
    resurfacingFrequency?: string
    bestPicks?: string[]
  }) =>
    request<{
      requiresVerification?: boolean
      email?: string
      message?: string
      devVerificationCode?: string
      token?: string
      user?: ApiUser
    }>('/auth/register', {
      method: 'POST',
      body: data,
      auth: false,
    }),

  verifyEmail: (data: { email: string; code: string; device?: string }) =>
    request<{ message: string; token: string; user: ApiUser }>('/auth/verify-email', {
      method: 'POST',
      body: data,
      auth: false,
    }),

  resendVerification: (email: string) =>
    request<{ message: string; devVerificationCode?: string; alreadyVerified?: boolean }>(
      '/auth/resend-verification',
      {
        method: 'POST',
        body: { email },
        auth: false,
      },
    ),

  googleAuth: (data: {
    credential?: string
    accessToken?: string
    device?: string
    completeSignup?: boolean
    displayName?: string
    password?: string
    primaryDevice?: string
    resurfacingFrequency?: string
    bestPicks?: string[]
  }) =>
    request<{
      needsSignup?: boolean
      googleProfile?: {
        email: string
        displayName: string
        avatar: string | null
        googleSub: string
      }
      token?: string
      user?: ApiUser
    }>('/auth/google', {
      method: 'POST',
      body: data,
      auth: false,
    }),

  login: (data: { email: string; password: string; device?: string }) =>
    request<{ token: string; user: ApiUser }>('/auth/login', {
      method: 'POST',
      body: data,
      auth: false,
    }),

  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),

  me: () => request<{ user: ApiUser }>('/auth/me'),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    request<{ message: string; hasPassword?: boolean }>('/auth/change-password', {
      method: 'POST',
      body: data,
    }),

  forgotPassword: (email: string) =>
    request<{ message: string; devOtp?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
      auth: false,
    }),

  resetPassword: (data: { email: string; otp: string; newPassword: string }) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: data,
      auth: false,
    }),

  // Profile & Plan
  updateProfile: (data: {
    displayName?: string
    email?: string
    bio?: string
    avatar?: string | null
    primaryDevice?: string
    resurfacingFrequency?: string
    isSyncEnabled?: boolean
  }) => request<{ user: ApiUser }>('/profile', { method: 'PUT', body: data }),

  updatePlan: (planId: 'free' | 'plus' | 'max') =>
    request<{ message: string; user: ApiUser }>('/plan', {
      method: 'PUT',
      body: { planId },
    }),

  updateVaultLock: (data: {
    enabled: boolean
    vaultPassword?: string
    currentVaultPassword?: string
  }) =>
    request<{ message: string; user: ApiUser }>('/profile/vault-lock', {
      method: 'PUT',
      body: data,
    }),

  verifyVaultLock: (vaultPassword: string) =>
    request<{ unlocked: boolean }>('/profile/vault-lock/verify', {
      method: 'POST',
      body: { vaultPassword },
    }),

  // Spaces
  getSpaces: () => request<{ spaces: ApiSpace[] }>('/spaces'),

  createSpace: (name: string) =>
    request<{ space: ApiSpace }>('/spaces', { method: 'POST', body: { name } }),

  renameSpace: (id: number, name: string) =>
    request<{ message: string; id: number; name: string }>(`/spaces/${id}`, {
      method: 'PUT',
      body: { name },
    }),

  deleteSpace: (id: number) =>
    request<{ message: string; reassignedToSpaceId: number }>(`/spaces/${id}`, {
      method: 'DELETE',
    }),

  // Memories
  getMemories: (params?: { space?: string; time?: string; q?: string }) => {
    const qs = new URLSearchParams()
    if (params?.space) qs.set('space', params.space)
    if (params?.time && params.time !== 'all') qs.set('time', params.time)
    if (params?.q) qs.set('q', params.q)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return request<{ memories: ApiMemory[] }>(`/memories${suffix}`)
  },

  createMemory: (data: {
    title: string
    category: string
    spaceId?: number
    source?: string
    detailKind?: MemoryDetailKind
    price?: string
    location?: string
    ocrText?: string
    notes?: string
    tags?: string[]
    image?: string
  }) =>
    request<{ memory: ApiMemory; cloudUsedBytes?: number; cloudUsedMb?: number }>('/memories', {
      method: 'POST',
      body: data,
    }),

  updateMemory: (
    id: string,
    data: {
      title: string
      category: string
      spaceId?: number
      detailKind?: MemoryDetailKind
      price?: string
      location?: string
      notes: string
      tags: string[]
      image?: string
    },
  ) =>
    request<{ memory: ApiMemory; cloudUsedBytes?: number; cloudUsedMb?: number }>(`/memories/${id}`, {
      method: 'PUT',
      body: data,
    }),

  deleteMemory: (id: string) =>
    request<{ message: string; cloudUsedBytes?: number; cloudUsedMb?: number }>(`/memories/${id}`, {
      method: 'DELETE',
    }),

  // Collections
  getCollections: () => request<{ collections: ApiCollection[] }>('/collections'),

  createCollection: (data: { name: string; description?: string; memoryIds?: string[] }) =>
    request<{ collection: ApiCollection }>('/collections', { method: 'POST', body: data }),

  toggleMemoryInCollection: (collectionId: string, memoryId: string) =>
    request<{ linked: boolean }>(`/collections/${collectionId}/toggle-memory`, {
      method: 'POST',
      body: { memoryId: Number(memoryId) },
    }),

  acceptSuggestedCollection: (collectionId: string) =>
    request<{ message: string }>(`/collections/${collectionId}/accept`, {
      method: 'POST',
    }),

  deleteCollection: (collectionId: string) =>
    request<{ message: string }>(`/collections/${collectionId}`, {
      method: 'DELETE',
    }),

  // Connections
  getConnections: () => request<{ manualConnections: ApiConnection[] }>('/connections'),

  createConnection: (data: { title: string; reason: string; memoryIds: string[] }) =>
    request<{ connection: ApiConnection }>('/connections', { method: 'POST', body: data }),

  deleteConnection: (id: string) =>
    request<{ message: string }>(`/connections/${id}`, { method: 'DELETE' }),

  // Resurfacing
  getResurfacing: () =>
    request<{ frequency: string; prompts: ApiResurfacingPrompt[] }>('/resurfacing'),

  snoozePrompt: (id: string) =>
    request<{ message: string }>(`/resurfacing/${id}/snooze`, { method: 'POST' }),

  dismissPrompt: (id: string) =>
    request<{ message: string }>(`/resurfacing/${id}/dismiss`, { method: 'POST' }),

  restorePrompt: (id: string) =>
    request<{ message: string }>(`/resurfacing/${id}/restore`, { method: 'POST' }),

  // Memory Books
  getBook: (spaceId: number) => request<{ book: ApiBookConfig }>(`/books/${spaceId}`),

  saveBook: (
    spaceId: number,
    data: {
      title: string
      subtitle: string
      authorName: string
      sequenceOrder: 'chronological' | 'newest' | 'custom'
      customOrderIds: string[]
      excludedIds: string[]
    },
  ) => request<{ book: ApiBookConfig }>(`/books/${spaceId}`, { method: 'PUT', body: data }),

  // Offline-first Sync
  syncPull: (since?: string) => {
    const suffix = since ? `?since=${encodeURIComponent(since)}` : ''
    return request<{
      serverTime: string
      isSyncEnabled: boolean
      spaces: ApiSpace[]
      memories: ApiMemory[]
      deletedMemoryIds: string[]
    }>(`/sync/pull${suffix}`)
  },

  syncPush: (memories: Array<Record<string, unknown>>) =>
    request<{
      serverTime: string
      synced: Array<{ id: string; clientUid: string | null }>
      skippedQuota: string[]
      cloudUsedMb: number
      cloudQuotaMb: number
    }>('/sync/push', { method: 'POST', body: { memories } }),

  // Cloud Smart AI Orchestrator (Vault Plus / Max)
  aiOrchestrate: (data: {
    prompt: string
    image?: string
    context: {
      spaces: string[]
      memories: Array<{ title: string; category: string; price?: string; notes: string; tags: string[] }>
      organizedFiles: Array<{ name: string; category: string; month: string }>
    }
  }) =>
    request<{ mode: string; planId: string; reply: string }>('/ai/orchestrate', {
      method: 'POST',
      body: data,
    }),
}
