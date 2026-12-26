import { expect, test } from '@playwright/test'

const API_ROOT = (
  process.env.VITE_API_BASE_URL || 'http://localhost/whatwasit-app/backend/api'
).replace(/\/+$/, '')

const V1 = API_ROOT.endsWith('/v1') ? API_ROOT : `${API_ROOT}/v1`
const LEGACY = API_ROOT.replace(/\/v1$/i, '')

test.describe.serial('QA 06 — Pure PHP Backend API (/api/v1)', () => {
  const uniqueEmail = `qa.api.${Date.now()}@example.com`
  const password = 'QaPassword!2026'
  let token = ''
  let createdSpaceId = 0
  let createdMemoryId = ''
  let createdCollectionId = ''
  let backendUp = false

  test.beforeAll(async ({ request }) => {
    try {
      const res = await request.get(`${V1}/health`, { timeout: 4000 })
      backendUp = res.ok()
    } catch {
      backendUp = false
    }
  })

  test('health check, API versioning headers, legacy fallback & unsupported v2', async ({ request }) => {
    test.skip(!backendUp, 'XAMPP Pure PHP backend is not running on localhost')

    // 1. Versioned /api/v1/health
    const v1Res = await request.get(`${V1}/health`)
    expect(v1Res.status()).toBe(200)
    expect(v1Res.headers()['x-api-version']).toBe('v1')
    expect(v1Res.headers()['x-request-id']).toBeTruthy()
    const v1Json = await v1Res.json()
    expect(v1Json.ok).toBe(true)
    expect(v1Json.apiVersion).toBe('v1')
    expect(v1Json.status).toBe('healthy')

    // 2. Backwards-compatible legacy /api/health
    const legacyRes = await request.get(`${LEGACY}/health`)
    expect(legacyRes.status()).toBe(200)
    expect(legacyRes.headers()['x-api-legacy-fallback']).toBe('true')

    // 3. Unsupported version /api/v2/health -> 404
    const v2Res = await request.get(`${LEGACY}/v2/health`)
    expect(v2Res.status()).toBe(404)
  })

  test('auth register, verify email, me, login & unauthorized 401 guard', async ({ request }) => {
    test.skip(!backendUp, 'XAMPP Pure PHP backend is not running on localhost')

    // Unauthenticated /auth/me must reject with 401
    const unauthRes = await request.get(`${V1}/auth/me`)
    expect(unauthRes.status()).toBe(401)

    // Register a fresh QA user
    const regRes = await request.post(`${V1}/auth/register`, {
      data: {
        displayName: 'QA API User',
        email: uniqueEmail,
        password,
        primaryDevice: 'Web / Desktop',
        resurfacingFrequency: 'Weekly',
        bestPicks: ['Personal'],
      },
    })
    expect(regRes.status()).toBeLessThan(300)
    const regJson = await regRes.json()
    expect(regJson.ok).toBe(true)

    if (regJson.token) {
      token = regJson.token
    } else if (regJson.devVerificationCode) {
      const verifyRes = await request.post(`${V1}/auth/verify-email`, {
        data: {
          email: uniqueEmail,
          code: String(regJson.devVerificationCode),
        },
      })
      expect(verifyRes.status()).toBe(200)
      const verifyJson = await verifyRes.json()
      expect(verifyJson.ok).toBe(true)
      token = verifyJson.token
    }

    test.skip(!token, 'Email verification SMTP code required in production mode (no devVerificationCode)')

    // Authenticated /auth/me succeeds
    const meRes = await request.get(`${V1}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(meRes.status()).toBe(200)
    const meJson = await meRes.json()
    expect(meJson.user.email).toBe(uniqueEmail)
  })

  test('profile update, 4-digit Vault MPIN lock (422 wrong / 200 right) & AI plan gate', async ({ request }) => {
    test.skip(!backendUp || !token, 'Requires running backend and verified QA token')
    const headers = { Authorization: `Bearer ${token}` }

    // Update profile bio
    const profRes = await request.put(`${V1}/profile`, {
      headers,
      data: { displayName: 'QA API User', bio: 'Automated Playwright QA' },
    })
    expect(profRes.status()).toBe(200)

    // Enable 4-digit Vault MPIN lock
    const lockRes = await request.put(`${V1}/profile/vault-lock`, {
      headers,
      data: { enabled: true, vaultPassword: '1234' },
    })
    expect(lockRes.status()).toBe(200)

    // Wrong MPIN must return 422 (never 401 so Bearer session stays intact)
    const badPinRes = await request.post(`${V1}/profile/vault-lock/verify`, {
      headers,
      data: { vaultPassword: '9999' },
    })
    expect(badPinRes.status()).toBe(422)

    // Correct MPIN unlocks
    const okPinRes = await request.post(`${V1}/profile/vault-lock/verify`, {
      headers,
      data: { vaultPassword: '1234' },
    })
    expect(okPinRes.status()).toBe(200)
    const okPinJson = await okPinRes.json()
    expect(okPinJson.unlocked).toBe(true)

    // Cloud Smart AI on Free plan must return 402 upgradeRequired
    const freeAiRes = await request.post(`${V1}/ai/orchestrate`, {
      headers,
      data: { prompt: 'Vault summary', context: { spaces: [], memories: [], organizedFiles: [] } },
    })
    expect(freeAiRes.status()).toBe(402)

    // Upgrade to Vault Plus -> Cloud Smart AI succeeds (200)
    const planRes = await request.put(`${V1}/plan`, {
      headers,
      data: { planId: 'plus' },
    })
    expect(planRes.status()).toBe(200)

    const plusAiRes = await request.post(`${V1}/ai/orchestrate`, {
      headers,
      data: { prompt: 'Vault summary', context: { spaces: ['Personal'], memories: [], organizedFiles: [] } },
    })
    expect(plusAiRes.status()).toBe(200)
    const plusAiJson = await plusAiRes.json()
    expect(plusAiJson.ok).toBe(true)
    expect(plusAiJson.reply).toBeTruthy()
  })

  test('Spaces, Memories, Collections & Sync CRUD + logout', async ({ request }) => {
    test.skip(!backendUp || !token, 'Requires running backend and verified QA token')
    const headers = { Authorization: `Bearer ${token}` }

    // Spaces: Create -> List -> Rename
    const spCreate = await request.post(`${V1}/spaces`, {
      headers,
      data: { name: 'QA Space' },
    })
    expect(spCreate.status()).toBeLessThan(300)
    const spJson = await spCreate.json()
    createdSpaceId = spJson.space.id

    const spRename = await request.put(`${V1}/spaces/${createdSpaceId}`, {
      headers,
      data: { name: 'QA Space Renamed' },
    })
    expect(spRename.status()).toBe(200)

    // Memories: Create -> List -> Update -> Delete
    const memCreate = await request.post(`${V1}/memories`, {
      headers,
      data: {
        title: 'QA API Memory',
        category: 'QA Space Renamed',
        spaceId: createdSpaceId,
        source: 'Playwright QA',
        price: '₱500',
        detailKind: 'price',
        notes: 'Created by automated backend QA',
        tags: ['qa', 'api'],
      },
    })
    expect(memCreate.status()).toBeLessThan(300)
    const memJson = await memCreate.json()
    createdMemoryId = String(memJson.memory.id)

    const memList = await request.get(`${V1}/memories`, { headers })
    expect(memList.status()).toBe(200)

    const memUpdate = await request.put(`${V1}/memories/${createdMemoryId}`, {
      headers,
      data: {
        title: 'QA API Memory Updated',
        category: 'QA Space Renamed',
        spaceId: createdSpaceId,
        notes: 'Updated by QA',
        tags: ['qa'],
      },
    })
    expect(memUpdate.status()).toBe(200)

    // Collections: Create -> Delete
    const colCreate = await request.post(`${V1}/collections`, {
      headers,
      data: { name: 'QA Collection', description: 'API test', memoryIds: [createdMemoryId] },
    })
    expect(colCreate.status()).toBeLessThan(300)
    const colJson = await colCreate.json()
    createdCollectionId = String(colJson.collection.id)

    const colDel = await request.delete(`${V1}/collections/${createdCollectionId}`, { headers })
    expect(colDel.status()).toBe(200)

    // Sync Pull
    const syncRes = await request.get(`${V1}/sync/pull`, { headers })
    expect(syncRes.status()).toBe(200)
    const syncJson = await syncRes.json()
    expect(syncJson.ok).toBe(true)

    // Cleanup Memory + Logout
    const memDel = await request.delete(`${V1}/memories/${createdMemoryId}`, { headers })
    expect(memDel.status()).toBe(200)

    const logoutRes = await request.post(`${V1}/auth/logout`, { headers })
    expect(logoutRes.status()).toBe(200)
  })
})
