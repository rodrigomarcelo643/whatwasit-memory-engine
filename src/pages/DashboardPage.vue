<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import {
  BellRing,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Cloud,
  Compass,
  DoorOpen,
  Map,
  Plus,
  Search,
  SlidersHorizontal,
  WifiOff,
  X,
} from 'lucide-vue-next'
import DashboardSidebar from '@/components/dashboard/DashboardSidebar.vue'
import DesktopScreenshotBanner from '@/components/dashboard/DesktopScreenshotBanner.vue'
import DesktopUpdateBanner from '@/components/dashboard/DesktopUpdateBanner.vue'
import LogoutConfirmModal from '@/components/dashboard/LogoutConfirmModal.vue'
import MobileBottomNav from '@/components/dashboard/MobileBottomNav.vue'
import QuickCaptureModal from '@/components/dashboard/QuickCaptureModal.vue'
import mainLogo from '@/assets/logo/main_logo.png'
import SignInModal from '@/components/auth/SignInModal.vue'
import SyncConfirmModal from '@/components/dashboard/SyncConfirmModal.vue'
import VaultAiOrchestrator from '@/components/dashboard/VaultAiOrchestrator.vue'
import VaultLockScreen from '@/components/dashboard/VaultLockScreen.vue'
import VaultTourOverlay from '@/components/dashboard/VaultTourOverlay.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import PageSkeleton, { type SkeletonVariant } from '@/components/ui/PageSkeleton.vue'
import { useDesktopCapture } from '@/composables/useDesktopCapture'
import { useDeviceNotifications } from '@/composables/useDeviceNotifications'
import { useVaultStore } from '@/composables/useVaultStore'
import { useVaultTour } from '@/composables/useVaultTour'
import { formatBadgeCount } from '@/utils/formatBadgeCount'
import type { MemoryDetailKind } from '@/utils/memoryDetails'

const props = withDefaults(
  defineProps<{
    ready?: boolean
  }>(),
  {
    ready: true,
  },
)

const route = useRoute()
const router = useRouter()

const {
  userName,
  userEmail,
  userAvatar,
  isCloudAuthModalOpen,
  vaultLockEnabled,
  isOfflineMode,
  searchQuery,
  isCaptureModalOpen,
  isAddSpaceModalOpen,
  isVaultOpening,
  spaces,
  memories,
  activeReminders,
  hydrateFromBackend,
  logout,
  addMemory,
  addSpace,
  toggleOfflineMode,
  openCaptureModal,
  closeCaptureModal,
  openAddSpaceModal,
  closeAddSpaceModal,
  closeCloudAuthModal,
  triggerVaultOpening,
} = useVaultStore()

const sidebarCollapsed = ref(false)
const mobileSidebarOpen = ref(false)
const searchInputRef = ref<HTMLInputElement | null>(null)
const profileMenuRef = ref<HTMLElement | null>(null)
const isProfileMenuOpen = ref(false)
const tourMenuRef = ref<HTMLElement | null>(null)
const isTourMenuOpen = ref(false)
const { isTourActive, currentStep, startFullTour, startPageTour, hasSeenTour } = useVaultTour()
const { startDesktopListeners, stopDesktopListeners } = useDesktopCapture()
const { startResurfacingNotifier, stopResurfacingNotifier } = useDeviceNotifications()

// Global Dashboard & Page Skeleton States
const isDashboardBooting = ref(true)
const isPageLoading = ref(false)
const sidebarRevealRef = ref<HTMLElement | null>(null)
const navbarRevealRef = ref<HTMLElement | null>(null)
const pageContentRef = ref<HTMLElement | null>(null)
let bootTimer: ReturnType<typeof setTimeout> | null = null
let routeTimer: ReturnType<typeof setTimeout> | null = null

// Add Space Modal (shared via useVaultStore so Sidebar, Library & Vault Board can all open it)
const newSpaceName = ref('')

// Logout Confirmation Modal
const isLogoutModalOpen = ref(false)

// GCash-Style Vault MPIN Lock State (unlocked once per browser tab session)
const VAULT_UNLOCK_SESSION_KEY = 'whatwasit_vault_unlocked_session'
const isVaultUnlockedThisSession = ref(
  typeof sessionStorage !== 'undefined' && sessionStorage.getItem(VAULT_UNLOCK_SESSION_KEY) === '1',
)
const showVaultLockOverlay = computed(
  () => vaultLockEnabled.value && !isVaultUnlockedThisSession.value && !isVaultOpening.value,
)

function handleVaultMpinUnlocked() {
  isVaultUnlockedThisSession.value = true
  try {
    sessionStorage.setItem(VAULT_UNLOCK_SESSION_KEY, '1')
  } catch {
    // Ignore
  }
  triggerVaultOpening(`Welcome, ${userName.value}`, { force: true })
}

async function confirmLogout() {
  isLogoutModalOpen.value = false
  isVaultUnlockedThisSession.value = false
  try {
    sessionStorage.removeItem(VAULT_UNLOCK_SESSION_KEY)
  } catch {
    // Ignore
  }
  await logout()
  router.push('/')
}

const currentSectionLabel = computed(() => {
  if (route.path.startsWith('/dashboard/book')) {
    return typeof route.params.space === 'string'
      ? `${decodeURIComponent(route.params.space)} Book`
      : 'Memory Book'
  }
  if (typeof route.params.space === 'string') {
    return decodeURIComponent(route.params.space)
  }
  const map: Record<string, string> = {
    '/dashboard': 'Memory Feed',
    '/dashboard/feed': 'Memory Feed',
    '/dashboard/library': 'Memory Library',
    '/dashboard/vault-board': 'Vault Board',
    '/dashboard/recall': 'Recall Search',
    '/dashboard/collections': 'Collections',
    '/dashboard/connections': 'Connections',
    '/dashboard/resurfacing': 'Resurfacing',
    '/dashboard/local-files': 'Local Vault',
    '/dashboard/my-computer': 'My Computer',
    '/dashboard/ai': 'Vault AI',
    '/dashboard/settings': 'Settings',
  }
  return map[route.path] ?? 'Memory Library'
})

const currentSkeletonVariant = computed<SkeletonVariant>(() => {
  if (route.path === '/dashboard/vault-board') return 'board'
  if (route.path === '/dashboard/recall') return 'recall'
  if (route.path === '/dashboard/collections') return 'collections'
  if (route.path === '/dashboard/connections') return 'connections'
  if (route.path === '/dashboard/resurfacing') return 'resurfacing'
  if (route.path === '/dashboard/settings') return 'settings'
  return 'library'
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

const SIDEBAR_TOUR_TARGETS = new Set([
  '[data-tour="quick-capture"]',
  '[data-tour="nav-feed"]',
  '[data-tour="nav-library"]',
  '[data-tour="nav-board"]',
  '[data-tour="nav-book"]',
  '[data-tour="nav-recall"]',
  '[data-tour="nav-collections"]',
  '[data-tour="nav-connections"]',
  '[data-tour="nav-local-files"]',
  '[data-tour="nav-my-computer"]',
  '[data-tour="nav-resurfacing"]',
  '[data-tour="vault-spaces"]',
  '[data-tour="sidebar-plan"]',
  '[data-tour="sync-status"]',
])

function startBootSequence() {
  if (bootTimer) clearTimeout(bootTimer)
  isDashboardBooting.value = true
  bootTimer = setTimeout(() => {
    isDashboardBooting.value = false
    animateShellReveal()
    if (!hasSeenTour()) {
      setTimeout(() => {
        if (props.ready && !isVaultOpening.value) {
          startFullTour(router)
        }
      }, 480)
    }
  }, 520)
}

watch(
  [() => props.ready, isVaultOpening],
  ([isReady, opening]) => {
    if (isReady && !opening && isDashboardBooting.value) {
      startBootSequence()
    }
  },
)

// On mobile/tablet (< lg), automatically open/close the sidebar drawer when the tour targets sidebar items
watch(
  [isTourActive, currentStep],
  ([active, step]) => {
    if (typeof window === 'undefined' || window.innerWidth >= 1024) return
    if (!active || !step) {
      mobileSidebarOpen.value = false
      return
    }
    mobileSidebarOpen.value = SIDEBAR_TOUR_TARGETS.has(step.target)
  },
)

watch(
  () => route.path,
  () => {
    if (isDashboardBooting.value) return
    if (routeTimer) clearTimeout(routeTimer)
    isPageLoading.value = true
    routeTimer = setTimeout(() => {
      isPageLoading.value = false
      animatePageReveal()
    }, 260)
  },
)

const userInitial = computed(() =>
  userName.value.trim() ? userName.value.trim().charAt(0).toUpperCase() : 'W',
)

function handleGlobalKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    searchInputRef.value?.focus()
  }
  if (e.key === 'Escape' && isProfileMenuOpen.value) {
    isProfileMenuOpen.value = false
  }
}

function handleOutsideClick(e: MouseEvent) {
  if (profileMenuRef.value && !profileMenuRef.value.contains(e.target as Node)) {
    isProfileMenuOpen.value = false
  }
  if (tourMenuRef.value && !tourMenuRef.value.contains(e.target as Node)) {
    isTourMenuOpen.value = false
  }
}

function launchFullTour() {
  isTourMenuOpen.value = false
  startFullTour(router)
}

function launchPageTour() {
  isTourMenuOpen.value = false
  startPageTour(router)
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
  document.addEventListener('mousedown', handleOutsideClick)
  startDesktopListeners()
  startResurfacingNotifier(router)
  void hydrateFromBackend()
  if (props.ready && !isVaultOpening.value) {
    startBootSequence()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
  document.removeEventListener('mousedown', handleOutsideClick)
  stopDesktopListeners()
  stopResurfacingNotifier()
  if (bootTimer) clearTimeout(bootTimer)
  if (routeTimer) clearTimeout(routeTimer)
})

function openSettingsFromMenu() {
  isProfileMenuOpen.value = false
  router.push('/dashboard/settings')
}

function openLogoutFromMenu() {
  isProfileMenuOpen.value = false
  isLogoutModalOpen.value = true
}

function handleSaveCapture(payload: {
  title: string
  category: string
  source: string
  price?: string
  detailKind?: MemoryDetailKind
  location?: string
  notes?: string
  ocrText?: string
  image?: string
}) {
  addMemory(payload)
  if (route.path !== '/dashboard') {
    router.push('/dashboard')
  }
}

function submitNewSpace() {
  const name = newSpaceName.value.trim()
  if (!name) return
  addSpace(name)
  newSpaceName.value = ''
  closeAddSpaceModal()
}
</script>

<template>
  <div class="flex min-h-screen bg-slate-50 text-slate-900 lg:h-screen lg:overflow-hidden">
    <!-- Left Sidebar (Desktop lg+ only; mobile uses the Curved Mobile Bottom Nav) -->
    <div v-if="isDashboardBooting" class="hidden lg:block lg:h-screen lg:shrink-0">
      <PageSkeleton
        variant="sidebar"
        :collapsed="sidebarCollapsed"
      />
    </div>
    <div v-else ref="sidebarRevealRef" class="hidden lg:block lg:h-screen lg:shrink-0">
      <DashboardSidebar
        :spaces="spaces"
        :collapsed="sidebarCollapsed"
        :mobile-open="false"
        :is-offline-mode="isOfflineMode"
        :user-name="userName"
        :user-email="userEmail"
        :total-memories="memories.length"
        :resurfacing-count="activeReminders.length"
        @toggle-collapse="sidebarCollapsed = !sidebarCollapsed"
        @close-mobile="mobileSidebarOpen = false"
        @open-capture="openCaptureModal"
        @add-space="openAddSpaceModal"
        @toggle-offline="toggleOfflineMode"
        @exit-dashboard="isLogoutModalOpen = true"
      />
    </div>

    <!-- Right Workspace (Independent scroll container on desktop so Sidebar is never affected) -->
    <div class="flex min-w-0 flex-1 flex-col lg:h-screen lg:overflow-y-auto">
      <!-- Dashboard Top Navbar (Skeleton during initial boot, then smooth reveal) -->
      <PageSkeleton v-if="isDashboardBooting" variant="navbar" />
      <header
        v-else
        ref="navbarRevealRef"
        class="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75 sm:px-6 lg:px-8"
      >
        <!-- Left: Mobile Brand Mark + Desktop Breadcrumb -->
        <div class="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Go to Memory Library"
            class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs transition-transform active:scale-95 lg:hidden"
            @click="router.push('/dashboard')"
          >
            <img :src="mainLogo" alt="WhatWasIT?" class="h-7 w-7 object-contain" />
          </button>

          <nav aria-label="Breadcrumb" class="hidden items-center gap-1.5 text-xs sm:flex">
            <button
              type="button"
              class="cursor-pointer font-medium text-slate-400 transition-colors hover:text-slate-700"
              @click="router.push('/dashboard')"
            >
              Vault
            </button>
            <ChevronRight class="h-3.5 w-3.5 text-slate-300" />
            <span class="truncate font-bold text-slate-900">
              {{ currentSectionLabel }}
            </span>
          </nav>
        </div>

        <!-- Center: Command-Style Recall Search -->
        <div data-tour="global-search" class="relative w-full max-w-md flex-1">
          <Search
            class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            ref="searchInputRef"
            v-model="searchQuery"
            type="search"
            placeholder="Recall anything (keyboard, ramen, notes)..."
            class="w-full rounded-xl border border-slate-200/90 bg-slate-50/80 py-2 pr-14 pl-10 text-xs font-medium text-slate-900 placeholder:text-slate-400 transition-all focus:border-brand-indigo focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-indigo/10 sm:text-sm"
          />
          <button
            v-if="searchQuery"
            type="button"
            aria-label="Clear search"
            class="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            @click="searchQuery = ''"
          >
            <X class="h-3.5 w-3.5" />
          </button>
          <kbd
            v-else
            class="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400 sm:inline-block"
          >
            Ctrl K
          </kbd>
        </div>

        <!-- Right: Sync Status + Resurfacing Bell + User Profile -->
        <div class="flex shrink-0 items-center gap-2">
          <!-- Cloud Sync Toggle Switch Pill -->
          <button
            type="button"
            role="switch"
            :aria-checked="!isOfflineMode"
            :title="isOfflineMode ? 'Cloud Sync OFF · Click to enable' : 'Cloud Sync ON · Click to pause'"
            class="hidden cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all md:inline-flex"
            :class="
              isOfflineMode
                ? 'border-amber-200/80 bg-amber-50/70 text-amber-800 hover:bg-amber-100/70'
                : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/70'
            "
            @click="toggleOfflineMode"
          >
            <WifiOff v-if="isOfflineMode" class="h-3.5 w-3.5 text-amber-600" />
            <Cloud v-else class="h-3.5 w-3.5 text-emerald-600" />
            <span>{{ isOfflineMode ? 'Not Synced' : 'Synced' }}</span>
            <span
              class="relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-200"
              :class="isOfflineMode ? 'bg-amber-300' : 'bg-emerald-500'"
            >
              <span
                class="inline-block h-3 w-3 rounded-full bg-white shadow-2xs transition-transform duration-200"
                :class="isOfflineMode ? 'translate-x-0.5' : 'translate-x-3.5'"
              />
            </span>
          </button>

          <!-- Interactive Walkthrough Guide Menu -->
          <div ref="tourMenuRef" class="relative">
            <button
              type="button"
              title="Interactive Vault Guide"
              aria-label="Interactive Vault Guide"
              aria-haspopup="menu"
              :aria-expanded="isTourMenuOpen"
              class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:border-brand-indigo/35 hover:bg-indigo-50/40 hover:text-brand-deep"
              @click="isTourMenuOpen = !isTourMenuOpen"
            >
              <CircleHelp class="h-4 w-4 text-brand-indigo" />
              <span class="hidden sm:inline">Guide</span>
            </button>

            <div
              v-if="isTourMenuOpen"
              role="menu"
              class="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_42px_-12px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/5"
            >
              <button
                type="button"
                role="menuitem"
                class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50/70 hover:text-brand-deep"
                @click="launchFullTour"
              >
                <Map class="h-3.5 w-3.5 text-brand-indigo" />
                <div>
                  <p class="font-bold">Full Vault Tour</p>
                  <p class="text-[10px] font-medium text-slate-400">Walk through every page</p>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                class="mt-0.5 flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50/70 hover:text-brand-deep"
                @click="launchPageTour"
              >
                <Compass class="h-3.5 w-3.5 text-brand-indigo" />
                <div>
                  <p class="font-bold">Tour This Page</p>
                  <p class="text-[10px] font-medium text-slate-400">Highlight {{ currentSectionLabel }}</p>
                </div>
              </button>
            </div>
          </div>

          <!-- Resurfacing Reminders Bell -->
          <button
            type="button"
            title="Memory Resurfacing"
            aria-label="Memory Resurfacing"
            class="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 transition-colors hover:border-brand-indigo/35 hover:bg-indigo-50/40 hover:text-brand-deep"
            @click="router.push('/dashboard/resurfacing')"
          >
            <BellRing class="h-4 w-4" />
            <span
              v-if="activeReminders.length > 0"
              class="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-indigo px-1 text-[9px] font-bold text-white ring-2 ring-white"
            >
              {{ formatBadgeCount(activeReminders.length) }}
            </span>
          </button>

          <!-- Profile Dropdown Menu (Settings & Log Out — works on mobile & desktop) -->
          <div ref="profileMenuRef" class="relative">
            <button
              type="button"
              aria-haspopup="menu"
              :aria-expanded="isProfileMenuOpen"
              class="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200/80 bg-white py-1 pr-2 pl-1 transition-colors hover:border-brand-indigo/35 hover:bg-slate-50"
              @click="isProfileMenuOpen = !isProfileMenuOpen"
            >
              <span
                class="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-brand-deep to-brand-purple font-display text-xs font-extrabold text-white"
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
              <span class="hidden max-w-[110px] truncate text-xs font-bold text-slate-800 lg:inline">
                {{ userName }}
              </span>
              <ChevronDown
                class="h-3.5 w-3.5 text-slate-400 transition-transform duration-200"
                :class="isProfileMenuOpen ? 'rotate-180 text-brand-indigo' : ''"
              />
            </button>

            <div
              v-if="isProfileMenuOpen"
              role="menu"
              class="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_42px_-12px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/5"
            >
              <div class="border-b border-slate-100 px-3 py-2">
                <p class="truncate text-xs font-bold text-slate-900">{{ userName }}</p>
                <p class="truncate text-[10px] font-medium text-slate-400">{{ userEmail }}</p>
              </div>

              <div class="pt-1">
                <button
                  type="button"
                  role="menuitem"
                  class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100/80 hover:text-slate-950"
                  @click="openSettingsFromMenu"
                >
                  <SlidersHorizontal class="h-3.5 w-3.5 text-slate-400" />
                  <span>Vault Settings</span>
                </button>

                <div class="my-1 h-px bg-slate-100" />

                <button
                  type="button"
                  role="menuitem"
                  class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                  @click="openLogoutFromMenu"
                >
                  <DoorOpen class="h-3.5 w-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <!-- Active Child Page (Extra bottom padding on mobile for floating Curved Bottom Nav) -->
      <main class="flex-1 p-5 pb-28 sm:p-7 sm:pb-28 lg:p-9 lg:pb-9">
        <PageSkeleton
          v-if="isDashboardBooting || isPageLoading"
          :variant="currentSkeletonVariant"
        />
        <div v-else ref="pageContentRef">
          <RouterView />
        </div>
      </main>
    </div>

    <!-- Universal Quick Capture Modal (Gallery, Camera, Paste, Link, Voice) -->
    <QuickCaptureModal
      :open="isCaptureModalOpen"
      :spaces="spaces"
      @close="closeCaptureModal"
      @save="handleSaveCapture"
    />

    <!-- Add Custom Vault Space Modal -->
    <Teleport to="body">
      <div
        v-if="isAddSpaceModalOpen"
        class="fixed inset-0 z-[90] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="closeAddSpaceModal"
        />
        <div class="relative z-10 w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
          <div aria-hidden="true" class="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200/90" />
          <h2 class="font-display text-lg font-extrabold text-slate-950">Add New Vault Space</h2>
          <form class="mt-5 space-y-5" @submit.prevent="submitNewSpace">
            <BaseInput
              id="new-space-name"
              v-model="newSpaceName"
              label="Space Name (e.g. Recipes, OJT, Fitness)"
              :icon="Plus"
              required
            />
            <div class="flex justify-end gap-2">
              <BaseButton variant="secondary" size="sm" @click="closeAddSpaceModal">
                Cancel
              </BaseButton>
              <BaseButton type="submit" variant="primary" size="sm">
                Add Space
              </BaseButton>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Logout Confirmation Modal with Sad Cute Pet -->
    <LogoutConfirmModal
      :open="isLogoutModalOpen"
      @close="isLogoutModalOpen = false"
      @confirm="confirmLogout"
    />

    <!-- Game-Style Interactive Spotlight Walkthrough Overlay -->
    <VaultTourOverlay />

    <!-- Desktop Snipping Tool / Screenshots Folder Detection Toast -->
    <DesktopScreenshotBanner />

    <!-- Electron Desktop Auto-Updater Banner (GitHub Releases) -->
    <DesktopUpdateBanner />

    <!-- Local-First + Cloud Smart AI Orchestrator (Ctrl+V Screenshot Logging & Local File Commands) -->
    <VaultAiOrchestrator />

    <!-- Mobile App Curved Bottom Navigation Bar + All-Functions Launcher Sheet (< lg) -->
    <MobileBottomNav
      v-if="!isDashboardBooting"
      :spaces="spaces"
      :is-offline-mode="isOfflineMode"
      :resurfacing-count="activeReminders.length"
      @open-capture="openCaptureModal"
      @add-space="openAddSpaceModal"
      @toggle-offline="toggleOfflineMode"
    />

    <!-- GCash-Style 4-Digit Vault MPIN Lock Screen -->
    <VaultLockScreen
      v-if="showVaultLockOverlay"
      @unlocked="handleVaultMpinUnlocked"
      @logout="confirmLogout"
    />

    <!-- Cloud Sync Authorization Modal (shown when Guest tries to enable Cloud Sync) -->
    <SignInModal
      :open="isCloudAuthModalOpen"
      @close="closeCloudAuthModal"
      @signed-in="
        () => {
          closeCloudAuthModal()
        }
      "
      @switch-to-signup="
        () => {
          closeCloudAuthModal()
          router.push('/signup')
        }
      "
    />

    <!-- Sync vs Retain Confirmation Modal for Unsynced Local Files -->
    <SyncConfirmModal />
  </div>
</template>
