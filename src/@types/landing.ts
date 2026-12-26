import type { Component } from 'vue'

export interface CaptureSlide {
  id: string
  image: string
  imageAlt: string
  category: string
  categoryTone: string
  savedDate: string
  highlightBadge: string
  title: string
  subtitle: string
  description: string
  source: string
  tags: string[]
}

export interface DemoQuery {
  query: string
  image: string
  resultTitle: string
  category: string
  savedAgo: string
  matchReason: string
  snippet: string
}

export interface VaultCardItem {
  id: string
  title: string
  source: string
  meta: string
  image: string
  tiltClass: string
}

export interface VaultCollection {
  id: string
  name: string
  count: string
  cards: VaultCardItem[]
}

export interface PricingPlan {
  id: string
  name: string
  tagline: string
  monthlyPrice: string
  yearlyPrice: string
  yearlyNote?: string
  storageBadge: string
  popular?: boolean
  ctaLabel: string
  features: string[]
}

export interface CapabilityRow {
  feature: string
  offline: 'yes' | 'limited' | 'no'
  online: 'yes'
}

export interface CategoryPick {
  id: string
  name: string
  hint: string
  icon: Component
  iconBg: string
  custom?: boolean
}

export type OnboardingStep = 1 | 2 | 3 | 4 | 5
export type RecoveryStep = 1 | 2 | 3 | 4
