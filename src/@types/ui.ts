import type { Component } from 'vue'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: string
  variant: ToastVariant
  title?: string
  message: string
  durationMs: number
}

export interface ScrollRevealOptions {
  y?: number
  duration?: number
  staggerStep?: number
  threshold?: number
}

export interface TourStep {
  id: string
  route: string
  target: string
  mobileTarget?: string
  badge: string
  title: string
  mobileTitle?: string
  description: string
  mobileDescription?: string
  tip: string
  mobileTip?: string
  icon: Component
  mobileOnly?: boolean
  desktopOnly?: boolean
}

export interface ResolvedTourStep {
  id: string
  route: string
  target: string
  badge: string
  title: string
  description: string
  tip: string
  icon: Component
}

export interface HighlightRect {
  top: number
  left: number
  width: number
  height: number
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'inverse' | 'icon'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface BaseSelectOption {
  value: string
  label: string
}

export interface BaseTabItem {
  id: string
  label: string
  icon?: Component
  count?: number
}

export type SkeletonVariant =
  | 'sidebar'
  | 'navbar'
  | 'library'
  | 'board'
  | 'recall'
  | 'collections'
  | 'connections'
  | 'resurfacing'
  | 'settings'

export type LandingSectionSkeleton = 'capture' | 'recall' | 'collections' | 'pricing' | 'offline'

export interface NavLinkItem {
  label: string
  href: string
  icon?: Component
}
