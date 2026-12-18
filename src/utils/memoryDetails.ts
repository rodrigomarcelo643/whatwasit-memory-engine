import type { Component } from 'vue'
import { Banknote, Bookmark, Calendar, Clock, Gauge, MapPin } from 'lucide-vue-next'
import type { BaseSelectOption } from '@/components/ui/BaseSelect.vue'

export type MemoryDetailKind = 'price' | 'duration' | 'location' | 'schedule' | 'metric' | 'custom'

export const DETAIL_KIND_OPTIONS: BaseSelectOption[] = [
  { value: 'price', label: 'Price (₱)' },
  { value: 'duration', label: 'Hours / Duration' },
  { value: 'location', label: 'Location / Spot' },
  { value: 'schedule', label: 'Date / Time' },
  { value: 'metric', label: 'Quantity / Metric' },
  { value: 'custom', label: 'Custom Detail' },
]

export const EDIT_DETAIL_KIND_OPTIONS: BaseSelectOption[] = [
  { value: 'price', label: 'Price (₱)' },
  { value: 'duration', label: 'Hours / Duration' },
  { value: 'schedule', label: 'Date / Time' },
  { value: 'metric', label: 'Quantity / Metric' },
  { value: 'custom', label: 'Custom Detail' },
]

export function inferDetailKindFromSpace(spaceName: string): MemoryDetailKind {
  const s = spaceName.toLowerCase()
  if (s.includes('shop') || s.includes('buy') || s.includes('wishlist')) return 'price'
  if (
    s.includes('learn') ||
    s.includes('fit') ||
    s.includes('ojt') ||
    s.includes('work') ||
    s.includes('study') ||
    s.includes('track')
  ) {
    return 'duration'
  }
  if (s.includes('place') || s.includes('food') || s.includes('travel') || s.includes('cafe')) {
    return 'location'
  }
  return 'custom'
}

export function inferDetailKindFromValue(value?: string, explicit?: MemoryDetailKind): MemoryDetailKind {
  if (explicit) return explicit
  if (!value) return 'custom'
  const v = value.trim().toLowerCase()
  if (v.includes('₱') || v.includes('$') || v.includes('php')) return 'price'
  if (/\b(\d+(\.\d+)?\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes))\b/.test(v)) return 'duration'
  if (/\b(am|pm|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/.test(v)) return 'schedule'
  if (/\b(km|kg|lbs|sets|reps|pcs|gb|mb|size)\b/.test(v)) return 'metric'
  return 'custom'
}

export function getDetailFieldConfig(kind: MemoryDetailKind): { icon: Component; label: string } {
  switch (kind) {
    case 'duration':
      return { icon: Clock, label: 'Hours / Duration (e.g. 4 hrs, 1h 30m)' }
    case 'location':
      return { icon: MapPin, label: 'Location (e.g. BGC Flagship)' }
    case 'schedule':
      return { icon: Calendar, label: 'Date / Schedule (e.g. Dec 24 · 7 PM)' }
    case 'metric':
      return { icon: Gauge, label: 'Metric (e.g. 3 sets, 5 km, Size 9.5)' }
    case 'custom':
      return { icon: Bookmark, label: 'Quick detail (optional)' }
    default:
      return { icon: Banknote, label: 'Price (optional, e.g. ₱2,499)' }
  }
}

export function getDetailBadgeIcon(value?: string, explicit?: MemoryDetailKind): Component {
  const kind = inferDetailKindFromValue(value, explicit)
  return getDetailFieldConfig(kind).icon
}
