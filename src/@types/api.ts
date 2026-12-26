import type { MemoryDetailKind } from './vault'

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
  shareToken?: string | null
  shareExpiresAt?: string | null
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

export interface ShareUserProfile {
  id: number
  displayName: string
  email: string
  avatar: string | null
}

export interface MemoryShareRecipient {
  shareId: number
  userId: number
  displayName: string
  email: string
  avatar: string | null
  note?: string | null
  sharedAt: string
  sharedAgo: string
}

export interface IncomingSharedMemory {
  shareId: number
  shareNote?: string | null
  sharedAt: string
  sharedAgo: string
  sharedBy: ShareUserProfile
  memory: ApiMemory
}

export interface OutgoingSharedMemory {
  memory: ApiMemory
  recipients: MemoryShareRecipient[]
}
