export type MemoryDetailKind =
  | 'price'
  | 'duration'
  | 'location'
  | 'schedule'
  | 'metric'
  | 'custom'

export interface DemoMemory {
  id: string
  title: string
  category: string
  source: string
  savedAgo: string
  savedDaysAgo: number
  createdAtMs: number
  price?: string
  detailKind?: MemoryDetailKind
  location?: string
  ocrText: string
  notes: string
  tags: string[]
  image?: string
  fileSizeBytes?: number
  isSynced?: boolean
  shareToken?: string | null
  shareExpiresAt?: string | null
}

export type TimeRangeFilter = 'all' | 'today' | 'week' | 'month'

export interface DemoReminder {
  id: string
  prompt: string
  meta: string
  kind: 'memory' | 'collection' | 'connection'
  memoryId?: string
  targetRoute: string
  dismissed: boolean
  snoozed: boolean
}

export interface DemoCollection {
  id: string
  name: string
  description: string
  isSuggested: boolean
  memoryIds: string[]
  createdAt: string
}

export type VaultPlanId = 'free' | 'plus' | 'max'

export interface VaultPlanInfo {
  id: VaultPlanId
  name: string
  shortLabel: string
  monthlyPrice: string
  yearlyPrice: string
  yearlyNote?: string
  quotaMb: number
  quotaLabel: string
  deviceLimitLabel: string
  features: string[]
}

export interface DemoConnection {
  id: string
  title: string
  reason: string
  memoryIds: string[]
  createdAt: string
}

export interface PendingGoogleSignup {
  email: string
  displayName: string
  avatar: string | null
  googleSub: string
  accessToken?: string
  credential?: string
}
