export type PlanId = 'free' | 'plus' | 'max'

export interface MobileUser {
  id: number
  displayName: string
  email: string
  bio?: string
  planId: PlanId
  cloudQuotaMb: number
  cloudUsedMb: number
  isSyncEnabled: boolean
  primaryDevice?: string
  resurfacingFrequency?: string
  emailVerified?: boolean
  vaultLockEnabled?: boolean
}

export interface VaultMemory {
  id: string
  title: string
  category: string
  notes: string
  price?: string
  location?: string
  tags: string[]
  imageUri?: string
  sampleImage?: 'keyboard' | 'ramen' | 'sneakers'
  isSynced: boolean
  createdAt: string
}

export interface VaultCollection {
  id: string
  name: string
  description: string
  memoryIds: string[]
  isSuggested?: boolean
}

export interface VaultConnection {
  id: string
  title: string
  reason: string
  memoryIds: string[]
}

export interface ResurfacingPrompt {
  id: string
  memoryId: string
  title: string
  category: string
  reason: string
  status: 'active' | 'snoozed' | 'dismissed'
}

export interface ShareUserProfile {
  id: number
  displayName: string
  email: string
}

export interface SharedMemoryItem {
  shareId: number
  memoryId: string
  title: string
  category: string
  notes: string
  note?: string | null
  peerName: string
  peerEmail: string
  sharedAt: string
  imageUri?: string
}

export interface LocalDeviceFile {
  id: string
  fileName: string
  folder: string
  space: string
  sizeKb: number
  ruleMatched: string
  capturedAt: string
  imageUri?: string
  sampleImage?: 'keyboard' | 'ramen' | 'sneakers'
  syncedToCloud: boolean
}

export interface LocalNameRule {
  id: string
  keyword: string
  targetSpace: string
}

export type BottomTabId = 'feed' | 'recall' | 'local' | 'profile'

export type WorkspaceModuleId =
  | 'library'
  | 'board'
  | 'book'
  | 'collections'
  | 'connections'
  | 'resurfacing'
  | 'device-files'
  | 'ai'

export function formatBadgeCount(count: number): string {
  if (count <= 0) return ''
  return count >= 100 ? '99+' : String(count)
}
