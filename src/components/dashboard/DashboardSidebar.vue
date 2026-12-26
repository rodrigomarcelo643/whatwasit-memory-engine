<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { SidebarNavGroup } from '@/@types/dashboard'
import {
  ArrowUpRight,
  BellRing,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  Clapperboard,
  Crown,
  DoorOpen,
  EllipsisVertical,
  FolderKanban,
  FolderSync,
  HardDrive,
  LayoutGrid,
  Network,
  Plus,
  Scan,
  Search,
  SlidersHorizontal,
  Vault,
  X,
  Zap,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useVaultStore } from '@/composables/useVaultStore'
import { formatBadgeCount } from '@/utils/formatBadgeCount'
import mainLogo from '@/assets/logo/main_logo.png'

const props = defineProps<{
  spaces: string[]
  collapsed: boolean
  mobileOpen: boolean
  isOfflineMode: boolean
  userName: string
  userEmail: string
  totalMemories: number
  resurfacingCount: number
}>()

const emit = defineEmits<{
  (e: 'toggle-collapse'): void
  (e: 'close-mobile'): void
  (e: 'open-capture'): void
  (e: 'add-space'): void
  (e: 'toggle-offline'): void
  (e: 'exit-dashboard'): void
}>()

const route = useRoute()
const router = useRouter()
const { currentPlan, cloudUsedLabel, cloudUsagePercent, syncedMemoriesCount, userAvatar } =
  useVaultStore()

const showAllSpaces = ref(false)
const MAX_VISIBLE_SPACES = 4
const isAccountMenuOpen = ref(false)
const accountMenuRef = ref<HTMLElement | null>(null)

function handleOutsideClick(e: MouseEvent) {
  if (accountMenuRef.value && !accountMenuRef.value.contains(e.target as Node)) {
    isAccountMenuOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutsideClick)
})

function handleAccountSettings() {
  isAccountMenuOpen.value = false
  go('/dashboard/settings')
}

function handleAccountLogout() {
  isAccountMenuOpen.value = false
  emit('close-mobile')
  emit('exit-dashboard')
}

// On mobile drawer, ALWAYS show full labels even if desktop rail was collapsed
const isCompact = computed(() => props.collapsed && !props.mobileOpen)

const navGroups = computed<SidebarNavGroup[]>(() => [
  {
    id: 'vault',
    label: 'Vault',
    items: [
      {
        to: '/dashboard',
        label: 'Memory Feed',
        icon: Clapperboard,
        tourId: 'nav-feed',
        badge: props.totalMemories,
      },
      {
        to: '/dashboard/library',
        label: 'Memory Library',
        icon: LayoutGrid,
        tourId: 'nav-library',
      },
      { to: '/dashboard/vault-board', label: 'Vault Board', icon: Vault, tourId: 'nav-board' },
      { to: '/dashboard/book', label: 'Memory Book', icon: BookOpen, tourId: 'nav-book' },
    ],
  },
  {
    id: 'discover',
    label: 'Discover',
    items: [
      { to: '/dashboard/recall', label: 'Recall Search', icon: Search, tourId: 'nav-recall' },
      {
        to: '/dashboard/collections',
        label: 'Collections',
        icon: FolderKanban,
        tourId: 'nav-collections',
      },
      { to: '/dashboard/connections', label: 'Connections', icon: Network, tourId: 'nav-connections' },
      {
        to: '/dashboard/resurfacing',
        label: 'Resurfacing',
        icon: BellRing,
        tourId: 'nav-resurfacing',
        badge: props.resurfacingCount,
      },
    ],
  },
  {
    id: 'local',
    label: 'Local Device',
    items: [
      {
        to: '/dashboard/local-files',
        label: 'Local Vault',
        icon: FolderSync,
        tourId: 'nav-local-files',
      },
      {
        to: '/dashboard/my-computer',
        label: 'My Computer',
        icon: HardDrive,
        tourId: 'nav-my-computer',
      },
    ],
  },
])

const SPACE_BADGE_STYLES = [
  'bg-indigo-100/90 text-indigo-700',
  'bg-violet-100/90 text-violet-700',
  'bg-emerald-100/90 text-emerald-700',
  'bg-amber-100/90 text-amber-700',
  'bg-rose-100/90 text-rose-700',
  'bg-sky-100/90 text-sky-700',
  'bg-teal-100/90 text-teal-700',
  'bg-orange-100/90 text-orange-700',
]

function getSpaceBadgeClass(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return SPACE_BADGE_STYLES[hash % SPACE_BADGE_STYLES.length]!
}

const visibleSpaces = computed(() =>
  showAllSpaces.value ? props.spaces : props.spaces.slice(0, MAX_VISIBLE_SPACES),
)

const hiddenSpacesCount = computed(() => Math.max(0, props.spaces.length - MAX_VISIBLE_SPACES))

const userInitial = computed(() =>
  props.userName.trim() ? props.userName.trim().charAt(0).toUpperCase() : 'W',
)

const activeSpaceParam = computed(() =>
  typeof route.params.space === 'string' ? decodeURIComponent(route.params.space) : null,
)

function isNavActive(to: string) {
  if (to === '/dashboard') {
    return route.path === '/dashboard' && !activeSpaceParam.value
  }
  return route.path === to
}

function go(path: string) {
  router.push(path)
  emit('close-mobile')
}
</script>

<template>
  <!-- Mobile Backdrop -->
  <div
    v-if="mobileOpen"
    class="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs lg:hidden"
    @click="emit('close-mobile')"
  />

  <!-- Sidebar Drawer / Desktop Rail -->
  <aside
    aria-label="Dashboard sidebar"
    class="fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/85 bg-white transition-all duration-300 lg:sticky lg:top-0 lg:z-30 lg:h-screen"
    :class="[
      isCompact ? 'lg:w-[76px]' : 'lg:w-[264px]',
      mobileOpen
        ? 'w-[276px] translate-x-0 shadow-2xl'
        : 'w-[276px] -translate-x-full lg:translate-x-0',
    ]"
  >
    <!-- Single Desktop Expand / Collapse Handle on Sidebar Edge (no duplicate!) -->
    <button
      type="button"
      :aria-label="isCompact ? 'Expand sidebar' : 'Collapse sidebar'"
      class="group absolute top-5 -right-3 z-40 hidden h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition-all hover:border-brand-indigo/45 hover:text-brand-deep lg:flex"
      @click="emit('toggle-collapse')"
    >
      <ChevronsRight v-if="isCompact" class="h-3.5 w-3.5" />
      <ChevronsLeft v-else class="h-3.5 w-3.5" />
      <span
        role="tooltip"
        class="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
      >
        {{ isCompact ? 'Expand sidebar' : 'Collapse sidebar' }}
      </span>
    </button>

    <!-- Top Brand Header -->
    <div
      class="flex h-16 shrink-0 items-center border-b border-slate-100"
      :class="isCompact ? 'justify-center px-2' : 'justify-between px-4'"
    >
      <button
        type="button"
        class="group relative flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
        @click="go('/dashboard')"
      >
        <img
          :src="mainLogo"
          alt="WhatWasIT?"
          class="h-9 w-9 shrink-0 rounded-xl object-contain shadow-xs"
        />
        <div v-if="!isCompact" class="min-w-0 leading-none">
          <p class="font-display truncate text-[17px] font-extrabold tracking-[-0.03em]">
            <span class="text-slate-900">WhatWas</span><span class="brand-gradient-text">IT?</span>
          </p>
          <p class="mt-0.5 text-[9px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            Memory Vault
          </p>
        </div>

        <span
          v-if="isCompact"
          role="tooltip"
          class="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
        >
          WhatWasIT? Vault
        </span>
      </button>

      <!-- Mobile Close Button -->
      <button
        type="button"
        aria-label="Close sidebar"
        class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        @click="emit('close-mobile')"
      >
        <X class="h-4.5 w-4.5" />
      </button>
    </div>

    <!-- Quick Capture CTA -->
    <div class="pt-4 pb-2" :class="isCompact ? 'flex justify-center px-2' : 'px-3'">
      <div class="group relative" :class="isCompact ? '' : 'w-full'">
        <BaseButton
          data-tour="quick-capture"
          variant="primary"
          size="md"
          :full-width="!isCompact"
          sheen
          :class="isCompact ? 'h-10 w-10 !px-0' : ''"
          @click="emit('open-capture')"
        >
          <Scan class="relative h-4 w-4 shrink-0" />
          <span v-if="!isCompact" class="relative text-[13px]">Quick Capture</span>
        </BaseButton>

        <span
          v-if="isCompact"
          role="tooltip"
          class="pointer-events-none absolute top-1/2 left-full z-50 ml-3.5 -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
        >
          Quick Capture
        </span>
      </div>
    </div>

    <!-- Categorized Navigation & Vault Spaces -->
    <div
      class="flex-1 pt-3 pb-3"
      :class="isCompact ? 'overflow-visible px-2' : 'overflow-y-auto px-3'"
    >
      <nav
        aria-label="Vault features"
        :class="isCompact ? 'flex flex-col items-center gap-2' : 'space-y-4'"
      >
        <div
          v-for="(group, gIdx) in navGroups"
          :key="group.id"
          :class="isCompact ? 'flex flex-col items-center gap-1' : ''"
        >
          <!-- Subtle divider between groups when collapsed -->
          <span
            v-if="isCompact && gIdx > 0"
            aria-hidden="true"
            class="my-1 h-px w-6 rounded-full bg-slate-200/80"
          />

          <p
            v-if="!isCompact"
            class="mb-1.5 px-2.5 text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase"
          >
            {{ group.label }}
          </p>

          <div :class="isCompact ? 'flex flex-col items-center gap-1' : 'space-y-0.5 pl-2'">
            <button
              v-for="item in group.items"
              :key="item.to"
              :data-tour="item.tourId"
              type="button"
              class="group relative flex cursor-pointer items-center text-[13px] transition-all duration-150"
              :class="[
                isNavActive(item.to)
                  ? isCompact
                    ? 'rounded-xl bg-gradient-to-r from-indigo-50/90 to-transparent text-brand-deep font-bold'
                    : 'border-l-2 border-brand-indigo rounded-r-xl bg-gradient-to-r from-indigo-50/90 via-indigo-50/40 to-transparent text-brand-deep font-bold'
                  : isCompact
                    ? 'rounded-xl text-slate-600 font-semibold hover:bg-slate-100/80 hover:text-slate-950'
                    : 'border-l-2 border-transparent rounded-r-xl text-slate-600 font-semibold hover:bg-slate-100/70 hover:text-slate-950',
                isCompact ? 'h-10 w-10 justify-center p-0' : 'w-full gap-2.5 px-2.5 py-1.5',
              ]"
              @click="go(item.to)"
            >
              <!-- Minimal Left Accent Bar on Collapsed Rail -->
              <span
                v-if="isCompact && isNavActive(item.to)"
                aria-hidden="true"
                class="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-indigo"
              />
              <component
                :is="item.icon"
                class="h-4.5 w-4.5 shrink-0 transition-colors"
                :class="
                  isNavActive(item.to)
                    ? 'text-brand-indigo'
                    : 'text-slate-400 group-hover:text-slate-700'
                "
              />

              <span v-if="!isCompact" class="flex-1 truncate text-left">{{ item.label }}</span>

              <span
                v-if="!isCompact && item.badge !== undefined && item.badge > 0"
                class="rounded-full px-1.5 py-0.5 text-[10px] font-bold"
                :class="
                  isNavActive(item.to) ? 'bg-brand-indigo text-white' : 'bg-slate-100 text-slate-500'
                "
              >
                {{ formatBadgeCount(item.badge) }}
              </span>

              <!-- Small dot badge on collapsed rail if item has count -->
              <span
                v-if="isCompact && item.badge && item.badge > 0"
                class="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-brand-indigo"
              />

              <!-- Hover Tooltip when collapsed -->
              <span
                v-if="isCompact"
                role="tooltip"
                class="pointer-events-none absolute left-full z-50 ml-3.5 flex items-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
              >
                <span>{{ item.label }}</span>
                <span
                  v-if="item.badge !== undefined && item.badge > 0"
                  class="rounded-full bg-white/15 px-1.5 py-0.2 text-[10px] font-bold"
                >
                  {{ formatBadgeCount(item.badge) }}
                </span>
              </span>
            </button>
          </div>
        </div>
      </nav>

      <!-- Rebranded Compact Vault Spaces (expanded & mobile only) -->
      <div v-if="!isCompact" data-tour="vault-spaces" class="mt-7">
        <div class="mb-2.5 flex items-center justify-between px-2.5">
          <p class="text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">
            Vault Spaces
          </p>
          <button
            type="button"
            aria-label="Add custom space"
            class="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-indigo-50 hover:text-brand-deep"
            @click="emit('add-space')"
          >
            <Plus class="h-3.5 w-3.5" />
          </button>
        </div>

        <!-- Show prominent Add Vault button ONLY when there are no Vault Spaces yet -->
        <div v-if="props.spaces.length === 0" class="px-1">
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand-indigo/45 bg-indigo-50/50 px-3 py-2 text-xs font-bold text-brand-deep transition-all hover:border-brand-indigo hover:bg-indigo-50"
            @click="emit('add-space')"
          >
            <Plus class="h-3.5 w-3.5 text-brand-indigo" />
            <span>Add Vault</span>
          </button>
        </div>

        <div v-else class="space-y-1 pl-2">
          <button
            v-for="space in visibleSpaces"
            :key="space"
            type="button"
            class="group flex w-full cursor-pointer items-center gap-2.5 rounded-r-xl border-l-2 px-2 py-1.5 text-xs transition-all"
            :class="
              activeSpaceParam === space
                ? 'border-brand-indigo bg-gradient-to-r from-indigo-50/90 via-indigo-50/40 to-transparent font-bold text-brand-deep'
                : 'border-transparent font-semibold text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
            "
            @click="go(`/dashboard/space/${encodeURIComponent(space)}`)"
          >
            <span
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold uppercase transition-transform duration-150 group-hover:scale-105"
              :class="
                activeSpaceParam === space
                  ? 'bg-gradient-to-br from-brand-deep to-brand-purple text-white shadow-2xs'
                  : getSpaceBadgeClass(space)
              "
            >
              {{ space.trim().charAt(0) || 'V' }}
            </span>
            <span class="truncate">{{ space }}</span>
          </button>

          <button
            v-if="hiddenSpacesCount > 0"
            type="button"
            class="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 transition-colors hover:bg-slate-100/75 hover:text-slate-700"
            @click="showAllSpaces = !showAllSpaces"
          >
            <ChevronUp v-if="showAllSpaces" class="h-3.5 w-3.5" />
            <ChevronDown v-else class="h-3.5 w-3.5" />
            <span>{{ showAllSpaces ? 'Show less' : `More spaces (+${hiddenSpacesCount})` }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Compact Plan & Cloud Storage Pill (above Profile Footer) -->
    <div data-tour="sidebar-plan" class="shrink-0" :class="isCompact ? 'px-2 pb-1' : 'px-3 pb-1'">
      <!-- Collapsed Rail Plan Icon + Tooltip -->
      <button
        v-if="isCompact"
        type="button"
        class="group relative mx-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition-all"
        :class="
          currentPlan.id === 'free'
            ? 'border-indigo-200/80 bg-indigo-50/80 text-brand-indigo hover:bg-indigo-100/80'
            : 'border-amber-200/80 bg-amber-50/80 text-amber-700 hover:bg-amber-100/70'
        "
        @click="go('/dashboard/settings?tab=billing')"
      >
        <Zap v-if="currentPlan.id === 'free'" class="h-4 w-4" />
        <Crown v-else class="h-4 w-4" />

        <span
          role="tooltip"
          class="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
        >
          {{ currentPlan.name }} · {{ isOfflineMode ? 'Not Synced' : 'Synced' }} ·
          {{ cloudUsedLabel }} / {{ currentPlan.quotaLabel }}
        </span>
      </button>

      <!-- Compact Plan + Cloud Quota Bar + Live Sync Indicator -->
      <div
        v-else
        class="rounded-xl border border-indigo-100/90 bg-gradient-to-br from-indigo-50/60 via-white to-purple-50/40 px-2.5 py-2"
      >
        <div class="flex items-center justify-between gap-1.5">
          <span class="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-slate-900">
            <Zap v-if="currentPlan.id === 'free'" class="h-3 w-3 text-brand-indigo" />
            <Crown v-else class="h-3 w-3 text-amber-500" />
            <span>{{ currentPlan.name }}</span>
          </span>

          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-0.5 rounded-md bg-gradient-to-r from-brand-deep to-brand-purple px-1.5 py-0.5 text-[9.5px] font-bold text-white shadow-2xs transition-opacity hover:opacity-95"
            @click="go('/dashboard/settings?tab=billing')"
          >
            <span>{{ currentPlan.id === 'max' ? 'Manage' : 'Upgrade' }}</span>
            <ArrowUpRight class="h-2.5 w-2.5" />
          </button>
        </div>

        <div class="mt-1.5">
          <div class="flex items-center justify-between gap-1 text-[9.5px] font-semibold">
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-0.2 transition-colors"
              :class="
                isOfflineMode
                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100/80'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80'
              "
              :title="isOfflineMode ? 'Click to enable Cloud Sync' : 'Cloud Sync is active'"
              @click="emit('toggle-offline')"
            >
              <span
                class="h-1.5 w-1.5 rounded-full"
                :class="isOfflineMode ? 'bg-amber-500' : 'animate-pulse bg-emerald-500'"
              />
              <span>{{ isOfflineMode ? 'Local Only' : `Synced (${syncedMemoriesCount})` }}</span>
            </button>
            <span class="font-bold text-slate-600"
              >{{ cloudUsedLabel }} / {{ currentPlan.quotaLabel }}</span
            >
          </div>
          <div class="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="
                isOfflineMode
                  ? 'bg-amber-400'
                  : 'bg-gradient-to-r from-brand-deep via-brand-azure to-brand-purple'
              "
              :style="{ width: `${cloudUsagePercent}%` }"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Profile & Sync Footer Card (Settings / Log Out via Account Menu) -->
    <div ref="accountMenuRef" class="relative shrink-0" :class="isCompact ? 'p-2' : 'p-3'">
      <!-- Account Options Popover (pops upward cleanly in both expanded & collapsed modes) -->
      <div
        v-if="isAccountMenuOpen"
        role="menu"
        class="absolute z-50 w-52 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_42px_-12px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/5"
        :class="isCompact ? 'bottom-3 left-full ml-2.5' : 'right-3 bottom-full left-3 mb-2 w-auto'"
      >
        <button
          type="button"
          role="menuitem"
          class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100/80 hover:text-slate-950"
          @click="handleAccountSettings"
        >
          <SlidersHorizontal class="h-3.5 w-3.5 text-slate-400" />
          <span>Vault Settings</span>
        </button>

        <div class="my-1 h-px bg-slate-100" />

        <button
          type="button"
          role="menuitem"
          class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
          @click="handleAccountLogout"
        >
          <DoorOpen class="h-3.5 w-3.5" />
          <span>Log Out</span>
        </button>
      </div>

      <div
        class="rounded-2xl border border-slate-200/80 bg-slate-50/85"
        :class="isCompact ? 'flex flex-col items-center gap-2 py-2.5 px-1.5' : 'p-2.5'"
      >
        <!-- Sync Status Bar (above user profile)
        <div
          data-tour="sync-status"
          class="flex items-center border-b border-slate-200/70"
          :class="isCompact ? 'w-full justify-center pb-2' : 'mb-2 justify-between pb-2'"
        >
          <button
            type="button"
            class="group relative inline-flex cursor-pointer items-center justify-center rounded-lg text-[11px] font-semibold transition-colors hover:bg-white"
            :class="[
              isOfflineMode ? 'text-amber-700' : 'text-slate-600',
              isCompact ? 'h-8 w-8' : 'gap-1.5 px-1.5 py-1',
            ]"
            @click="emit('toggle-offline')"
          >
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="[
                isOfflineMode ? 'bg-amber-500' : 'bg-emerald-500',
                isCompact ? 'absolute top-1.5 right-1.5' : '',
              ]"
            />
            <WifiOff v-if="isOfflineMode" class="h-3.5 w-3.5" />
            <Cloud v-else class="h-3.5 w-3.5 text-emerald-600" />
            <span v-if="!isCompact">{{ isOfflineMode ? 'Not Synced' : 'Synced' }}</span>

            <span
              v-if="isCompact"
              role="tooltip"
              class="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
            >
              {{ isOfflineMode ? 'Not Synced · Local Only' : 'Synced · Local + Cloud' }}
            </span>
          </button>

          <span v-if="!isCompact" class="text-[10px] font-medium text-slate-400">
            Local Vault
          </span>
        </div>
         -->

        <!-- Clickable User Identity Row (opens Settings / Log Out menu) -->
        <button
          type="button"
          aria-haspopup="menu"
          :aria-expanded="isAccountMenuOpen"
          class="group relative flex w-full cursor-pointer items-center rounded-xl transition-colors hover:bg-white/80"
          :class="isCompact ? 'justify-center p-0.5' : 'gap-2.5 p-1'"
          @click="isAccountMenuOpen = !isAccountMenuOpen"
        >
          <span
            class="flex h-8.5 w-8.5 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-deep to-brand-purple font-display text-xs font-extrabold text-white shadow-2xs"
          >
            <img
              v-if="userAvatar"
              :src="userAvatar"
              :alt="userName"
              referrerpolicy="no-referrer"
              class="h-full w-full object-cover"
            />
            <span v-else>{{ userInitial }}</span>
          </span>
          <div v-if="!isCompact" class="min-w-0 flex-1 text-left leading-tight">
            <p class="truncate text-xs font-bold text-slate-900">{{ userName }}</p>
            <p class="truncate text-[10px] font-medium text-slate-400">{{ userEmail }}</p>
          </div>
          <EllipsisVertical
            v-if="!isCompact"
            class="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-slate-700"
          />

          <span
            v-if="isCompact && !isAccountMenuOpen"
            role="tooltip"
            class="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
          >
            {{ userName }} · Account
          </span>
        </button>
      </div>
    </div>
  </aside>
</template>
