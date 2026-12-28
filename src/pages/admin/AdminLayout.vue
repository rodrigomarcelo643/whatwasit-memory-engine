<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import type { AdminUser } from '@/@types/admin'
import {
  BellRing,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clapperboard,
  DoorOpen,
  EllipsisVertical,
  FileText,
  HardDrive,
  Menu,
  RefreshCw,
  Search,
  ShieldAlert,
  Tags,
  TrendingUp,
  UserCog,
  Users,
  X,
} from 'lucide-vue-next'
import PageSkeleton from '@/components/ui/PageSkeleton.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import { adminApi, setAdminToken } from '@/services/adminApi'
import { formatBadgeCount } from '@/utils/formatBadgeCount'
import mainLogo from '@/assets/logo/main_logo.png'

const route = useRoute()
const router = useRouter()

const SIDEBAR_COLLAPSED_KEY = 'whatwasit_admin_sidebar_collapsed'

const collapsed = ref(
  typeof window !== 'undefined' && localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1',
)
const mobileOpen = ref(false)
const isAdminBooting = ref(true)
const isPageLoading = ref(false)
const adminUser = ref<AdminUser | null>(null)
const refreshKey = ref(0)
const securityWarningsCount = ref(0)
const isLogoutModalOpen = ref(false)
const globalSearch = ref('')
const searchInputRef = ref<HTMLInputElement | null>(null)
const sidebarRevealRef = ref<HTMLElement | null>(null)
const navbarRevealRef = ref<HTMLElement | null>(null)
const pageContentRef = ref<HTMLElement | null>(null)
let routeTimer: ReturnType<typeof setTimeout> | null = null

function toggleSidebarCollapse() {
  collapsed.value = !collapsed.value
  try {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed.value ? '1' : '0')
  } catch {
    // Ignore storage errors
  }
}

const isAccountMenuOpen = ref(false)
const accountMenuRef = ref<HTMLElement | null>(null)
const isHeaderMenuOpen = ref(false)
const headerMenuRef = ref<HTMLElement | null>(null)

provide('adminUser', adminUser)
provide('adminRefreshKey', refreshKey)

const isCompact = computed(() => collapsed.value && !mobileOpen.value)

const navGroups = [
  {
    id: 'monitoring',
    label: 'Monitoring',
    items: [
      {
        to: '/admin/v1',
        exact: true,
        altPaths: ['/admin/v1/analytics'],
        label: 'Analytics',
        icon: TrendingUp,
      },
      {
        to: '/admin/v1/vaults',
        exact: false,
        altPaths: [] as string[],
        label: 'Active Vaults',
        icon: HardDrive,
      },
      {
        to: '/admin/v1/feed-sharing',
        exact: false,
        altPaths: [] as string[],
        label: 'Feed & Sharing',
        icon: Clapperboard,
      },
      {
        to: '/admin/v1/security',
        exact: false,
        altPaths: [] as string[],
        label: 'Security & Logs',
        icon: ShieldAlert,
      },
    ],
  },
  {
    id: 'management',
    label: 'Management',
    items: [
      {
        to: '/admin/v1/users',
        exact: false,
        altPaths: [] as string[],
        label: 'Users',
        icon: Users,
      },
      {
        to: '/admin/v1/pricing',
        exact: false,
        altPaths: [] as string[],
        label: 'Pricing & Plans',
        icon: Tags,
      },
      {
        to: '/admin/v1/policies',
        exact: false,
        altPaths: [] as string[],
        label: 'Terms & Privacy',
        icon: FileText,
      },
      {
        to: '/admin/v1/admins',
        exact: false,
        altPaths: [] as string[],
        label: 'Administrators',
        icon: UserCog,
      },
    ],
  },
]

const currentSectionTitle = computed(() => {
  const path = route.path
  if (path === '/admin/v1' || path.startsWith('/admin/v1/analytics')) return 'Analytics'
  if (path.startsWith('/admin/v1/vaults')) return 'Active Vaults'
  if (path.startsWith('/admin/v1/feed-sharing')) return 'Feed & Sharing'
  if (path.startsWith('/admin/v1/security')) return 'Security & Logs'
  if (path.startsWith('/admin/v1/users')) return 'Users'
  if (path.startsWith('/admin/v1/pricing')) return 'Pricing & Plans'
  if (path.startsWith('/admin/v1/policies')) return 'Terms & Privacy'
  if (path.startsWith('/admin/v1/admins')) return 'Administrators'
  return 'Analytics'
})

const currentSkeletonConfig = computed<{
  variant: 'analytics' | 'table' | 'pricing' | 'admins' | 'policy'
  summaryCards: number
  rows: number
}>(() => {
  const path = route.path
  if (path === '/admin/v1' || path.startsWith('/admin/v1/analytics')) {
    return { variant: 'analytics', summaryCards: 0, rows: 5 }
  }
  if (path.startsWith('/admin/v1/vaults')) {
    return { variant: 'table', summaryCards: 3, rows: 6 }
  }
  if (path.startsWith('/admin/v1/feed-sharing') || path.startsWith('/admin/v1/security')) {
    return { variant: 'table', summaryCards: 4, rows: 6 }
  }
  if (path.startsWith('/admin/v1/pricing')) {
    return { variant: 'pricing', summaryCards: 0, rows: 3 }
  }
  if (path.startsWith('/admin/v1/policies')) {
    return { variant: 'policy', summaryCards: 0, rows: 4 }
  }
  if (path.startsWith('/admin/v1/admins')) {
    return { variant: 'admins', summaryCards: 0, rows: 4 }
  }
  return { variant: 'table', summaryCards: 0, rows: 7 }
})

async function animateShellReveal() {
  await nextTick()
  if (sidebarRevealRef.value) {
    const anim = animate(
      sidebarRevealRef.value,
      { opacity: [0, 1], x: [-10, 0] },
      { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
    )
    void anim.finished.then(() => {
      if (sidebarRevealRef.value) sidebarRevealRef.value.style.transform = ''
    })
  }
  if (navbarRevealRef.value) {
    const anim = animate(
      navbarRevealRef.value,
      { opacity: [0, 1], y: [-8, 0] },
      { duration: 0.34, delay: 0.04, ease: [0.22, 1, 0.36, 1] },
    )
    void anim.finished.then(() => {
      if (navbarRevealRef.value) navbarRevealRef.value.style.transform = ''
    })
  }
  if (pageContentRef.value) {
    animate(
      pageContentRef.value,
      { opacity: [0, 1], y: [12, 0] },
      { duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] },
    )
  }
}

async function animatePageReveal() {
  await nextTick()
  if (pageContentRef.value) {
    animate(
      pageContentRef.value,
      { opacity: [0, 1], y: [10, 0] },
      { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
    )
  }
}

watch(
  () => route.path,
  () => {
    if (isAdminBooting.value) return
    if (routeTimer) clearTimeout(routeTimer)
    isPageLoading.value = true
    routeTimer = setTimeout(() => {
      isPageLoading.value = false
      animatePageReveal()
    }, 280)
  },
)

function isNavActive(item: { to: string; exact: boolean; altPaths: string[] }) {
  if (item.altPaths.includes(route.path)) return true
  if (item.exact) return route.path === item.to
  return route.path === item.to || route.path.startsWith(`${item.to}/`)
}

function go(path: string) {
  mobileOpen.value = false
  isAccountMenuOpen.value = false
  isHeaderMenuOpen.value = false
  if (route.path !== path) {
    router.push(path)
  }
}

function triggerRefresh() {
  if (routeTimer) clearTimeout(routeTimer)
  isPageLoading.value = true
  refreshKey.value += 1
  routeTimer = setTimeout(() => {
    isPageLoading.value = false
    animatePageReveal()
  }, 280)
}

function submitGlobalSearch() {
  const q = globalSearch.value.trim()
  router.push({
    path: '/admin/v1/users',
    query: q ? { q } : undefined,
  })
}

function requestLogout() {
  isAccountMenuOpen.value = false
  isHeaderMenuOpen.value = false
  mobileOpen.value = false
  isLogoutModalOpen.value = true
}

async function confirmLogout() {
  isLogoutModalOpen.value = false
  try {
    await adminApi.logout()
  } catch {
    // Clear local session even if backend is unreachable
  }
  setAdminToken(null)
  await router.replace('/admin/v1/login')
}

const adminInitial = computed(() => {
  const name = adminUser.value?.displayName || 'A'
  return name.trim().charAt(0).toUpperCase() || 'A'
})

function handleOutsideClick(e: MouseEvent) {
  const target = e.target as Node
  if (accountMenuRef.value && !accountMenuRef.value.contains(target)) {
    isAccountMenuOpen.value = false
  }
  if (headerMenuRef.value && !headerMenuRef.value.contains(target)) {
    isHeaderMenuOpen.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchInputRef.value?.focus()
  }
  if (e.key === 'Escape') {
    isHeaderMenuOpen.value = false
    isAccountMenuOpen.value = false
    isLogoutModalOpen.value = false
  }
}

async function loadSecurityBadgeCount() {
  try {
    const res = await adminApi.getSecurityLogs()
    securityWarningsCount.value = res.summary.warnings24h ?? 0
  } catch {
    // Ignore badge fetch errors
  }
}

onMounted(async () => {
  document.addEventListener('mousedown', handleOutsideClick)
  document.addEventListener('keydown', handleKeydown)
  const bootStart = Date.now()
  try {
    const res = await adminApi.me()
    adminUser.value = res.admin
    void loadSecurityBadgeCount()
  } catch {
    setAdminToken(null)
    router.replace('/admin/v1/login')
    return
  } finally {
    const elapsed = Date.now() - bootStart
    const minBootMs = 520
    const finishBoot = () => {
      isAdminBooting.value = false
      animateShellReveal()
    }
    if (elapsed < minBootMs) {
      routeTimer = setTimeout(finishBoot, minBootMs - elapsed)
    } else {
      finishBoot()
    }
  }
})

onBeforeUnmount(() => {
  if (routeTimer) clearTimeout(routeTimer)
  document.removeEventListener('mousedown', handleOutsideClick)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="flex min-h-screen bg-slate-50 text-slate-900 lg:h-screen lg:overflow-hidden">
    <!-- Mobile Backdrop -->
    <Transition
      enter-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="mobileOpen"
        class="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
        @click="mobileOpen = false"
      />
    </Transition>

    <!-- Admin Sidebar (same initial PageSkeleton boot process & desktop lock as user side) -->
    <div v-if="isAdminBooting" class="hidden lg:block lg:h-screen lg:shrink-0">
      <PageSkeleton variant="sidebar" :collapsed="collapsed" />
    </div>
    <div v-else ref="sidebarRevealRef" class="lg:h-screen lg:shrink-0">
    <aside
      aria-label="Admin sidebar"
      class="fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200/85 bg-white transition-all duration-300 lg:sticky lg:top-0 lg:z-30 lg:h-screen"
      :class="[
        isCompact ? 'lg:w-[76px]' : 'lg:w-[264px]',
        mobileOpen
          ? 'w-[276px] translate-x-0 shadow-2xl'
          : 'w-[276px] -translate-x-full lg:translate-x-0',
      ]"
    >
      <!-- Single Desktop Expand / Collapse Handle -->
      <button
        type="button"
        :aria-label="isCompact ? 'Expand sidebar' : 'Collapse sidebar'"
        class="group absolute top-5 -right-3 z-40 hidden h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-xs transition-all hover:border-brand-indigo/45 hover:text-brand-deep lg:flex"
        @click="toggleSidebarCollapse"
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

      <!-- Top Brand Header (h-16 shrink-0, matching user sidebar) -->
      <div
        class="flex h-16 shrink-0 items-center border-b border-slate-100"
        :class="isCompact ? 'justify-center px-2' : 'justify-between px-4'"
      >
        <button
          type="button"
          class="group relative flex min-w-0 cursor-pointer items-center gap-2.5 text-left"
          @click="go('/admin/v1')"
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
              Platform Monitor
            </p>
          </div>
          <span
            v-if="isCompact"
            role="tooltip"
            class="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
          >
            WhatWasIT? Monitor
          </span>
        </button>

        <button
          type="button"
          aria-label="Close sidebar"
          class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          @click="mobileOpen = false"
        >
          <X class="h-4.5 w-4.5" />
        </button>
      </div>

      <!-- Categorized Navigation -->
      <div
        class="flex-1 pt-4 pb-3"
        :class="isCompact ? 'overflow-visible px-2' : 'overflow-y-auto px-3'"
      >
        <nav
          aria-label="Admin monitoring sections"
          :class="isCompact ? 'flex flex-col items-center gap-2' : 'space-y-5'"
        >
          <div
            v-for="(group, gIdx) in navGroups"
            :key="group.id"
            :class="isCompact ? 'flex flex-col items-center gap-1' : ''"
          >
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
                type="button"
                class="group relative flex cursor-pointer items-center text-[13px] transition-all duration-150"
                :class="[
                  isNavActive(item)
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
                <span
                  v-if="isCompact && isNavActive(item)"
                  aria-hidden="true"
                  class="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-indigo"
                />

                <component
                  :is="item.icon"
                  class="h-4 w-4 shrink-0"
                  :class="
                    isNavActive(item)
                      ? 'text-brand-indigo'
                      : 'text-slate-400 group-hover:text-slate-700'
                  "
                />

                <span v-if="!isCompact" class="truncate">{{ item.label }}</span>

                <span
                  v-if="isCompact"
                  role="tooltip"
                  class="pointer-events-none absolute left-full z-50 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100"
                >
                  {{ item.label }}
                </span>
              </button>
            </div>
          </div>
        </nav>
      </div>

      <!-- Bottom Profile Footer Card (matching DashboardSidebar.vue) -->
      <div ref="accountMenuRef" class="relative shrink-0" :class="isCompact ? 'p-2' : 'p-3'">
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
            @click="go('/admin/v1/admins')"
          >
            <UserCog class="h-3.5 w-3.5 text-slate-400" />
            <span>Administrators</span>
          </button>

          <div class="my-1 h-px bg-slate-100" />

          <button
            type="button"
            role="menuitem"
            class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
            @click="requestLogout"
          >
            <DoorOpen class="h-3.5 w-3.5" />
            <span>Log Out</span>
          </button>
        </div>

        <div
          class="rounded-2xl border border-slate-200/80 bg-slate-50/85"
          :class="isCompact ? 'flex flex-col items-center gap-2 py-2.5 px-1.5' : 'p-2.5'"
        >
          <button
            type="button"
            aria-haspopup="menu"
            :aria-expanded="isAccountMenuOpen"
            class="group relative flex w-full cursor-pointer items-center rounded-xl transition-colors hover:bg-white/80"
            :class="isCompact ? 'justify-center p-0.5' : 'gap-2.5 p-1'"
            @click="isAccountMenuOpen = !isAccountMenuOpen"
          >
            <span
              class="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-deep to-brand-purple font-display text-xs font-extrabold text-white shadow-2xs"
            >
              {{ adminInitial }}
            </span>
            <div v-if="!isCompact" class="min-w-0 flex-1 text-left leading-tight">
              <p class="truncate text-xs font-bold text-slate-900">
                {{ adminUser?.displayName || 'Administrator' }}
              </p>
              <p class="truncate text-[10px] font-medium text-slate-400">
                {{ adminUser?.email || '' }}
              </p>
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
              {{ adminUser?.displayName || 'Administrator' }}
            </span>
          </button>
        </div>
      </div>
    </aside>
    </div>

    <!-- Right Workspace (Independent scroll container on desktop, matching DashboardPage.vue) -->
    <div class="flex min-w-0 flex-1 flex-col lg:h-screen lg:overflow-y-auto">
      <!-- Sticky Top Header (same initial PageSkeleton boot process as user side) -->
      <PageSkeleton v-if="isAdminBooting" variant="navbar" />
      <header
        v-else
        ref="navbarRevealRef"
        class="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75 sm:px-6 lg:px-8"
      >
        <!-- Left: Mobile Menu + Desktop Breadcrumb -->
        <div class="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Open menu"
            class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 shadow-2xs transition-colors hover:bg-slate-50 lg:hidden"
            @click="mobileOpen = true"
          >
            <Menu class="h-4.5 w-4.5" />
          </button>

          <nav aria-label="Breadcrumb" class="hidden items-center gap-1.5 text-xs sm:flex">
            <button
              type="button"
              class="cursor-pointer font-medium text-slate-400 transition-colors hover:text-slate-700"
              @click="go('/admin/v1')"
            >
              Monitor
            </button>
            <ChevronRight class="h-3.5 w-3.5 text-slate-300" />
            <span class="truncate font-bold text-slate-900">
              {{ currentSectionTitle }}
            </span>
          </nav>
        </div>

        <!-- Center: Clean Border-Bottom Search -->
        <form class="relative w-full max-w-md flex-1" @submit.prevent="submitGlobalSearch">
          <Search
            class="pointer-events-none absolute top-1/2 left-1 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            ref="searchInputRef"
            v-model="globalSearch"
            type="search"
            placeholder="Search members by name or email..."
            class="w-full border-0 border-b border-slate-200 bg-transparent py-2 pr-14 pl-7 text-xs font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-indigo focus:outline-none sm:text-sm"
          />
          <button
            v-if="globalSearch"
            type="button"
            aria-label="Clear search"
            class="absolute top-1/2 right-1 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            @click="globalSearch = ''"
          >
            <X class="h-3.5 w-3.5" />
          </button>
          <kbd
            v-else
            class="pointer-events-none absolute top-1/2 right-1 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 sm:inline-block"
          >
            Ctrl K
          </kbd>
        </form>

        <!-- Right: Refresh + Security Alerts Bell + Profile Pill Dropdown (matching user header) -->
        <div class="flex shrink-0 items-center gap-2">
          <button
            type="button"
            title="Refresh data"
            aria-label="Refresh data"
            class="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 shadow-2xs transition-colors hover:border-brand-indigo/35 hover:bg-indigo-50/40 hover:text-brand-deep"
            @click="triggerRefresh"
          >
            <RefreshCw class="h-4 w-4" />
          </button>

          <button
            type="button"
            title="Security & System Alerts"
            aria-label="Security & System Alerts"
            class="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 shadow-2xs transition-colors hover:border-brand-indigo/35 hover:bg-indigo-50/40 hover:text-brand-deep"
            @click="go('/admin/v1/security')"
          >
            <BellRing class="h-4 w-4" />
            <span
              v-if="securityWarningsCount > 0"
              class="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-indigo px-1 text-[9px] font-bold text-white ring-2 ring-white"
            >
              {{ formatBadgeCount(securityWarningsCount) }}
            </span>
          </button>

          <div ref="headerMenuRef" class="relative">
            <button
              type="button"
              class="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200/80 bg-white py-1 pr-2.5 pl-1.5 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
              @click="isHeaderMenuOpen = !isHeaderMenuOpen"
            >
              <span
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-deep to-brand-purple font-display text-[11px] font-extrabold text-white"
              >
                {{ adminInitial }}
              </span>
              <span class="hidden max-w-[120px] truncate text-xs font-bold text-slate-800 md:inline">
                {{ adminUser?.displayName || 'Administrator' }}
              </span>
              <ChevronDown class="h-3.5 w-3.5 text-slate-400" />
            </button>

            <div
              v-if="isHeaderMenuOpen"
              role="menu"
              class="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_42px_-12px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/5"
            >
              <div class="px-3 py-2">
                <p class="truncate text-xs font-bold text-slate-900">
                  {{ adminUser?.displayName || 'Administrator' }}
                </p>
                <p class="truncate text-[11px] text-slate-400">
                  {{ adminUser?.email || '' }}
                </p>
              </div>
              <div class="my-1 h-px bg-slate-100" />
              <button
                type="button"
                role="menuitem"
                class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100/80"
                @click="go('/admin/v1/admins')"
              >
                <UserCog class="h-3.5 w-3.5 text-slate-400" />
                <span>Administrators</span>
              </button>
              <button
                type="button"
                role="menuitem"
                class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                @click="requestLogout"
              >
                <DoorOpen class="h-3.5 w-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <!-- Scrollable View Body -->
      <main class="flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-7xl">
          <AdminShimmerSkeleton
            v-if="isAdminBooting || isPageLoading"
            :variant="currentSkeletonConfig.variant"
            :summary-cards="currentSkeletonConfig.summaryCards"
            :rows="currentSkeletonConfig.rows"
          />
          <div v-else ref="pageContentRef">
            <RouterView />
          </div>
        </div>
      </main>
    </div>

    <!-- Sign Out Confirmation Modal (matching user side) -->
    <div
      v-if="isLogoutModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      @click.self="isLogoutModalOpen = false"
    >
      <div class="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <h3 class="font-display text-base font-extrabold text-slate-950">Sign out?</h3>
        <p class="mt-1.5 text-xs leading-relaxed text-slate-500">
          You will be signed out of your current administrator session and returned to the sign-in
          screen.
        </p>
        <div class="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            class="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
            @click="isLogoutModalOpen = false"
          >
            Cancel
          </button>
          <BaseButton variant="primary" size="sm" @click="confirmLogout">
            Sign Out
          </BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>
