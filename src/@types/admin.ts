export interface AdminUser {
  id: number
  username: string
  displayName: string
  email: string
  role: string
  lastLoginAt: string | null
  createdAt: string
}

export interface AdminAnalyticsKpis {
  totalUsers: number
  verifiedUsers: number
  cloudSyncEnabledUsers: number
  activeVaults: number
  totalSpaces: number
  totalMemories: number
  syncedMemories: number
  totalCloudMb: number
  totalShares: number
  estimatedMrrPhp: number
}

export interface AdminTrendPoint {
  date: string
  label: string
  signups: number
  memories: number
}

export interface AdminRecentUser {
  id: number
  displayName: string
  email: string
  planId: 'free' | 'plus' | 'max' | string
  verified: boolean
  createdAt: string
}

export interface AdminAnalyticsResponse {
  kpis: AdminAnalyticsKpis
  planBreakdown: {
    free: number
    plus: number
    max: number
  }
  trend: AdminTrendPoint[]
  recentUsers: AdminRecentUser[]
}

export interface AdminManagedUser {
  id: number
  displayName: string
  email: string
  planId: 'free' | 'plus' | 'max'
  cloudQuotaMb: number
  cloudUsedMb: number
  isSyncEnabled: boolean
  verified: boolean
  primaryDevice: string
  memoryCount: number
  spaceCount: number
  createdAt: string
}

export interface AdminActiveVault {
  userId: number
  ownerName: string
  ownerEmail: string
  planId: 'free' | 'plus' | 'max' | string
  cloudQuotaMb: number
  cloudUsedMb: number
  isSyncEnabled: boolean
  spaceCount: number
  memoryCount: number
  syncedCount: number
  lastActivityAt: string | null
}

export interface AdminPricingPlan {
  planId: 'free' | 'plus' | 'max'
  name: string
  tagline: string
  monthlyPricePhp: number
  yearlyPricePhp: number
  quotaMb: number
  deviceLimitLabel: string
  isPopular: boolean
  updatedAt: string
}

export interface AdminFeedItem {
  id: number
  title: string
  category: string
  ownerName: string
  ownerEmail: string
  isSynced: boolean
  sizeKb: number
  shareCount: number
  createdAt: string
}

export interface AdminShareRecord {
  shareId: number
  memoryId: number
  memoryTitle: string
  category: string
  ownerName: string
  ownerEmail: string
  recipientName: string
  recipientEmail: string
  note: string | null
  sharedAt: string
}

export interface AdminFeedSharingResponse {
  summary: {
    totalMemories: number
    syncedMemories: number
    localMemories: number
    totalShares: number
    uniqueSharers: number
    uniqueRecipients: number
  }
  recentFeed: AdminFeedItem[]
  recentShares: AdminShareRecord[]
}

export interface AdminAuditLog {
  id: number
  actorType: string
  actorLabel: string
  action: string
  targetLabel: string | null
  severity: 'info' | 'warning' | 'critical' | string
  ipAddress: string | null
  details: string | null
  createdAt: string
}

export interface AdminSecurityLogsResponse {
  summary: {
    activeAdminSessions: number
    totalEvents: number
    warnings24h: number
    failedLogins24h: number
  }
  logs: AdminAuditLog[]
}

export interface AdminLegalDocument {
  docKey: 'terms' | 'privacy'
  title: string
  versionLabel: string
  content: string
  updatedByName: string
  updatedAt: string
}
