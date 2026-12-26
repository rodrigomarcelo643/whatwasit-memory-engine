import type { Component } from 'vue'
import type { DemoMemory } from './vault'

export interface SidebarNavItem {
  to: string
  label: string
  icon: Component
  tourId: string
  badge?: number
}

export interface SidebarNavGroup {
  id: string
  label: string
  items: SidebarNavItem[]
}

export interface BottomTab {
  id: 'library' | 'recall' | 'hub' | 'files' | 'settings'
  label: string
  to?: string
  icon: Component
}

export interface LauncherTile {
  id: string
  label: string
  sub: string
  icon: Component
  iconBg: string
  to?: string
  badge?: number
}

export type CaptureMode = 'media' | 'link' | 'voice' | 'text'

export interface ConnectionThread {
  id: string
  title: string
  reason: string
  type: 'auto' | 'manual'
  items: DemoMemory[]
  sharedTag?: string
}

export interface ScoredResult {
  memory: DemoMemory
  score: number
  reasons: string[]
}

export type SequenceOrder = 'chronological' | 'newest' | 'custom'

export interface BookSpaceConfig {
  title: string
  subtitle: string
  author: string
  order: SequenceOrder
  customOrderIds: string[]
  excludedIds: string[]
}

export interface HardboundTheme {
  coverBg: string
  spineBg: string
  foilText: string
  foilBorder: string
  badgeBg: string
  ribbonBg: string
  seriesLabel: string
}
