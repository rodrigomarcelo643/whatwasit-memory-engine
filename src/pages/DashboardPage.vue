<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import {
  BellRing,
  ChevronDown,
  ChevronRight,
  Cloud,
  DoorOpen,
  Menu,
  Plus,
  Search,
  SlidersHorizontal,
  WifiOff,
  X,
} from 'lucide-vue-next'
import DashboardSidebar from '@/components/dashboard/DashboardSidebar.vue'
import LogoutConfirmModal from '@/components/dashboard/LogoutConfirmModal.vue'
import QuickCaptureModal from '@/components/dashboard/QuickCaptureModal.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import PageSkeleton, { type SkeletonVariant } from '@/components/ui/PageSkeleton.vue'
import { useVaultStore } from '@/composables/useVaultStore'
import type { MemoryDetailKind } from '@/utils/memoryDetails'

const route = useRoute()
const router = useRouter()

const {
  userName,
  userEmail,
  isOfflineMode,
  searchQuery,
  isCaptureModalOpen,
  isVaultOpening,
  spaces,
  memories,
  activeReminders,
  addMemory,
  addSpace,
  toggleOfflineMode,
  openCaptureModal,
  closeCaptureModal,
} = useVaultStore()

const sidebarCollapsed = ref(false)
const mobileSidebarOpen = ref(false)
const searchInputRef = ref<HTMLInputElement | null>(null)
const profileMenuRef = ref<HTMLElement | null>(null)
const isProfileMenuOpen = ref(false)

// Global Dashboard & Page Skeleton States
const isDashboardBooting = ref(true)
const isPageLoading = ref(false)
const sidebarRevealRef = ref<HTMLElement | null>(null)
const navbarRevealRef = ref<HTMLElement | null>(null)
const pageContentRef = ref<HTMLElement | null>(null)
let bootTimer: ReturnType<typeof setTimeout> | null = null
let routeTimer: ReturnType<typeof setTimeout> | null = null

// Add Space Modal
const isAddSpaceOpen = ref(false)
const newSpaceName = ref('')

// Logout Confirmation Modal
const isLogoutModalOpen = ref(false)

function confirmLogout() {
  isLogoutModalOpen.value = false
  router.push('/')
}

const currentSectionLabel = computed(() => {
  if (typeof route.params.space === 'string') {
    return decodeURIComponent(route.params.space)
  }
  const map: Record<string, string> = {
    '/dashboard': 'Memory Library',
    '/dashboard/vault-board': 'Vault Board',
    '/dashboard/recall': 'Recall Search',
    '/dashboard/collections': 'Collections',
    '/dashboard/connections': 'Connections',
    '/dashboard/resurfacing': 'Resurfacing',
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
    animate(
      sidebarRevealRef.value,
      { opacity: [0, 1], x: [-10, 0] },
      { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
    )
  }
  if (navbarRevealRef.value) {
    animate(
      navbarRevealRef.value,
      { opacity: [0, 1], y: [-8, 0] },
      { duration: 0.34, delay: 0.04, ease: [0.22, 1, 0.36, 1] },
    )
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

function startBootSequence() {
  if (bootTimer) clearTimeout(bootTimer)
  isDashboardBooting.value = true
  bootTimer = setTimeout(() => {
    isDashboardBooting.value = false
    animateShellReveal()
  }, 520)
}

watch(
  isVaultOpening,
  (opening) => {
    if (!opening && isDashboardBooting.value) {
      startBootSequence()
    }
  },
)

watch(
  () => route.fullPath,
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
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
  document.addEventListener('mousedown', handleOutsideClick)
  if (!isVaultOpening.value) {
    startBootSequence()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
  document.removeEventListener('mousedown', handleOutsideClick)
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
  isAddSpaceOpen.value = false
}
</script>

<template>
  <div class="flex min-h-screen bg-slate-50 text-slate-900">
    <!-- Left Sidebar (Skeleton during initial boot, then smooth reveal) -->
    <PageSkeleton
      v-if="isDashboardBooting"
      variant="sidebar"
      :collapsed="sidebarCollapsed"
    />
    <div v-else ref="sidebarRevealRef" class="contents lg:block lg:shrink-0">
      <DashboardSidebar
        :spaces="spaces"
        :collapsed="sidebarCollapsed"
        :mobile-open="mobileSidebarOpen"
        :is-offline-mode="isOfflineMode"
        :user-name="userName"
        :user-email="userEmail"
        :total-memories="memories.length"
        :resurfacing-count="activeReminders.length"
        @toggle-collapse="sidebarCollapsed = !sidebarCollapsed"
        @close-mobile="mobileSidebarOpen = false"
        @open-capture="openCaptureModal"
        @add-space="isAddSpaceOpen = true"
        @toggle-offline="toggleOfflineMode"
        @exit-dashboard="isLogoutModalOpen = true"
      />
    </div>

    <!-- Right Workspace -->
    <div class="flex min-w-0 flex-1 flex-col">
      <!-- Dashboard Top Navbar (Skeleton during initial boot, then smooth reveal) -->
      <PageSkeleton v-if="isDashboardBooting" variant="navbar" />
      <header
        v-else
        ref="navbarRevealRef"
        class="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75 sm:px-6 lg:px-8"
      >
        <!-- Left: Mobile Menu + Current Breadcrumb -->
        <div class="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Open sidebar"
            class="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 lg:hidden"
            @click="mobileSidebarOpen = true"
          >
            <Menu class="h-4.5 w-4.5" />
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
        <div class="relative w-full max-w-md flex-1">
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
          <!-- Subtle Sync Indicator -->
          <button
            type="button"
            :title="isOfflineMode ? 'Working offline locally' : 'Local + Cloud synced'"
            class="hidden cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors md:inline-flex"
            :class="
              isOfflineMode
                ? 'border-amber-200/80 bg-amber-50/70 text-amber-800 hover:bg-amber-50'
                : 'border-slate-200/80 bg-slate-50/80 text-slate-600 hover:bg-white'
            "
            @click="toggleOfflineMode"
          >
            <WifiOff v-if="isOfflineMode" class="h-3.5 w-3.5 text-amber-600" />
            <Cloud v-else class="h-3.5 w-3.5 text-emerald-600" />
            <span>{{ isOfflineMode ? 'Offline' : 'Synced' }}</span>
          </button>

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
              {{ activeReminders.length }}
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
                class="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-deep to-brand-purple font-display text-xs font-extrabold text-white"
              >
                {{ userInitial }}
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

      <!-- Active Child Page (Page-Matched Skeleton on Boot & Route Transitions) -->
      <main class="flex-1 p-5 sm:p-7 lg:p-9">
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
        v-if="isAddSpaceOpen"
        class="fixed inset-0 z-[90] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="isAddSpaceOpen = false"
        />
        <div class="relative z-10 w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
          <div aria-hidden="true" class="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200/90" />
          <h2 class="font-display text-lg font-extrabold text-slate-950">Add Vault Space</h2>
          <form class="mt-5 space-y-5" @submit.prevent="submitNewSpace">
            <BaseInput
              id="new-space-name"
              v-model="newSpaceName"
              label="Space Name (e.g. Recipes, Fitness)"
              :icon="Plus"
              required
            />
            <div class="flex justify-end gap-2">
              <BaseButton variant="secondary" size="sm" @click="isAddSpaceOpen = false">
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
  </div>
</template>
