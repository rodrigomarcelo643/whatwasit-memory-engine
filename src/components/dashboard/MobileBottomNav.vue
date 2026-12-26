<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { BottomTab, LauncherTile } from '@/@types/dashboard'
import {
  BellRing,
  BookOpen,
  CircleUserRound,
  Clapperboard,
  Cloud,
  FolderKanban,
  FolderSync,
  HardDrive,
  Hash,
  LayoutGrid,
  Network,
  Plus,
  Scan,
  Search,
  Vault,
  WifiOff,
  X,
} from 'lucide-vue-next'
import VaultPetMascot from '@/components/dashboard/VaultPetMascot.vue'
import { useVaultAi } from '@/composables/useVaultAi'
import { useVaultStore } from '@/composables/useVaultStore'
import { formatBadgeCount } from '@/utils/formatBadgeCount'

const props = defineProps<{
  spaces: string[]
  isOfflineMode: boolean
  resurfacingCount: number
}>()

const emit = defineEmits<{
  (e: 'open-capture'): void
  (e: 'add-space'): void
  (e: 'toggle-offline'): void
}>()

const route = useRoute()
const router = useRouter()
const { isCloudAiActive } = useVaultAi()
const { currentPlan, cloudUsedLabel } = useVaultStore()

const isLauncherOpen = ref(false)

const tabs: BottomTab[] = [
  { id: 'library', label: 'Feed', to: '/dashboard', icon: Clapperboard },
  { id: 'recall', label: 'Recall', to: '/dashboard/recall', icon: Search },
  { id: 'hub', label: 'All Apps', icon: Plus },
  { id: 'files', label: 'Local', to: '/dashboard/local-files', icon: FolderSync },
  { id: 'settings', label: 'Profile', to: '/dashboard/settings', icon: CircleUserRound },
]

// Active state for the 4 side tabs (center button is always the elevated floating hub)
const activeTabId = computed<'library' | 'recall' | 'hub' | 'files' | 'settings'>(() => {
  if (isLauncherOpen.value) return 'hub'
  const path = route.path
  if (path === '/dashboard' || path === '/dashboard/feed') return 'library'
  if (path.startsWith('/dashboard/recall')) return 'recall'
  if (path.startsWith('/dashboard/local-files') || path.startsWith('/dashboard/my-computer'))
    return 'files'
  if (path.startsWith('/dashboard/settings')) return 'settings'
  return 'hub'
})

const workspaceTiles = computed<LauncherTile[]>(() => [
  {
    id: 'library',
    label: 'Memory Library',
    sub: 'Grid & slides',
    icon: LayoutGrid,
    iconBg: 'bg-blue-50 text-brand-deep',
    to: '/dashboard/library',
  },
  {
    id: 'board',
    label: 'Vault Board',
    sub: 'Visual board',
    icon: Vault,
    iconBg: 'bg-indigo-50 text-brand-indigo',
    to: '/dashboard/vault-board',
  },
  {
    id: 'book',
    label: 'Memory Book',
    sub: 'Compiled pages',
    icon: BookOpen,
    iconBg: 'bg-violet-50 text-violet-600',
    to: '/dashboard/book',
  },
  {
    id: 'collections',
    label: 'Collections',
    sub: 'Grouped sets',
    icon: FolderKanban,
    iconBg: 'bg-sky-50 text-sky-600',
    to: '/dashboard/collections',
  },
  {
    id: 'connections',
    label: 'Connections',
    sub: 'Linked ideas',
    icon: Network,
    iconBg: 'bg-teal-50 text-teal-600',
    to: '/dashboard/connections',
  },
  {
    id: 'my-computer',
    label: 'My Computer',
    sub: 'Local files',
    icon: HardDrive,
    iconBg: 'bg-emerald-50 text-emerald-600',
    to: '/dashboard/my-computer',
  },
  {
    id: 'resurfacing',
    label: 'Resurfacing',
    sub: 'Smart nudges',
    icon: BellRing,
    iconBg: 'bg-amber-50 text-amber-600',
    to: '/dashboard/resurfacing',
    badge: props.resurfacingCount,
  },
])

function handleTabClick(tab: BottomTab) {
  if (tab.id === 'hub') {
    isLauncherOpen.value = !isLauncherOpen.value
    return
  }
  isLauncherOpen.value = false
  if (tab.to && route.path !== tab.to) {
    router.push(tab.to)
  }
}

function goFromLauncher(path: string) {
  isLauncherOpen.value = false
  router.push(path)
}

function triggerQuickCapture() {
  isLauncherOpen.value = false
  emit('open-capture')
}

function triggerOpenAi() {
  isLauncherOpen.value = false
  if (route.path !== '/dashboard/ai') {
    router.push('/dashboard/ai')
  }
}

function triggerAddSpace() {
  isLauncherOpen.value = false
  emit('add-space')
}

watch(
  () => route.path,
  () => {
    isLauncherOpen.value = false
  },
)

watch(isLauncherOpen, (open) => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = open ? 'hidden' : ''
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
  }
})
</script>

<template>
  <!-- Mobile-Only App Launcher Sheet (Spring Cascade Animation — NOT plain fade) -->
  <Teleport to="body">
    <div class="lg:hidden">
      <!-- Frosted Backdrop -->
      <Transition
        enter-active-class="transition duration-350 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-400 ease-in-out"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="isLauncherOpen"
          class="fixed inset-0 z-[72] bg-slate-950/45 backdrop-blur-xs"
          @click="isLauncherOpen = false"
        />
      </Transition>

      <!-- Free-Flying App Icons First -> Card Shell Materializes After Apps Land -->
      <Transition
        enter-active-class="mobile-sheet-enter-active"
        leave-active-class="mobile-sheet-leave-active"
      >
        <section
          v-if="isLauncherOpen"
          aria-label="All Vault Functions"
          class="fixed inset-x-3 bottom-[88px] z-[73] max-h-[74dvh] overflow-visible p-4"
        >
          <!-- Stage 2: Card Wrapper Shell (Appears AFTER all app icons fly into place) -->
          <div
            aria-hidden="true"
            class="mobile-card-shell pointer-events-none absolute inset-0 -z-10 rounded-[28px] border border-slate-200/90 bg-white/98 shadow-[0_26px_65px_-16px_rgba(15,23,42,0.38)] backdrop-blur-xl"
          />

          <!-- Handle + Header (Reveals with card shell) -->
          <div class="mobile-card-chrome">
            <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" />
            <div class="flex items-center justify-between px-1">
              <div>
                <h2 class="font-display text-sm font-extrabold text-slate-950">All Functions</h2>
                <p class="text-[11px] font-medium text-slate-400">
                  Quick actions, tools &amp; spaces
                </p>
              </div>
              <button
                type="button"
                aria-label="Close launcher"
                class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                @click="isLauncherOpen = false"
              >
                <X class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <!-- Stage 1: Free-Flying Hero Action Icons (Launch upward from center button) -->
          <div class="mt-3.5 grid grid-cols-3 gap-2">
            <button
              type="button"
              :style="{
                '--from-x': '95px',
                '--from-y': '240px',
                '--open-delay': '260ms',
                '--close-delay': '0ms',
              }"
              class="mobile-icon-fly flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-br from-brand-deep via-brand-indigo to-brand-purple p-3 text-center text-white shadow-[0_10px_22px_-8px_rgba(79,70,229,0.55)] active:scale-95"
              @click="triggerQuickCapture"
            >
              <Scan class="h-5 w-5" />
              <span class="text-[11px] font-bold">Quick Capture</span>
            </button>

            <button
              type="button"
              :style="{
                '--from-x': '0px',
                '--from-y': '240px',
                '--open-delay': '300ms',
                '--close-delay': '20ms',
              }"
              class="mobile-icon-fly relative flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-indigo-200/90 bg-indigo-50 p-2.5 text-center shadow-md transition-colors hover:bg-indigo-100/70 active:scale-95"
              @click="triggerOpenAi"
            >
              <VaultPetMascot mood="happy" :cloud-active="isCloudAiActive" size="sm" />
              <span class="text-[11px] font-extrabold text-brand-deep">WhatWasIT? AI</span>
              <span
                class="absolute top-2 right-2 h-2 w-2 rounded-full"
                :class="isCloudAiActive ? 'bg-amber-400' : 'bg-emerald-500'"
              />
            </button>

            <button
              type="button"
              :style="{
                '--from-x': '-95px',
                '--from-y': '240px',
                '--open-delay': '340ms',
                '--close-delay': '40ms',
              }"
              class="mobile-icon-fly flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-3 text-center text-slate-800 shadow-md transition-colors hover:border-brand-indigo/40 hover:bg-indigo-50/40 active:scale-95"
              @click="triggerAddSpace"
            >
              <span
                class="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-50 text-brand-indigo shadow-2xs"
              >
                <Plus class="h-4 w-4" />
              </span>
              <span class="text-[11px] font-bold">New Vault</span>
            </button>
          </div>

          <!-- Stage 1: Free-Flying Workspace Icons (Launch bottom-row left->right, then middle-row left->right) -->
          <div class="mt-3.5 grid grid-cols-3 gap-2">
            <button
              v-for="(tile, idx) in workspaceTiles"
              :key="tile.id"
              type="button"
              :style="{
                '--from-x': `${(1 - (idx % 3)) * 95}px`,
                '--from-y': `${idx < 3 ? 160 : 82}px`,
                '--open-delay': `${(idx >= 3 ? idx - 3 : idx + 3) * 42}ms`,
                '--close-delay': `${(idx < 3 ? idx + 3 : idx - 3) * 20}ms`,
              }"
              class="mobile-icon-fly relative flex cursor-pointer flex-col items-center rounded-2xl border p-3 text-center shadow-sm transition-all active:scale-95"
              :class="
                tile.to && route.path.startsWith(tile.to)
                  ? 'border-brand-indigo bg-indigo-50 ring-1 ring-brand-indigo/20'
                  : 'border-slate-200/80 bg-white hover:border-brand-indigo/35'
              "
              @click="tile.to && goFromLauncher(tile.to)"
            >
              <span
                class="flex h-9 w-9 items-center justify-center rounded-xl"
                :class="tile.iconBg"
              >
                <component :is="tile.icon" class="h-4.5 w-4.5" />
              </span>
              <span class="mt-1.5 text-[11px] font-bold text-slate-900">{{ tile.label }}</span>
              <span class="text-[9px] font-medium text-slate-400">{{ tile.sub }}</span>

              <span
                v-if="tile.badge && tile.badge > 0"
                class="absolute top-2 right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-indigo px-1 text-[9px] font-bold text-white"
              >
                {{ formatBadgeCount(tile.badge) }}
              </span>
            </button>
          </div>

          <!-- Stage 2: Vault Spaces Pills (Reveal with card shell after apps land) -->
          <div
            v-if="spaces.length > 0"
            class="mobile-card-chrome mt-3.5 border-t border-slate-100 pt-3"
          >
            <p class="mb-2 px-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Vault Spaces
            </p>
            <div class="flex max-h-20 flex-wrap gap-1.5 overflow-y-auto">
              <button
                v-for="space in spaces"
                :key="space"
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:border-brand-indigo/40 hover:bg-indigo-50 hover:text-brand-deep"
                @click="goFromLauncher(`/dashboard/space/${encodeURIComponent(space)}`)"
              >
                <Hash class="h-3 w-3 text-brand-indigo" />
                <span>{{ space }}</span>
              </button>
            </div>
          </div>

          <!-- Stage 2: Sync & Plan Footer Pill (Reveal with card shell) -->
          <div
            class="mobile-card-chrome mt-3.5 flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-[11px]"
          >
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1.5 font-bold"
              :class="isOfflineMode ? 'text-amber-700' : 'text-emerald-700'"
              @click="emit('toggle-offline')"
            >
              <WifiOff v-if="isOfflineMode" class="h-3.5 w-3.5" />
              <Cloud v-else class="h-3.5 w-3.5" />
              <span>{{ isOfflineMode ? 'Local Only' : 'Cloud Synced' }}</span>
            </button>

            <button
              type="button"
              class="cursor-pointer font-bold text-brand-deep"
              @click="goFromLauncher('/dashboard/settings')"
            >
              {{ currentPlan.name }} · {{ cloudUsedLabel }}
            </button>
          </div>
        </section>
      </Transition>
    </div>
  </Teleport>

  <!-- Curved-Cradle Mobile Bottom Navigation Bar with Permanently Elevated Center Circle -->
  <nav
    data-tour="mobile-bottom-nav"
    aria-label="Mobile Navigation"
    class="fixed inset-x-3 bottom-3 z-[74] lg:hidden"
  >
    <div class="relative mx-auto h-[68px] max-w-md select-none">
      <!-- White Rounded Bar with Centered Concave Cradle Cutout -->
      <div
        class="pointer-events-none absolute inset-0 overflow-hidden rounded-[24px] drop-shadow-[0_14px_32px_rgba(15,23,42,0.16)]"
      >
        <svg viewBox="0 0 400 68" preserveAspectRatio="none" class="h-full w-full">
          <!-- Generous curved cradle centered at x=200 so the floating circle has clean breathing space -->
          <path
            d="M0,0 L142,0 C162,0 166,34 200,34 C234,34 238,0 258,0 L400,0 L400,68 L0,68 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>

      <!-- Subtle Outer Ring -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 rounded-[24px] ring-1 ring-slate-200/80"
      />

      <!-- 5-Slot Navigation Grid (4 flat side tabs + 1 elevated floating center circle) -->
      <div class="relative z-20 grid h-full grid-cols-5 items-center pb-1.5">
        <template v-for="tab in tabs" :key="tab.id">
          <!-- Center Elevated Floating Circular Hub Button -->
          <div
            v-if="tab.id === 'hub'"
            class="relative flex h-full flex-col items-center justify-end pb-1"
          >
            <button
              type="button"
              data-tour="mobile-hub-btn"
              :aria-label="isLauncherOpen ? 'Close All Apps' : 'Open All Apps'"
              :aria-expanded="isLauncherOpen"
              class="mobile-center-fab absolute -top-7 left-1/2 flex h-14 w-14 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border-[3.5px] border-white bg-gradient-to-br from-brand-deep via-brand-indigo to-brand-purple text-white shadow-[0_14px_28px_-6px_rgba(79,70,229,0.58)] focus:outline-none active:scale-92"
              :class="
                isLauncherOpen
                  ? 'scale-105 shadow-[0_18px_34px_-6px_rgba(124,58,237,0.68)]'
                  : 'hover:scale-105'
              "
              @click="handleTabClick(tab)"
            >
              <Plus
                class="h-6 w-6 transition-transform duration-300"
                :class="isLauncherOpen ? 'rotate-45' : ''"
              />

              <!-- Tiny AI Active Indicator Dot when on Vault AI page -->
              <span
                v-if="route.path === '/dashboard/ai' && !isLauncherOpen"
                aria-hidden="true"
                class="absolute top-0 right-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white"
              />
            </button>

            <span
              class="mt-auto text-[10px] leading-none transition-colors"
              :class="
                activeTabId === 'hub'
                  ? 'font-extrabold text-brand-deep'
                  : 'font-semibold text-slate-500'
              "
            >
              {{ isLauncherOpen ? 'Close' : tab.label }}
            </span>
          </div>

          <!-- 4 Side Tab Buttons -->
          <button
            v-else
            type="button"
            class="group relative flex h-full cursor-pointer flex-col items-center justify-center gap-1 pt-1 focus:outline-none"
            :aria-label="tab.label"
            @click="handleTabClick(tab)"
          >
            <span
              class="flex h-8 w-10 items-center justify-center rounded-2xl transition-all duration-250"
              :class="
                activeTabId === tab.id
                  ? 'bg-indigo-50 text-brand-indigo -translate-y-0.5 scale-105'
                  : 'text-slate-400 group-hover:text-slate-600'
              "
            >
              <component :is="tab.icon" class="h-5 w-5" />
            </span>

            <span
              class="text-[10px] leading-none transition-colors"
              :class="
                activeTabId === tab.id
                  ? 'font-extrabold text-slate-950'
                  : 'font-semibold text-slate-400'
              "
            >
              {{ tab.label }}
            </span>
          </button>
        </template>
      </div>

      <!-- Subtle Home Indicator Pill -->
      <span
        aria-hidden="true"
        class="pointer-events-none absolute bottom-1 left-1/2 h-[3px] w-24 -translate-x-1/2 rounded-full bg-slate-200/90"
      />
    </div>
  </nav>
</template>

<style scoped>
/* Springy feel for the elevated center circular button */
.mobile-center-fab {
  transition:
    transform 300ms cubic-bezier(0.34, 1.5, 0.64, 1),
    box-shadow 260ms ease;
}

/* Container timing anchor so Vue waits for the full 2-stage flight + shell animation */
.mobile-sheet-enter-active {
  transition: opacity 720ms linear;
}

.mobile-sheet-leave-active {
  transition: opacity 420ms linear;
}

/* Stage 1: App Icons Fly Freely Upward from the Center Circle (Solid flight, NOT plain fade) */
@keyframes iconFlyIn {
  0% {
    opacity: 0;
    transform: translate(var(--from-x, 0px), var(--from-y, 160px)) scale(0.32);
  }
  16% {
    opacity: 1;
  }
  72% {
    opacity: 1;
    transform: translate(0, -6px) scale(1.04);
  }
  100% {
    opacity: 1;
    transform: translate(0, 0) scale(1);
  }
}

@keyframes iconFlyBack {
  0% {
    opacity: 1;
    transform: translate(0, 0) scale(1);
  }
  78% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translate(var(--from-x, 0px), var(--from-y, 160px)) scale(0.28);
  }
}

.mobile-icon-fly {
  animation: iconFlyIn 420ms cubic-bezier(0.22, 1.18, 0.36, 1) var(--open-delay, 0ms) both;
  will-change: transform, opacity;
}

.mobile-sheet-leave-active .mobile-icon-fly {
  animation: iconFlyBack 300ms cubic-bezier(0.4, 0, 0.2, 1) var(--close-delay, 0ms) both;
}

/* Stage 2: Card Shell & Header Materialize ONLY AFTER All App Icons Have Landed */
@keyframes cardShellReveal {
  0% {
    opacity: 0;
    transform: scale(0.95) translateY(8px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes cardShellHide {
  0% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(0.96) translateY(6px);
  }
}

.mobile-card-shell,
.mobile-card-chrome {
  animation: cardShellReveal 260ms cubic-bezier(0.22, 1, 0.36, 1) 460ms both;
}

.mobile-sheet-leave-active .mobile-card-shell,
.mobile-sheet-leave-active .mobile-card-chrome {
  animation: cardShellHide 150ms ease-out 0ms both;
}
</style>
