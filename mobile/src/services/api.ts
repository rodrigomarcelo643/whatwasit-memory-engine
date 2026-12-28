import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import type { MobileUser, PlanId, ShareUserProfile } from '../types/vault'

const TOKEN_KEY = 'whatwasit_auth_token'
const GUEST_KEY = 'whatwasit_guest_mode'
const USER_NAME_KEY = 'whatwasit_user_name'

const DEFAULT_ORIGIN = Platform.OS === 'android' ? 'http://10.0.2.2' : 'http://localhost'

export const API_ORIGIN = (process.env.EXPO_PUBLIC_API_ORIGIN || DEFAULT_ORIGIN).replace(
  /\/+$/,
  '',
)

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || `${API_ORIGIN}/whatwasit-app/backend/api/v1`
).replace(/\/+$/, '')

export class MobileApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'MobileApiError'
    this.status = status
  }
}

export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed
  }
  if (trimmed.startsWith('/')) {
    return `${API_ORIGIN}${trimmed}`
  }
  return trimmed
}

export async function getAuthToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY)
  } catch {
    return null
  }
}

export async function setAuthToken(token: string | null): Promise<void> {
  try {
    if (token) await SecureStore.setItemAsync(TOKEN_KEY, token)
    else await SecureStore.deleteItemAsync(TOKEN_KEY)
  } catch {
    // Ignore storage errors
  }
}

export async function getSavedDisplayName(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(USER_NAME_KEY)
  } catch {
    return null
  }
}

export async function setSavedDisplayName(name: string | null): Promise<void> {
  try {
    if (name) await SecureStore.setItemAsync(USER_NAME_KEY, name)
    else await SecureStore.deleteItemAsync(USER_NAME_KEY)
  } catch {
    // Ignore storage errors
  }
}

export async function isGuestMode(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(GUEST_KEY)) === '1'
  } catch {
    return false
  }
}

export async function setGuestMode(active: boolean): Promise<void> {
  try {
    if (active) await SecureStore.setItemAsync(GUEST_KEY, '1')
    else await SecureStore.deleteItemAsync(GUEST_KEY)
  } catch {
    // Ignore storage errors
  }
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
    body?: Record<string, unknown>
    auth?: boolean
  } = {},
): Promise<T> {
  const { method = 'GET', body, auth = true } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = await getAuthToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new MobileApiError(
      'Unable to reach WhatWasIT? Cloud right now. You can continue using your vault offline.',
      0,
    )
  }

  let data: Record<string, unknown> = {}
  try {
    data = (await res.json()) as Record<string, unknown>
  } catch {
    // Non-JSON response
  }

  if (!res.ok || data.ok === false) {
    throw new MobileApiError(
      typeof data.error === 'string' && data.error
        ? data.error
        : `Request failed (${res.status})`,
      res.status,
    )
  }

  return data as T
}

const deviceLabel = Platform.OS === 'ios' ? 'iOS App' : 'Android App'

export const mobileApi = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: MobileUser }>('/auth/login', {
      method: 'POST',
      body: { email, password, device: deviceLabel },
      auth: false,
    }),

  register: (data: {
    displayName: string
    email: string
    password: string
    primaryDevice: string
    resurfacingFrequency: string
    bestPicks: string[]
  }) =>
    request<{
      requiresVerification?: boolean
      email?: string
      message?: string
      token?: string
      user?: MobileUser
    }>('/auth/register', {
      method: 'POST',
      body: data,
      auth: false,
    }),

  verifyEmail: (email: string, code: string) =>
    request<{ message: string; token: string; user: MobileUser }>('/auth/verify-email', {
      method: 'POST',
      body: { email, code, device: deviceLabel },
      auth: false,
    }),

  resendVerification: (email: string) =>
    request<{ message: string; alreadyVerified?: boolean }>('/auth/resend-verification', {
      method: 'POST',
      body: { email },
      auth: false,
    }),

  forgotPassword: (email: string) =>
    request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
      auth: false,
    }),

  resetPassword: (email: string, otp: string, newPassword: string) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: { email, otp, newPassword },
      auth: false,
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    }),

  me: () => request<{ user: MobileUser }>('/auth/me'),

  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),

  // Profile & Plan
  updateProfile: (data: Record<string, unknown>) =>
    request<{ user: MobileUser }>('/profile', { method: 'PUT', body: data }),

  updatePlan: (planId: PlanId) =>
    request<{ message: string; user: MobileUser }>('/plan', {
      method: 'PUT',
      body: { planId },
    }),

  // Vault Data
  getSpaces: () => request<{ spaces: Array<{ id: number; name: string }> }>('/spaces'),

  createSpace: (name: string) =>
    request<{ space: { id: number; name: string } }>('/spaces', {
      method: 'POST',
      body: { name },
    }),

  getMemories: () =>
    request<{
      memories: Array<{
        id: string
        title: string
        category: string
        notes: string
        price?: string
        location?: string
        tags: string[]
        image?: string | null
        isSynced?: boolean
        createdAt: string
      }>
    }>('/memories'),

  createMemory: (data: {
    title: string
    category: string
    notes: string
    price?: string
    location?: string
    tags: string[]
    source?: string
    image?: string
  }) => request<{ memory: { id: string } }>('/memories', { method: 'POST', body: data }),

  updateMemory: (
    id: string,
    data: { title: string; category: string; notes: string; tags: string[] },
  ) => request<{ memory: { id: string } }>(`/memories/${id}`, { method: 'PUT', body: data }),

  deleteMemory: (id: string) => request<{ message: string }>(`/memories/${id}`, { method: 'DELETE' }),

  // Sharing
  searchShareUsers: (q: string) =>
    request<{ users: ShareUserProfile[] }>(`/share/users?q=${encodeURIComponent(q)}`),

  shareMemoryWithUser: (memoryId: string, recipientUserId: number, note?: string) =>
    request<{ message: string }>(`/share/memory/${memoryId}`, {
      method: 'POST',
      body: { recipientUserId, note },
    }),

  getIncomingShares: () =>
    request<{
      items: Array<{
        shareId: number
        note?: string | null
        sharedAt: string
        ownerName: string
        ownerEmail: string
        memory: {
          id: string
          title: string
          category: string
          notes: string
          image?: string | null
        }
      }>
    }>('/share/incoming'),

  getOutgoingShares: () =>
    request<{
      items: Array<{
        shareId: number
        note?: string | null
        sharedAt: string
        recipientName: string
        recipientEmail: string
        memory: {
          id: string
          title: string
          category: string
          notes: string
          image?: string | null
        }
      }>
    }>('/share/outgoing'),

  // Vault AI
  aiOrchestrate: (prompt: string, spaces: string[], memories: Array<{ title: string; category: string; notes: string; tags: string[] }>) =>
    request<{ mode: string; reply: string }>('/ai/orchestrate', {
      method: 'POST',
      body: {
        prompt,
        context: { spaces, memories, organizedFiles: [] },
      },
    }),
}
