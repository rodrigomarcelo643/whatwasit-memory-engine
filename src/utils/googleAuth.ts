import type { GoogleAccountsOAuth2 } from '@/@types/desktop'

/**
 * Lightweight Google Identity Services (GIS) OAuth2 helper.
 * Reads VITE_GOOGLE_CLIENT_ID from .env and opens Google's official OAuth popup
 * requesting verified email + profile scope.
 */
const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2
      }
    }
  }
}

let scriptPromise: Promise<void> | null = null

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In requires a browser environment.'))
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve()
  }
  if (scriptPromise) {
    return scriptPromise
  }

  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google Sign-In script.')),
        { once: true },
      )
      return
    }
    const script = document.createElement('script')
    script.src = GIS_SCRIPT_URL
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () =>
      reject(new Error('Failed to load Google Sign-In script. Check your internet connection.'))
    document.head.appendChild(script)
  })

  return scriptPromise
}

export function isGoogleClientConfigured(): boolean {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
  return clientId.length > 10 && !clientId.startsWith('your-google-client-id')
}

export async function requestGoogleAccessToken(): Promise<string> {
  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
  if (!isGoogleClientConfigured()) {
    throw new Error(
      'Google Sign-In is currently unavailable. Please sign in with email or continue as Guest for offline local use.',
    )
  }

  // Packaged Electron desktop apps load from file:// which Google GIS blocks.
  // Use the RFC 8252 System-Browser Loopback OAuth flow via Electron IPC instead.
  const electron = typeof window !== 'undefined' ? window.whatwasitElectron : undefined
  if (electron?.isElectron && electron.googleOAuthSignIn) {
    const res = await electron.googleOAuthSignIn(clientId)
    if (!res.ok || !res.accessToken) {
      throw new Error(res.error || 'Google sign-in was cancelled.')
    }
    return res.accessToken
  }

  await loadGoogleIdentityScript()

  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new Error('Google Identity Services did not initialize properly.')
  }

  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || 'Google sign-in was cancelled.'))
          return
        }
        if (!response.access_token) {
          reject(new Error('No access token returned by Google.'))
          return
        }
        resolve(response.access_token)
      },
      error_callback: (err) => {
        reject(new Error(err.message || 'Google sign-in popup was closed or blocked.'))
      },
    })

    client.requestAccessToken({ prompt: 'select_account' })
  })
}
