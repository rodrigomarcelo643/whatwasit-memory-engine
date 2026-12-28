import type {
  AdminActiveVault,
  AdminAnalyticsResponse,
  AdminFeedSharingResponse,
  AdminLegalDocument,
  AdminManagedUser,
  AdminPricingPlan,
  AdminSecurityLogsResponse,
  AdminUser,
} from '@/@types/admin'

const ADMIN_TOKEN_KEY = 'whatwasit_admin_token'

const IS_FILE_PROTOCOL =
  typeof window !== 'undefined' && window.location.protocol === 'file:'

const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || 'http://localhost').replace(/\/+$/, '')

// Uses isolated Admin PHP backend (/backend/admin/api/v1)
export const ADMIN_API_BASE_URL = IS_FILE_PROTOCOL
  ? `${API_ORIGIN}/whatwasit-app/backend/admin/api/v1`
  : '/admin-api/v1'

export class AdminApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
  }
}

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAdminToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(ADMIN_TOKEN_KEY, token)
    } else {
      localStorage.removeItem(ADMIN_TOKEN_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

async function adminRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const { method = 'GET', body, auth = true } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (auth) {
    const token = getAdminToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  let res: Response
  try {
    res = await fetch(`${ADMIN_API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new AdminApiError(
      'Admin backend is unreachable. Ensure Apache & MySQL are running.',
      0,
    )
  }

  let data: Record<string, unknown> = {}
  try {
    data = (await res.json()) as Record<string, unknown>
  } catch {
    // Non-JSON response
  }

  if (!res.ok) {
    throw new AdminApiError(
      typeof data.error === 'string' ? data.error : `Admin request failed (${res.status})`,
      res.status,
    )
  }

  return data as T
}

export const adminApi = {
  login: (username: string, password: string) =>
    adminRequest<{ message: string; token: string; admin: AdminUser }>('/auth/login', {
      method: 'POST',
      body: { username, password },
      auth: false,
    }),

  googleLogin: (accessToken: string) =>
    adminRequest<{ message: string; token: string; admin: AdminUser }>('/auth/google', {
      method: 'POST',
      body: { accessToken },
      auth: false,
    }),

  me: () => adminRequest<{ admin: AdminUser }>('/auth/me'),

  logout: () => adminRequest<{ message: string }>('/auth/logout', { method: 'POST' }),

  getAnalytics: () => adminRequest<AdminAnalyticsResponse>('/analytics'),

  getUsers: (params?: { q?: string; plan?: string }) => {
    const qs = new URLSearchParams()
    if (params?.q) qs.set('q', params.q)
    if (params?.plan) qs.set('plan', params.plan)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return adminRequest<{ users: AdminManagedUser[] }>(`/users${suffix}`)
  },

  updateUserPlan: (userId: number, planId: 'free' | 'plus' | 'max') =>
    adminRequest<{ message: string; userId: number; planId: string; cloudQuotaMb: number }>(
      `/users/${userId}/plan`,
      { method: 'PUT', body: { planId } },
    ),

  getVaults: () => adminRequest<{ vaults: AdminActiveVault[] }>('/vaults'),

  getFeedSharing: () => adminRequest<AdminFeedSharingResponse>('/feed-sharing'),

  getAdmins: () => adminRequest<{ admins: AdminUser[] }>('/admins'),

  createAdmin: (payload: {
    displayName: string
    username: string
    email: string
    password: string
    role: 'super_admin' | 'admin' | 'analyst'
  }) =>
    adminRequest<{ message: string; admin: AdminUser }>('/admins', {
      method: 'POST',
      body: payload,
    }),

  deleteAdmin: (adminId: number) =>
    adminRequest<{ message: string }>(`/admins/${adminId}`, {
      method: 'DELETE',
    }),

  getSecurityLogs: (params?: { severity?: string; q?: string }) => {
    const qs = new URLSearchParams()
    if (params?.severity) qs.set('severity', params.severity)
    if (params?.q) qs.set('q', params.q)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    return adminRequest<AdminSecurityLogsResponse>(`/security-logs${suffix}`)
  },

  revokeOtherSessions: () =>
    adminRequest<{ message: string; revokedCount: number }>('/security-logs/revoke-sessions', {
      method: 'POST',
    }),

  getPolicies: () => adminRequest<{ documents: AdminLegalDocument[] }>('/policies'),

  updatePolicy: (
    docKey: 'terms' | 'privacy',
    payload: { title: string; versionLabel: string; content: string },
  ) =>
    adminRequest<{ message: string; docKey: string; updatedAt: string; updatedByName: string }>(
      `/policies/${docKey}`,
      {
        method: 'PUT',
        body: payload,
      },
    ),

  getPricing: () => adminRequest<{ plans: AdminPricingPlan[] }>('/pricing'),

  updatePricing: (
    planId: 'free' | 'plus' | 'max',
    data: {
      name: string
      tagline: string
      monthlyPricePhp: number
      yearlyPricePhp: number
      quotaMb: number
      deviceLimitLabel: string
    },
  ) =>
    adminRequest<{ message: string; planId: string }>(`/pricing/${planId}`, {
      method: 'PUT',
      body: data,
    }),
}
