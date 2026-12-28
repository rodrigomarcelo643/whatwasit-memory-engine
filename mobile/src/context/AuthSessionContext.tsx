import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { Platform } from 'react-native'
import {
  getAuthToken,
  getSavedDisplayName,
  isGuestMode,
  mobileApi,
  setAuthToken,
  setGuestMode,
  setSavedDisplayName,
} from '../services/api'
import type { MobileUser, VaultMemory } from '../types/vault'

const DEFAULT_USER: MobileUser = {
  id: 0,
  displayName: 'Member',
  email: 'Offline Vault',
  planId: 'free',
  cloudQuotaMb: 250,
  cloudUsedMb: 0,
  isSyncEnabled: false,
  primaryDevice: Platform.OS === 'ios' ? 'iOS' : 'Android',
}

interface AuthSessionContextValue {
  user: MobileUser
  isGuest: boolean
  hasExistingSession: boolean
  sessionChecked: boolean
  isVaultOpening: boolean
  vaultGreeting: string
  // Global modals state shared across Expo Router tabs & workspace screens
  captureOpen: boolean
  setCaptureOpen: (v: boolean) => void
  editingMemory: VaultMemory | null
  setEditingMemory: (m: VaultMemory | null) => void
  sharingMemory: VaultMemory | null
  setSharingMemory: (m: VaultMemory | null) => void
  logoutModalOpen: boolean
  setLogoutModalOpen: (v: boolean) => void
  completeAuth: (user: MobileUser, isGuest?: boolean) => void
  triggerVaultOpening: (name?: string) => void
  finishVaultOpening: () => void
  signOut: () => Promise<void>
}

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null)

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MobileUser>(DEFAULT_USER)
  const [isGuest, setIsGuest] = useState(false)
  const [hasExistingSession, setHasExistingSession] = useState(false)
  const [sessionChecked, setSessionChecked] = useState(false)
  const [isVaultOpening, setIsVaultOpening] = useState(false)
  const [vaultGreeting, setVaultGreeting] = useState('Welcome back')

  const [captureOpen, setCaptureOpen] = useState(false)
  const [editingMemory, setEditingMemory] = useState<VaultMemory | null>(null)
  const [sharingMemory, setSharingMemory] = useState<VaultMemory | null>(null)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)

  useEffect(() => {
    let active = true
    async function restoreSession() {
      try {
        const guest = await isGuestMode()
        if (guest) {
          if (!active) return
          const savedName = (await getSavedDisplayName()) || 'Guest'
          setIsGuest(true)
          setUser({ ...DEFAULT_USER, displayName: savedName, email: 'Offline Guest Vault' })
          setHasExistingSession(true)
          return
        }

        const token = await getAuthToken()
        if (!token) return

        try {
          const res = await mobileApi.me()
          if (!active) return
          setUser(res.user)
          await setSavedDisplayName(res.user.displayName)
          setHasExistingSession(true)
        } catch {
          const cachedName = await getSavedDisplayName()
          if (active && cachedName) {
            setUser({ ...DEFAULT_USER, displayName: cachedName })
            setHasExistingSession(true)
          }
        }
      } finally {
        if (active) setSessionChecked(true)
      }
    }
    void restoreSession()
    return () => {
      active = false
    }
  }, [])

  const triggerVaultOpening = useCallback(
    (name?: string) => {
      setVaultGreeting(`Welcome back, ${name || user.displayName || 'Member'}`)
      setIsVaultOpening(true)
    },
    [user.displayName],
  )

  const finishVaultOpening = useCallback(() => {
    setIsVaultOpening(false)
  }, [])

  const completeAuth = useCallback((nextUser: MobileUser, guest = false) => {
    setUser(nextUser)
    setIsGuest(guest)
    setHasExistingSession(true)
    setVaultGreeting(`Welcome back, ${nextUser.displayName || 'Member'}`)
    setIsVaultOpening(true)
  }, [])

  const signOut = useCallback(async () => {
    try {
      await mobileApi.logout()
    } catch {
      // Clear local session even if offline
    }
    await setAuthToken(null)
    await setGuestMode(false)
    await setSavedDisplayName(null)
    setIsGuest(false)
    setHasExistingSession(false)
    setUser(DEFAULT_USER)
    setLogoutModalOpen(false)
  }, [])

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      user,
      isGuest,
      hasExistingSession,
      sessionChecked,
      isVaultOpening,
      vaultGreeting,
      captureOpen,
      setCaptureOpen,
      editingMemory,
      setEditingMemory,
      sharingMemory,
      setSharingMemory,
      logoutModalOpen,
      setLogoutModalOpen,
      completeAuth,
      triggerVaultOpening,
      finishVaultOpening,
      signOut,
    }),
    [
      captureOpen,
      completeAuth,
      editingMemory,
      finishVaultOpening,
      hasExistingSession,
      isGuest,
      isVaultOpening,
      logoutModalOpen,
      sessionChecked,
      sharingMemory,
      signOut,
      triggerVaultOpening,
      user,
      vaultGreeting,
    ],
  )

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>
}

export function useAuthSession() {
  const ctx = useContext(AuthSessionContext)
  if (!ctx) throw new Error('useAuthSession must be used within AuthSessionProvider')
  return ctx
}
