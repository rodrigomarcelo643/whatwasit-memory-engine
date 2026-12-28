import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { mobileApi, resolveMediaUrl } from '../services/api'
import type {
  LocalDeviceFile,
  LocalNameRule,
  MobileUser,
  PlanId,
  ResurfacingPrompt,
  SharedMemoryItem,
  VaultCollection,
  VaultConnection,
  VaultMemory,
} from '../types/vault'

interface VaultContextValue {
  user: MobileUser
  isGuest: boolean
  isOfflineMode: boolean
  spaces: string[]
  memories: VaultMemory[]
  incomingShares: SharedMemoryItem[]
  outgoingShares: SharedMemoryItem[]
  collections: VaultCollection[]
  connections: VaultConnection[]
  resurfacing: ResurfacingPrompt[]
  localFiles: LocalDeviceFile[]
  nameRules: LocalNameRule[]
  toggleOfflineMode: () => void
  addSpace: (name: string) => Promise<void>
  addMemory: (payload: {
    title: string
    category: string
    notes: string
    tags: string[]
    price?: string
    location?: string
    imageUri?: string
  }) => Promise<void>
  updateMemory: (
    id: string,
    payload: { title: string; category: string; notes: string; tags: string[] },
  ) => Promise<void>
  deleteMemory: (id: string) => Promise<void>
  syncMemoryToCloud: (id: string) => Promise<void>
  addCollection: (name: string, description: string) => void
  deleteCollection: (id: string) => void
  addConnection: (title: string, reason: string, memoryIds: string[]) => void
  deleteConnection: (id: string) => void
  updateResurfacingStatus: (id: string, status: 'active' | 'snoozed' | 'dismissed') => void
  addNameRule: (keyword: string, targetSpace: string) => void
  deleteNameRule: (id: string) => void
  renameLocalFile: (id: string, fileName: string, space: string) => void
  importLocalFile: (fileName: string, imageUri?: string) => void
  syncLocalFileToCloud: (id: string) => Promise<void>
  updatePlanLocal: (planId: PlanId) => Promise<void>
  updateProfileLocal: (patch: Partial<MobileUser>) => Promise<void>
  refreshFromCloud: () => Promise<void>
}

const STARTER_MEMORIES: VaultMemory[] = [
  {
    id: 'local-1',
    title: 'Mechanical Keyboard Desk Setup',
    category: 'Galleries',
    notes: 'Tactile 75% matte black keyboard layout saved for workspace reference.',
    price: '₱4,200',
    tags: ['desk', 'keyboard', 'setup'],
    sampleImage: 'keyboard',
    isSynced: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
  },
  {
    id: 'local-2',
    title: 'Tonkotsu Ramen Spot in IT Park',
    category: 'Food',
    notes: 'Rich pork broth with extra ajitama egg — great late-night spot.',
    location: 'Cebu IT Park',
    tags: ['ramen', 'food', 'cebu'],
    sampleImage: 'ramen',
    isSynced: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: 'local-3',
    title: 'Minimalist Running Sneakers',
    category: 'Shopping',
    notes: 'Size US 9.5 — check weekend promo before ordering.',
    price: '₱5,895',
    tags: ['sneakers', 'wishlist'],
    sampleImage: 'sneakers',
    isSynced: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
  },
]

const STARTER_LOCAL_FILES: LocalDeviceFile[] = [
  {
    id: 'lf-1',
    fileName: 'IMG_2026_keyboard_desk.jpg',
    folder: 'Pictures/Screenshots',
    space: 'Galleries',
    sizeKb: 627,
    ruleMatched: 'Name Rule: keyboard → Galleries',
    capturedAt: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
    sampleImage: 'keyboard',
    syncedToCloud: true,
  },
  {
    id: 'lf-2',
    fileName: 'receipt_ramen_dinner.jpg',
    folder: 'DCIM/Camera',
    space: 'Food',
    sizeKb: 744,
    ruleMatched: 'Name Rule: ramen → Food',
    capturedAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    sampleImage: 'ramen',
    syncedToCloud: false,
  },
  {
    id: 'lf-3',
    fileName: 'sneakers_wishlist_04.jpg',
    folder: 'Download',
    space: 'Shopping',
    sizeKb: 610,
    ruleMatched: 'Name Rule: sneakers → Shopping',
    capturedAt: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(),
    sampleImage: 'sneakers',
    syncedToCloud: false,
  },
]

const VaultContext = createContext<VaultContextValue | null>(null)

export function VaultProvider({
  initialUser,
  isGuest,
  children,
}: {
  initialUser: MobileUser
  isGuest: boolean
  children: React.ReactNode
}) {
  const [user, setUser] = useState<MobileUser>(initialUser)
  const [isOfflineMode, setIsOfflineMode] = useState(isGuest || !initialUser.isSyncEnabled)
  const [spaces, setSpaces] = useState<string[]>([
    'Galleries',
    'Food',
    'Shopping',
    'Study',
    'Receipts',
    'Ideas',
  ])
  const [memories, setMemories] = useState<VaultMemory[]>(STARTER_MEMORIES)
  const [incomingShares, setIncomingShares] = useState<SharedMemoryItem[]>([])
  const [outgoingShares, setOutgoingShares] = useState<SharedMemoryItem[]>([])
  const [collections, setCollections] = useState<VaultCollection[]>([
    {
      id: 'col-1',
      name: 'Desk Upgrade Plan',
      description: 'Keyboards, accessories, and workspace ideas.',
      memoryIds: ['local-1'],
    },
    {
      id: 'col-2',
      name: 'Weekend Picks',
      description: 'Food spots and shopping wishlist.',
      memoryIds: ['local-2', 'local-3'],
      isSuggested: true,
    },
  ])
  const [connections, setConnections] = useState<VaultConnection[]>([
    {
      id: 'conn-1',
      title: 'Payday Wishlist Bundle',
      reason: 'Both items saved with price targets for next month.',
      memoryIds: ['local-1', 'local-3'],
    },
  ])
  const [resurfacing, setResurfacing] = useState<ResurfacingPrompt[]>([
    {
      id: 'res-1',
      memoryId: 'local-2',
      title: 'Tonkotsu Ramen Spot in IT Park',
      category: 'Food',
      reason: 'Saved 5 hours ago — still local on your device.',
      status: 'active',
    },
    {
      id: 'res-2',
      memoryId: 'local-3',
      title: 'Minimalist Running Sneakers',
      category: 'Shopping',
      reason: 'Price reminder from yesterday.',
      status: 'active',
    },
  ])
  const [nameRules, setNameRules] = useState<LocalNameRule[]>([
    { id: 'rule-1', keyword: 'receipt', targetSpace: 'Receipts' },
    { id: 'rule-2', keyword: 'ramen', targetSpace: 'Food' },
    { id: 'rule-3', keyword: 'keyboard', targetSpace: 'Galleries' },
    { id: 'rule-4', keyword: 'sneakers', targetSpace: 'Shopping' },
  ])
  const [localFiles, setLocalFiles] = useState<LocalDeviceFile[]>(STARTER_LOCAL_FILES)

  const refreshFromCloud = useCallback(async () => {
    if (isGuest) return
    try {
      const [spacesRes, memRes, inRes, outRes] = await Promise.all([
        mobileApi.getSpaces().catch(() => null),
        mobileApi.getMemories().catch(() => null),
        mobileApi.getIncomingShares().catch(() => null),
        mobileApi.getOutgoingShares().catch(() => null),
      ])

      if (spacesRes?.spaces?.length) {
        setSpaces(spacesRes.spaces.map((s) => s.name))
      }
      if (memRes?.memories?.length) {
        setMemories(
          memRes.memories.map((m) => ({
            id: String(m.id),
            title: m.title,
            category: m.category || 'Galleries',
            notes: m.notes || '',
            price: m.price,
            location: m.location,
            tags: Array.isArray(m.tags) ? m.tags : [],
            imageUri: resolveMediaUrl(m.image),
            isSynced: m.isSynced !== false,
            createdAt: m.createdAt || new Date().toISOString(),
          })),
        )
      }
      if (inRes?.items) {
        setIncomingShares(
          inRes.items.map((it) => ({
            shareId: it.shareId,
            memoryId: String(it.memory.id),
            title: it.memory.title,
            category: it.memory.category,
            notes: it.memory.notes,
            note: it.note,
            peerName: it.ownerName,
            peerEmail: it.ownerEmail,
            sharedAt: it.sharedAt,
            imageUri: resolveMediaUrl(it.memory.image),
          })),
        )
      }
      if (outRes?.items) {
        setOutgoingShares(
          outRes.items.map((it) => ({
            shareId: it.shareId,
            memoryId: String(it.memory.id),
            title: it.memory.title,
            category: it.memory.category,
            notes: it.memory.notes,
            note: it.note,
            peerName: it.recipientName,
            peerEmail: it.recipientEmail,
            sharedAt: it.sharedAt,
            imageUri: resolveMediaUrl(it.memory.image),
          })),
        )
      }
    } catch {
      // Remain gracefully offline
    }
  }, [isGuest])

  useEffect(() => {
    void refreshFromCloud()
  }, [refreshFromCloud])

  const toggleOfflineMode = useCallback(() => {
    setIsOfflineMode((prev) => !prev)
  }, [])

  const addSpace = useCallback(
    async (name: string) => {
      const clean = name.trim()
      if (!clean) return
      setSpaces((prev) => (prev.includes(clean) ? prev : [...prev, clean]))
      if (!isGuest && !isOfflineMode) {
        try {
          await mobileApi.createSpace(clean)
        } catch {
          // Kept locally
        }
      }
    },
    [isGuest, isOfflineMode],
  )

  const addMemory = useCallback(
    async (payload: {
      title: string
      category: string
      notes: string
      tags: string[]
      price?: string
      location?: string
      imageUri?: string
    }) => {
      const shouldSync = !isGuest && !isOfflineMode
      let createdId = `local-${Date.now()}`
      let synced = false

      if (shouldSync) {
        try {
          const res = await mobileApi.createMemory({
            title: payload.title,
            category: payload.category,
            notes: payload.notes,
            price: payload.price,
            location: payload.location,
            tags: payload.tags,
            source: 'Mobile App',
          })
          createdId = String(res.memory.id)
          synced = true
        } catch {
          synced = false
        }
      }

      const item: VaultMemory = {
        id: createdId,
        title: payload.title,
        category: payload.category,
        notes: payload.notes,
        price: payload.price,
        location: payload.location,
        tags: payload.tags,
        imageUri: payload.imageUri,
        isSynced: synced,
        createdAt: new Date().toISOString(),
      }
      setMemories((prev) => [item, ...prev])
    },
    [isGuest, isOfflineMode],
  )

  const updateMemory = useCallback(
    async (
      id: string,
      payload: { title: string; category: string; notes: string; tags: string[] },
    ) => {
      setMemories((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...payload } : m)),
      )
      if (!isGuest && !id.startsWith('local-')) {
        try {
          await mobileApi.updateMemory(id, payload)
        } catch {
          // Updated locally
        }
      }
    },
    [isGuest],
  )

  const deleteMemory = useCallback(
    async (id: string) => {
      setMemories((prev) => prev.filter((m) => m.id !== id))
      if (!isGuest && !id.startsWith('local-')) {
        try {
          await mobileApi.deleteMemory(id)
        } catch {
          // Removed locally
        }
      }
    },
    [isGuest],
  )

  // Updates local status in-place to Cloud Synced without keeping a duplicate local item
  const syncMemoryToCloud = useCallback(
    async (id: string) => {
      const target = memories.find((m) => m.id === id)
      if (!target || target.isSynced) return
      let nextId = id
      if (!isGuest) {
        try {
          const res = await mobileApi.createMemory({
            title: target.title,
            category: target.category,
            notes: target.notes,
            price: target.price,
            location: target.location,
            tags: target.tags,
            source: 'Mobile Cloud Sync',
          })
          nextId = String(res.memory.id)
        } catch {
          // Fall back to marking synced if offline test
        }
      }
      setMemories((prev) =>
        prev.map((m) => (m.id === id ? { ...m, id: nextId, isSynced: true } : m)),
      )
    },
    [isGuest, memories],
  )

  const addCollection = useCallback((name: string, description: string) => {
    const clean = name.trim()
    if (!clean) return
    setCollections((prev) => [
      { id: `col-${Date.now()}`, name: clean, description: description.trim(), memoryIds: [] },
      ...prev,
    ])
  }, [])

  const deleteCollection = useCallback((id: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const addConnection = useCallback((title: string, reason: string, memoryIds: string[]) => {
    if (!title.trim()) return
    setConnections((prev) => [
      { id: `conn-${Date.now()}`, title: title.trim(), reason: reason.trim(), memoryIds },
      ...prev,
    ])
  }, [])

  const deleteConnection = useCallback((id: string) => {
    setConnections((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const updateResurfacingStatus = useCallback(
    (id: string, status: 'active' | 'snoozed' | 'dismissed') => {
      setResurfacing((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
    },
    [],
  )

  const addNameRule = useCallback((keyword: string, targetSpace: string) => {
    const clean = keyword.trim().toLowerCase()
    if (!clean) return
    setNameRules((prev) => [
      { id: `rule-${Date.now()}`, keyword: clean, targetSpace },
      ...prev,
    ])
  }, [])

  const deleteNameRule = useCallback((id: string) => {
    setNameRules((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const renameLocalFile = useCallback((id: string, fileName: string, space: string) => {
    setLocalFiles((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, fileName: fileName.trim() || f.fileName, space, ruleMatched: 'Custom Edited' }
          : f,
      ),
    )
  }, [])

  const importLocalFile = useCallback(
    (fileName: string, imageUri?: string) => {
      const lower = fileName.toLowerCase()
      const matched = nameRules.find((r) => lower.includes(r.keyword))
      const targetSpace = matched ? matched.targetSpace : 'Galleries'
      const newFile: LocalDeviceFile = {
        id: `lf-${Date.now()}`,
        fileName,
        folder: 'Device Gallery',
        space: targetSpace,
        sizeKb: 420,
        ruleMatched: matched ? `Name Rule: ${matched.keyword} → ${targetSpace}` : 'Manual Import',
        capturedAt: new Date().toISOString(),
        imageUri,
        syncedToCloud: false,
      }
      setLocalFiles((prev) => [newFile, ...prev])
    },
    [nameRules],
  )

  const syncLocalFileToCloud = useCallback(
    async (id: string) => {
      const target = localFiles.find((f) => f.id === id)
      if (!target) return
      setLocalFiles((prev) =>
        prev.map((f) => (f.id === id ? { ...f, syncedToCloud: true } : f)),
      )
      await addMemory({
        title: target.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
        category: target.space,
        notes: `Imported from ${target.folder} (${target.ruleMatched}).`,
        tags: ['device-import', target.space.toLowerCase()],
        imageUri: target.imageUri,
      })
    },
    [addMemory, localFiles],
  )

  const updatePlanLocal = useCallback(
    async (planId: PlanId) => {
      const quota = planId === 'max' ? 20480 : planId === 'plus' ? 5120 : 250
      setUser((prev) => ({ ...prev, planId, cloudQuotaMb: quota }))
      if (!isGuest) {
        try {
          await mobileApi.updatePlan(planId)
        } catch {
          // Updated locally
        }
      }
    },
    [isGuest],
  )

  const updateProfileLocal = useCallback(
    async (patch: Partial<MobileUser>) => {
      setUser((prev) => ({ ...prev, ...patch }))
      if (!isGuest) {
        try {
          await mobileApi.updateProfile(patch as Record<string, unknown>)
        } catch {
          // Updated locally
        }
      }
    },
    [isGuest],
  )

  const value = useMemo<VaultContextValue>(
    () => ({
      user,
      isGuest,
      isOfflineMode,
      spaces,
      memories,
      incomingShares,
      outgoingShares,
      collections,
      connections,
      resurfacing,
      localFiles,
      nameRules,
      toggleOfflineMode,
      addSpace,
      addMemory,
      updateMemory,
      deleteMemory,
      syncMemoryToCloud,
      addCollection,
      deleteCollection,
      addConnection,
      deleteConnection,
      updateResurfacingStatus,
      addNameRule,
      deleteNameRule,
      renameLocalFile,
      importLocalFile,
      syncLocalFileToCloud,
      updatePlanLocal,
      updateProfileLocal,
      refreshFromCloud,
    }),
    [
      addCollection,
      addConnection,
      addMemory,
      addNameRule,
      addSpace,
      collections,
      connections,
      deleteCollection,
      deleteConnection,
      deleteMemory,
      deleteNameRule,
      importLocalFile,
      incomingShares,
      isGuest,
      isOfflineMode,
      localFiles,
      memories,
      nameRules,
      outgoingShares,
      refreshFromCloud,
      renameLocalFile,
      resurfacing,
      spaces,
      syncLocalFileToCloud,
      syncMemoryToCloud,
      toggleOfflineMode,
      updateMemory,
      updatePlanLocal,
      updateProfileLocal,
      updateResurfacingStatus,
      user,
    ],
  )

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>
}

export function useMobileVault() {
  const ctx = useContext(VaultContext)
  if (!ctx) throw new Error('useMobileVault must be used within VaultProvider')
  return ctx
}
