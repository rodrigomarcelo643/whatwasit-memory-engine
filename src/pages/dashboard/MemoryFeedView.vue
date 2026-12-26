<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Cloud,
  FileText,
  HardDrive,
  MapPin,
  Pencil,
  Plus,
  Scan,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Tag,
  Trash2,
  UserCheck,
  Users,
  WifiOff,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import EditMemoryModal from '@/components/dashboard/EditMemoryModal.vue'
import ShareMemoryModal from '@/components/dashboard/ShareMemoryModal.vue'
import { api, resolveMediaUrl, USE_BACKEND } from '@/services/api'
import { useVaultStore, type DemoMemory } from '@/composables/useVaultStore'
import type { IncomingSharedMemory, MemoryShareRecipient, OutgoingSharedMemory } from '@/@types/api'
import { formatBadgeCount } from '@/utils/formatBadgeCount'
import { getDetailBadgeIcon, type MemoryDetailKind } from '@/utils/memoryDetails'

const {
  memories,
  spaces,
  isOfflineMode,
  isGuestMode,
  filterMemories,
  updateMemory,
  deleteMemory,
  toggleOfflineMode,
  openCaptureModal,
} = useVaultStore()

const feedTab = ref<'mine' | 'incoming' | 'outgoing'>('mine')
const selectedSpace = ref<string>('')
const storageFilter = ref<'all' | 'synced' | 'local'>('all')
const activeIndex = ref(0)
const stageRef = ref<HTMLElement | null>(null)

// Shared feeds state (private user-to-user shares)
const incomingShares = ref<IncomingSharedMemory[]>([])
const outgoingShares = ref<OutgoingSharedMemory[]>([])
const isLoadingShares = ref(false)

interface FeedEntry {
  key: string
  memory: DemoMemory
  kind: 'mine' | 'incoming' | 'outgoing'
  sharedByName?: string
  sharedByEmail?: string
  shareNote?: string | null
  sharedAgo?: string
  recipients?: MemoryShareRecipient[]
}

function mapSharedApiMemory(m: IncomingSharedMemory['memory']): DemoMemory {
  return {
    id: String(m.id),
    title: m.title,
    category: m.category,
    source: m.source || 'Shared Memory',
    savedAgo: m.savedAgo || 'Just now',
    savedDaysAgo: m.savedDaysAgo ?? 0,
    createdAtMs: m.createdAtMs || Date.now(),
    price: m.price || undefined,
    detailKind: m.detailKind || undefined,
    location: m.location || undefined,
    ocrText: m.ocrText || '',
    notes: m.notes || '',
    tags: Array.isArray(m.tags) ? m.tags : [],
    image: resolveMediaUrl(m.image),
    fileSizeBytes: m.fileSizeBytes ?? 0,
    isSynced: true,
  }
}

async function fetchSharedFeeds() {
  if (!USE_BACKEND || isGuestMode.value) {
    incomingShares.value = []
    outgoingShares.value = []
    return
  }
  isLoadingShares.value = true
  try {
    const [incRes, outRes] = await Promise.all([
      api.getIncomingSharedMemories(),
      api.getOutgoingSharedMemories(),
    ])
    incomingShares.value = incRes.items
    outgoingShares.value = outRes.items
  } catch {
    // Keep current lists if network is offline
  } finally {
    isLoadingShares.value = false
  }
}

// Smooth drag & wheel transition state
const dragOffsetY = ref(0)
const isDragging = ref(false)
const touchStartY = ref(0)
const touchStartTime = ref(0)
let wheelLockUntil = 0

const editingMemory = ref<DemoMemory | null>(null)
const sharingMemory = ref<DemoMemory | null>(null)
const deletingMemory = ref<DemoMemory | null>(null)
const expandedNotesId = ref<string | null>(null)

// Compact Space Strip + Filter Selection Modal (handles many spaces cleanly)
const MAX_INLINE_SPACES = 4
const isSpaceFilterModalOpen = ref(false)
const spaceFilterSearch = ref('')

const visibleInlineSpaces = computed(() => {
  const list = spaces.value.slice(0, MAX_INLINE_SPACES)
  if (
    selectedSpace.value &&
    !list.some((s) => s.toLowerCase() === selectedSpace.value.toLowerCase()) &&
    spaces.value.some((s) => s.toLowerCase() === selectedSpace.value.toLowerCase())
  ) {
    return [...list.slice(0, MAX_INLINE_SPACES - 1), selectedSpace.value]
  }
  return list
})

const overflowSpacesCount = computed(() =>
  Math.max(0, spaces.value.length - visibleInlineSpaces.value.length),
)

const filteredModalSpaces = computed(() => {
  const q = spaceFilterSearch.value.trim().toLowerCase()
  if (!q) return spaces.value
  return spaces.value.filter((s) => s.toLowerCase().includes(q))
})

function countMemoriesInSpace(spaceName: string): number {
  return memories.value.filter((m) => m.category.toLowerCase() === spaceName.toLowerCase()).length
}

function selectSpaceFromModal(spaceName: string) {
  selectedSpace.value = spaceName
  isSpaceFilterModalOpen.value = false
  spaceFilterSearch.value = ''
}

function isMemoryCloudSynced(mem: DemoMemory): boolean {
  return Boolean(mem.isSynced) && !isGuestMode.value
}

const filteredEntries = computed<FeedEntry[]>(() => {
  if (feedTab.value === 'incoming') {
    return incomingShares.value.map((item) => ({
      key: `inc-${item.shareId}`,
      memory: mapSharedApiMemory(item.memory),
      kind: 'incoming',
      sharedByName: item.sharedBy.displayName,
      sharedByEmail: item.sharedBy.email,
      shareNote: item.shareNote,
      sharedAgo: item.sharedAgo,
    }))
  }

  if (feedTab.value === 'outgoing') {
    return outgoingShares.value.map((item) => ({
      key: `out-${item.memory.id}`,
      memory: mapSharedApiMemory(item.memory),
      kind: 'outgoing',
      recipients: item.recipients,
    }))
  }

  const base = filterMemories(selectedSpace.value || null, 'all')
  const list =
    storageFilter.value === 'synced'
      ? base.filter((m) => isMemoryCloudSynced(m))
      : storageFilter.value === 'local'
        ? base.filter((m) => !isMemoryCloudSynced(m))
        : base

  return list.map((m) => ({
    key: `mine-${m.id}`,
    memory: m,
    kind: 'mine',
  }))
})

const filteredMemories = computed(() => filteredEntries.value.map((e) => e.memory))

const syncedCount = computed(() => memories.value.filter((m) => isMemoryCloudSynced(m)).length)
const localOnlyCount = computed(() => memories.value.length - syncedCount.value)

const activeEntry = computed<FeedEntry | null>(
  () => filteredEntries.value[activeIndex.value] ?? null,
)

const activeMemory = computed<DemoMemory | null>(() => activeEntry.value?.memory ?? null)

const nextMemory = computed<DemoMemory | null>(
  () => filteredMemories.value[activeIndex.value + 1] ?? null,
)

const prevMemory = computed<DemoMemory | null>(
  () => filteredMemories.value[activeIndex.value - 1] ?? null,
)

function shouldRenderMedia(idx: number): boolean {
  return Math.abs(idx - activeIndex.value) <= 2
}

function goToIndex(idx: number) {
  const total = filteredMemories.value.length
  if (total === 0) return
  const clamped = Math.max(0, Math.min(total - 1, idx))
  activeIndex.value = clamped
  dragOffsetY.value = 0
}

// Desktop smooth wheel stepping (prevents skipping multiple memories per wheel notch)
function handleWheel(e: WheelEvent) {
  if (filteredMemories.value.length <= 1) return
  if (Math.abs(e.deltaY) < 12) return

  const now = performance.now()
  if (now < wheelLockUntil) return

  if (e.deltaY > 0 && activeIndex.value < filteredMemories.value.length - 1) {
    wheelLockUntil = now + 420
    goToIndex(activeIndex.value + 1)
  } else if (e.deltaY < 0 && activeIndex.value > 0) {
    wheelLockUntil = now + 420
    goToIndex(activeIndex.value - 1)
  }
}

// Mobile smooth touch-drag with rubber-band edges & flick velocity detection
function handleTouchStart(e: TouchEvent) {
  const touch = e.touches[0]
  if (!touch) return
  isDragging.value = true
  touchStartY.value = touch.clientY
  touchStartTime.value = performance.now()
  dragOffsetY.value = 0
}

function handleTouchMove(e: TouchEvent) {
  if (!isDragging.value) return
  const touch = e.touches[0]
  if (!touch) return
  let delta = touch.clientY - touchStartY.value

  // Soft rubber-band resistance at the very first and very last memory
  const atFirst = activeIndex.value === 0 && delta > 0
  const atLast = activeIndex.value >= filteredMemories.value.length - 1 && delta < 0
  if (atFirst || atLast) {
    delta *= 0.28
  }

  dragOffsetY.value = delta
}

function handleTouchEnd() {
  if (!isDragging.value) return
  isDragging.value = false

  const elapsed = Math.max(1, performance.now() - touchStartTime.value)
  const velocity = Math.abs(dragOffsetY.value) / elapsed
  const stageH = stageRef.value?.clientHeight || 560
  const threshold = Math.min(85, stageH * 0.14)

  const shouldAdvance =
    dragOffsetY.value < -threshold || (dragOffsetY.value < -24 && velocity > 0.45)
  const shouldGoBack = dragOffsetY.value > threshold || (dragOffsetY.value > 24 && velocity > 0.45)

  if (shouldAdvance && activeIndex.value < filteredMemories.value.length - 1) {
    goToIndex(activeIndex.value + 1)
  } else if (shouldGoBack && activeIndex.value > 0) {
    goToIndex(activeIndex.value - 1)
  } else {
    dragOffsetY.value = 0
  }
}

function handleKeydown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || editingMemory.value || deletingMemory.value) return
  if (e.key === 'ArrowDown' || e.key === 'j') {
    e.preventDefault()
    goToIndex(activeIndex.value + 1)
  } else if (e.key === 'ArrowUp' || e.key === 'k') {
    e.preventDefault()
    goToIndex(activeIndex.value - 1)
  }
}

// Compute smooth track transform (100% per slide + live finger drag offset)
const trackStyle = computed(() => {
  const basePercent = -(activeIndex.value * 100)
  const offsetPx = dragOffsetY.value
  return {
    transform: `translate3d(0, calc(${basePercent}% + ${offsetPx}px), 0)`,
    transition: isDragging.value ? 'none' : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
  }
})

watch([feedTab, selectedSpace, storageFilter], () => {
  activeIndex.value = 0
  dragOffsetY.value = 0
})

watch(
  () => filteredMemories.value.length,
  (len) => {
    if (len > 0 && activeIndex.value >= len) {
      activeIndex.value = len - 1
    } else if (len === 0) {
      activeIndex.value = 0
    }
  },
)

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  void fetchSharedFeeds()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})

function handleSaveEdit(payload: {
  id: string
  title: string
  category: string
  price?: string
  detailKind?: MemoryDetailKind
  location?: string
  notes: string
  tags: string[]
  image?: string
}) {
  updateMemory(payload.id, payload)
  editingMemory.value = null
}

function confirmDelete() {
  if (!deletingMemory.value) return
  deleteMemory(deletingMemory.value.id)
  deletingMemory.value = null
}

const gradientFallbacks = [
  'from-slate-900 via-indigo-950 to-slate-950',
  'from-slate-950 via-violet-950 to-indigo-950',
  'from-slate-950 via-blue-950 to-slate-900',
  'from-slate-900 via-emerald-950 to-slate-950',
]

function getNoteBackdropClass(idx: number): string {
  return gradientFallbacks[idx % gradientFallbacks.length]!
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-7xl flex-col">
    <!-- Compact Header, Feed Tabs (My Vault / Shared with Me / Shared by You) & Storage Filter -->
    <div
      class="mb-2.5 flex flex-col gap-2 md:mb-3.5 lg:flex-row lg:items-center lg:justify-between"
    >
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="flex items-center gap-2">
          <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
            Memory Feed
          </h1>
          <span
            v-if="filteredMemories.length > 0"
            class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-brand-deep"
          >
            {{ activeIndex + 1 }} / {{ filteredMemories.length }}
          </span>
        </div>

        <!-- Feed Source Tabs -->
        <div
          data-tour="feed-tabs"
          class="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-slate-200/90 bg-white p-1 shadow-2xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            class="shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all sm:text-xs"
            :class="
              feedTab === 'mine'
                ? 'bg-brand-deep text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            "
            @click="feedTab = 'mine'"
          >
            My Vault
          </button>
          <button
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all sm:text-xs"
            :class="
              feedTab === 'incoming'
                ? 'bg-brand-deep text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            "
            @click="
              () => {
                feedTab = 'incoming'
                void fetchSharedFeeds()
              }
            "
          >
            <UserCheck class="h-3.5 w-3.5 shrink-0" />
            <span>Shared with Me</span>
            <span
              v-if="incomingShares.length > 0"
              class="rounded-full px-1.5 py-0.2 text-[10px]"
              :class="
                feedTab === 'incoming' ? 'bg-white/20 text-white' : 'bg-indigo-50 text-brand-deep'
              "
            >
              {{ formatBadgeCount(incomingShares.length) }}
            </span>
          </button>
          <button
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-all sm:text-xs"
            :class="
              feedTab === 'outgoing'
                ? 'bg-brand-deep text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            "
            @click="
              () => {
                feedTab = 'outgoing'
                void fetchSharedFeeds()
              }
            "
          >
            <Send class="h-3 w-3 shrink-0" />
            <span>Shared by You</span>
            <span
              v-if="outgoingShares.length > 0"
              class="rounded-full px-1.5 py-0.2 text-[10px]"
              :class="
                feedTab === 'outgoing' ? 'bg-white/20 text-white' : 'bg-emerald-50 text-emerald-700'
              "
            >
              {{ formatBadgeCount(outgoingShares.length) }}
            </span>
          </button>
        </div>
      </div>

      <!-- Segmented Storage Filter Control (My Vault only) -->
      <div
        v-if="feedTab === 'mine'"
        data-tour="feed-filters"
        class="inline-flex w-fit items-center rounded-xl border border-slate-200/90 bg-white p-1 shadow-2xs"
      >
        <button
          type="button"
          class="cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition-all"
          :class="
            storageFilter === 'all'
              ? 'bg-slate-900 text-white shadow-2xs'
              : 'text-slate-500 hover:text-slate-900'
          "
          @click="storageFilter = 'all'"
        >
          All ({{ memories.length }})
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition-all"
          :class="
            storageFilter === 'local'
              ? 'bg-amber-600 text-white shadow-2xs'
              : 'text-slate-500 hover:text-amber-700'
          "
          @click="storageFilter = 'local'"
        >
          <HardDrive class="h-3.5 w-3.5" />
          <span>Local ({{ localOnlyCount }})</span>
        </button>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold transition-all"
          :class="
            storageFilter === 'synced'
              ? 'bg-emerald-600 text-white shadow-2xs'
              : 'text-slate-500 hover:text-emerald-700'
          "
          @click="storageFilter = 'synced'"
        >
          <Cloud class="h-3.5 w-3.5" />
          <span>Cloud ({{ syncedCount }})</span>
        </button>
      </div>
    </div>

    <!-- Compact Space Filter Strip (+ More Filter Modal Trigger — My Vault only) -->
    <div
      v-if="feedTab === 'mine'"
      class="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mb-4"
    >
      <button
        type="button"
        class="shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-all"
        :class="
          selectedSpace === ''
            ? 'bg-brand-deep text-white shadow-2xs'
            : 'border border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
        "
        @click="selectedSpace = ''"
      >
        All Spaces
      </button>
      <button
        v-for="space in visibleInlineSpaces"
        :key="space"
        type="button"
        class="shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-all"
        :class="
          selectedSpace === space
            ? 'bg-brand-deep text-white shadow-2xs'
            : 'border border-slate-200/90 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
        "
        @click="selectedSpace = space"
      >
        {{ space }}
      </button>

      <!-- More / Filter Selection Modal Button -->
      <button
        v-if="overflowSpacesCount > 0 || spaces.length > 0"
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-slate-300 bg-slate-50/90 px-3 py-1 text-xs font-bold text-slate-600 transition-colors hover:border-brand-indigo hover:bg-indigo-50/60 hover:text-brand-deep"
        @click="isSpaceFilterModalOpen = true"
      >
        <SlidersHorizontal class="h-3 w-3 text-brand-indigo" />
        <span v-if="overflowSpacesCount > 0">+{{ overflowSpacesCount }} more</span>
        <span v-else>More</span>
      </button>
    </div>

    <!-- Empty State -->
    <div
      v-if="filteredMemories.length === 0"
      class="flex min-h-[420px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center"
    >
      <div
        class="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-brand-indigo"
      >
        <Clapperboard class="h-7 w-7" />
      </div>
      <h2 class="font-display mt-4 text-lg font-extrabold text-slate-900">
        {{
          feedTab === 'incoming'
            ? 'No memories shared with you yet'
            : feedTab === 'outgoing'
              ? 'You haven’t shared any memories yet'
              : 'No memories in this feed yet'
        }}
      </h2>
      <p class="mt-1 max-w-sm text-xs text-slate-500">
        {{
          feedTab === 'incoming'
            ? 'When another WhatWasIT? user shares a Cloud Synced memory with you, it will appear right here.'
            : feedTab === 'outgoing'
              ? 'Open any Cloud Synced memory in My Vault and tap Share to send it privately to a specific user.'
              : 'Capture a screenshot, photo, or note — or reset filters to browse all saved memories.'
        }}
      </p>
      <div class="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <BaseButton
          v-if="feedTab !== 'mine'"
          variant="secondary"
          size="sm"
          @click="feedTab = 'mine'"
        >
          Back to My Vault
        </BaseButton>
        <BaseButton
          v-else-if="selectedSpace || storageFilter !== 'all'"
          variant="secondary"
          size="sm"
          @click="
            () => {
              selectedSpace = ''
              storageFilter = 'all'
            }
          "
        >
          Reset Filters
        </BaseButton>
        <BaseButton v-if="feedTab === 'mine'" variant="primary" size="sm" @click="openCaptureModal">
          <Plus class="h-4 w-4" />
          <span>Quick Capture</span>
        </BaseButton>
      </div>
    </div>

    <!-- ==================== REEL STAGE + DESKTOP COMPANION PANEL ==================== -->
    <div
      v-else
      class="grid w-full items-center gap-4 overscroll-contain md:grid-cols-[minmax(0,1fr)_auto_270px] lg:grid-cols-[minmax(0,1fr)_auto_310px] lg:gap-5 xl:grid-cols-[minmax(0,1fr)_auto_350px]"
      @wheel.prevent="handleWheel"
    >
      <!-- Main Wide Reel Viewport (fills stage cleanly without overflowing viewport or scrolling sidebar) -->
      <div class="flex w-full min-w-0 justify-center">
        <div
          ref="stageRef"
          data-tour="feed-stage"
          class="relative h-[calc(100dvh-21.5rem)] min-h-[340px] max-h-[580px] w-full touch-none select-none overflow-hidden rounded-xl bg-slate-950 shadow-[0_28px_70px_-24px_rgba(15,23,42,0.5)] ring-1 ring-slate-900/15 md:h-[calc(100vh-16.5rem)] md:min-h-[420px] md:max-h-[720px]"
          @touchstart.passive="handleTouchStart"
          @touchmove.prevent="handleTouchMove"
          @touchend="handleTouchEnd"
          @touchcancel="handleTouchEnd"
        >
          <!-- Top Subtle Progress Indicator -->
          <div class="pointer-events-none absolute inset-x-4 top-2.5 z-30 flex items-center gap-1">
            <span
              v-for="(mem, pIdx) in filteredMemories.slice(0, 12)"
              :key="`prog-${mem.id}`"
              class="h-[3px] flex-1 rounded-full transition-all duration-300"
              :class="
                pIdx === activeIndex
                  ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.6)]'
                  : pIdx < activeIndex
                    ? 'bg-white/55'
                    : 'bg-white/20'
              "
            />
          </div>

          <!-- Animated Vertical Slide Track -->
          <div class="h-full w-full will-change-transform" :style="trackStyle">
            <article
              v-for="(entry, idx) in filteredEntries"
              :key="entry.key"
              class="relative flex h-full w-full flex-col justify-between overflow-hidden bg-slate-950 text-white"
            >
              <!-- Visual Media Layer with Gentle Scale Focus on Active Slide -->
              <div
                class="absolute inset-0 transition-all duration-500 ease-out"
                :class="idx === activeIndex ? 'scale-100 opacity-100' : 'scale-[0.95] opacity-60'"
              >
                <template v-if="shouldRenderMedia(idx)">
                  <template v-if="entry.memory.image">
                    <img
                      :src="entry.memory.image"
                      alt=""
                      aria-hidden="true"
                      class="pointer-events-none absolute inset-0 h-full w-full scale-115 object-cover opacity-45 blur-2xl"
                    />
                    <div
                      class="absolute inset-0 flex items-center justify-center px-3 pt-14 pb-28 md:px-5 md:pt-16 md:pb-36"
                    >
                      <img
                        :src="entry.memory.image"
                        :alt="entry.memory.title"
                        draggable="false"
                        class="max-h-full max-w-full rounded-lg object-contain shadow-[0_24px_55px_-18px_rgba(0,0,0,0.85)] ring-1 ring-white/15"
                      />
                    </div>
                  </template>

                  <!-- Text-Only Memory Card -->
                  <div
                    v-else
                    class="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br px-8 pt-16 pb-36 text-center"
                    :class="getNoteBackdropClass(idx)"
                  >
                    <span
                      class="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-indigo-200 ring-1 ring-white/15"
                    >
                      <Scan class="h-6 w-6" />
                    </span>
                    <p class="max-w-xs font-display text-xl font-extrabold leading-snug text-white">
                      {{ entry.memory.title }}
                    </p>
                    <p
                      v-if="entry.memory.notes"
                      class="mt-3 line-clamp-5 max-w-xs text-sm leading-relaxed text-indigo-100/85"
                    >
                      {{ entry.memory.notes }}
                    </p>
                  </div>
                </template>
              </div>

              <!-- Soft Top & Bottom Gradient Scrims -->
              <div
                aria-hidden="true"
                class="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/85 via-slate-950/35 to-transparent"
              />
              <div
                aria-hidden="true"
                class="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent"
              />

              <!-- TOP BAR: Space Pill + Storage / Shared Attribution Badge -->
              <div class="relative z-10 flex items-center justify-between gap-2 px-4 pt-6">
                <span
                  class="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-xs font-bold text-white backdrop-blur-md ring-1 ring-white/15"
                >
                  {{ entry.memory.category }}
                </span>

                <!-- Shared with Me Badge -->
                <span
                  v-if="entry.kind === 'incoming'"
                  class="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/35 px-3 py-1 text-[11px] font-bold text-indigo-100 backdrop-blur-md ring-1 ring-indigo-300/50"
                >
                  <UserCheck class="h-3.5 w-3.5 text-indigo-200" />
                  <span>From {{ entry.sharedByName }}</span>
                </span>

                <!-- Shared by You Badge -->
                <button
                  v-else-if="entry.kind === 'outgoing'"
                  type="button"
                  class="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-500/30 px-3 py-1 text-[11px] font-bold text-emerald-100 backdrop-blur-md ring-1 ring-emerald-400/50 hover:bg-emerald-500/45"
                  @click.stop="sharingMemory = entry.memory"
                >
                  <Users class="h-3.5 w-3.5 text-emerald-200" />
                  <span>Shared with {{ entry.recipients?.length ?? 0 }}</span>
                </button>

                <!-- My Vault Storage Badge -->
                <button
                  v-else
                  type="button"
                  :title="
                    isMemoryCloudSynced(entry.memory)
                      ? 'Backed up in Cloud Sync & saved locally'
                      : 'Saved on this device only — tap to enable Cloud Sync'
                  "
                  class="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold backdrop-blur-md transition-all"
                  :class="
                    isMemoryCloudSynced(entry.memory)
                      ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/50'
                      : 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50 hover:bg-amber-500/35'
                  "
                  @click.stop="
                    !isMemoryCloudSynced(entry.memory) && isOfflineMode
                      ? toggleOfflineMode()
                      : undefined
                  "
                >
                  <span
                    class="h-1.5 w-1.5 rounded-full"
                    :class="isMemoryCloudSynced(entry.memory) ? 'bg-emerald-400' : 'bg-amber-400'"
                  />
                  <Cloud
                    v-if="isMemoryCloudSynced(entry.memory)"
                    class="h-3.5 w-3.5 text-emerald-300"
                  />
                  <WifiOff v-else class="h-3.5 w-3.5 text-amber-300" />
                  <span>{{
                    isMemoryCloudSynced(entry.memory) ? 'Cloud Synced' : 'Local Only'
                  }}</span>
                </button>
              </div>

              <!-- BOTTOM OVERLAY + FLOATING ACTION RAIL -->
              <div class="relative z-10 flex items-end justify-between gap-3 px-4 pb-5">
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span
                      v-if="entry.memory.price"
                      class="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2 py-0.5 text-xs font-extrabold text-slate-950 shadow-xs"
                    >
                      <component
                        :is="getDetailBadgeIcon(entry.memory.price, entry.memory.detailKind)"
                        class="h-3 w-3 text-brand-indigo"
                      />
                      <span>{{ entry.memory.price }}</span>
                    </span>
                    <span
                      v-if="entry.memory.location"
                      class="inline-flex items-center gap-1 rounded-lg bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-slate-100 backdrop-blur-sm ring-1 ring-white/10"
                    >
                      <MapPin class="h-3 w-3 text-indigo-300" />
                      <span class="max-w-[140px] truncate">{{ entry.memory.location }}</span>
                    </span>
                    <span
                      class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300"
                    >
                      <Calendar class="h-3 w-3" />
                      {{ entry.kind === 'incoming' ? entry.sharedAgo : entry.memory.savedAgo }}
                    </span>
                  </div>

                  <h2 class="font-display mt-2 text-lg font-extrabold leading-tight text-white">
                    {{ entry.memory.title }}
                  </h2>

                  <p
                    v-if="entry.kind === 'incoming' && entry.shareNote"
                    class="mt-1 inline-block rounded-lg bg-indigo-500/25 px-2.5 py-1 text-xs font-medium text-indigo-100 ring-1 ring-indigo-300/30"
                  >
                    "{{ entry.shareNote }}"
                  </p>
                  <p
                    v-else-if="entry.memory.notes"
                    class="mt-1 cursor-pointer text-xs leading-relaxed text-slate-200/90"
                    :class="expandedNotesId === entry.memory.id ? '' : 'line-clamp-2'"
                    @click.stop="
                      expandedNotesId = expandedNotesId === entry.memory.id ? null : entry.memory.id
                    "
                  >
                    {{ entry.memory.notes }}
                  </p>

                  <div v-if="entry.memory.tags.length > 0" class="mt-2.5 flex flex-wrap gap-1.5">
                    <span
                      v-for="tag in entry.memory.tags.slice(0, 4)"
                      :key="tag"
                      class="inline-flex items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-indigo-100 backdrop-blur-sm"
                    >
                      <Tag class="h-2.5 w-2.5" />
                      #{{ tag }}
                    </span>
                  </div>
                </div>

                <!-- Right Vertical Action Rail (Owner actions hidden on Shared with Me) -->
                <div
                  v-if="entry.kind !== 'incoming'"
                  class="flex shrink-0 flex-col items-center gap-2.5 pb-0.5 md:gap-3"
                >
                  <button
                    type="button"
                    class="flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-semibold transition-transform hover:scale-105 md:gap-1"
                    :class="
                      isMemoryCloudSynced(entry.memory) ? 'text-emerald-200' : 'text-white/75'
                    "
                    aria-label="Share memory"
                    @click.stop="sharingMemory = entry.memory"
                  >
                    <span
                      class="flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md ring-1 md:h-10 md:w-10"
                      :class="
                        entry.kind === 'outgoing'
                          ? 'bg-emerald-500/35 ring-emerald-400/60 hover:bg-emerald-500/50'
                          : 'bg-black/45 ring-white/20 hover:bg-white/20'
                      "
                    >
                      <Share2 class="h-3.5 w-3.5 md:h-4 md:w-4" />
                    </span>
                    <span>Share</span>
                  </button>

                  <button
                    type="button"
                    class="flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-semibold text-white/90 transition-transform hover:scale-105 md:gap-1"
                    aria-label="Edit memory"
                    @click.stop="editingMemory = entry.memory"
                  >
                    <span
                      class="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 backdrop-blur-md ring-1 ring-white/20 hover:bg-white/20 md:h-10 md:w-10"
                    >
                      <Pencil class="h-3.5 w-3.5 md:h-4 md:w-4" />
                    </span>
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    class="flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-semibold text-white/90 transition-transform hover:scale-105 md:gap-1"
                    aria-label="Add new memory"
                    @click.stop="openCaptureModal"
                  >
                    <span
                      class="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-deep to-brand-purple shadow-md ring-1 ring-white/25 md:h-10 md:w-10"
                    >
                      <Plus class="h-4 w-4 md:h-4.5 md:w-4.5" />
                    </span>
                    <span>Capture</span>
                  </button>

                  <button
                    type="button"
                    class="flex cursor-pointer flex-col items-center gap-0.5 text-[10px] font-semibold text-rose-200 transition-transform hover:scale-105 md:gap-1"
                    aria-label="Delete memory"
                    @click.stop="deletingMemory = entry.memory"
                  >
                    <span
                      class="flex h-9 w-9 items-center justify-center rounded-full bg-rose-500/25 backdrop-blur-md ring-1 ring-rose-400/35 hover:bg-rose-500/40 md:h-10 md:w-10"
                    >
                      <Trash2 class="h-3.5 w-3.5 md:h-4 md:w-4" />
                    </span>
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>

      <!-- Center Vertical Arrow Controls (Always to the right of the reel on md+) -->
      <div class="hidden shrink-0 flex-col items-center justify-center gap-3 md:flex">
        <button
          type="button"
          :disabled="activeIndex <= 0"
          aria-label="Previous memory"
          class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-indigo hover:text-brand-deep disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:translate-y-0"
          @click="goToIndex(activeIndex - 1)"
        >
          <ChevronUp class="h-5 w-5" />
        </button>

        <span class="text-xs font-extrabold tabular-nums text-slate-500">
          {{ activeIndex + 1 }} / {{ filteredMemories.length }}
        </span>

        <button
          type="button"
          :disabled="activeIndex >= filteredMemories.length - 1"
          aria-label="Next memory"
          class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition-all hover:translate-y-0.5 hover:border-brand-indigo hover:text-brand-deep disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:translate-y-0"
          @click="goToIndex(activeIndex + 1)"
        >
          <ChevronDown class="h-5 w-5" />
        </button>
      </div>

      <!-- Right Companion Details & Queue Panel (Always on the right side on md+) -->
      <aside v-if="activeMemory" class="hidden min-w-0 flex-col gap-3.5 md:flex">
        <!-- Active Memory Details Card -->
        <div class="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-2xs">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Storage Status
            </span>
            <span
              class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
              :class="
                isMemoryCloudSynced(activeMemory)
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              "
            >
              <Cloud v-if="isMemoryCloudSynced(activeMemory)" class="h-3 w-3" />
              <HardDrive v-else class="h-3 w-3" />
              {{ isMemoryCloudSynced(activeMemory) ? 'Cloud Synced' : 'Local Only' }}
            </span>
          </div>

          <p class="mt-3 text-xs font-bold text-slate-900">{{ activeMemory.title }}</p>
          <p class="mt-1 text-xs leading-relaxed text-slate-500">
            {{ activeMemory.notes || 'No extra notes added for this memory.' }}
          </p>

          <div
            v-if="activeMemory.ocrText"
            class="mt-3 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5"
          >
            <p
              class="flex items-center gap-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase"
            >
              <FileText class="h-3 w-3 text-brand-indigo" />
              Extracted Text
            </p>
            <p class="mt-1 line-clamp-3 text-[11px] text-slate-600">
              {{ activeMemory.ocrText }}
            </p>
          </div>

          <!-- Active Shared Context (Shared with Me / Shared by You) -->
          <div
            v-if="activeEntry?.kind === 'incoming'"
            class="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3"
          >
            <p class="text-[10px] font-bold tracking-wider text-brand-deep uppercase">
              Shared by {{ activeEntry.sharedByName }}
            </p>
            <p class="text-[11px] text-slate-500">{{ activeEntry.sharedByEmail }}</p>
            <p v-if="activeEntry.shareNote" class="mt-1.5 text-xs font-medium text-slate-700">
              "{{ activeEntry.shareNote }}"
            </p>
          </div>

          <div
            v-else-if="activeEntry?.kind === 'outgoing' && activeEntry.recipients"
            class="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3"
          >
            <div class="flex items-center justify-between gap-2">
              <p class="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
                Shared with {{ activeEntry.recipients.length }}
              </p>
              <button
                type="button"
                class="cursor-pointer text-[11px] font-bold text-brand-indigo hover:text-brand-deep"
                @click="sharingMemory = activeMemory"
              >
                Manage
              </button>
            </div>
            <div class="mt-1.5 flex flex-wrap gap-1.5">
              <span
                v-for="rec in activeEntry.recipients"
                :key="rec.userId"
                class="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-emerald-200/80"
              >
                {{ rec.displayName }}
              </span>
            </div>
          </div>

          <div
            class="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500"
          >
            <span
              >Source: <strong class="text-slate-700">{{ activeMemory.source }}</strong></span
            >
            <span>{{ activeMemory.savedAgo }}</span>
          </div>
        </div>

        <!-- Up Next / Previous Quick Jump Cards -->
        <div class="space-y-2">
          <button
            v-if="prevMemory"
            type="button"
            class="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-2.5 text-left transition-all hover:border-indigo-200 hover:bg-white"
            @click="goToIndex(activeIndex - 1)"
          >
            <img
              v-if="prevMemory.image"
              :src="prevMemory.image"
              :alt="prevMemory.title"
              class="h-10 w-10 shrink-0 rounded-xl object-cover"
            />
            <span
              v-else
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"
            >
              <Scan class="h-4 w-4" />
            </span>
            <div class="min-w-0 flex-1">
              <span class="block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Previous
              </span>
              <p class="truncate text-xs font-bold text-slate-800">{{ prevMemory.title }}</p>
            </div>
            <ChevronUp class="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          <button
            v-if="nextMemory"
            type="button"
            class="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-indigo-200/70 bg-white p-2.5 text-left shadow-2xs transition-all hover:border-brand-indigo"
            @click="goToIndex(activeIndex + 1)"
          >
            <img
              v-if="nextMemory.image"
              :src="nextMemory.image"
              :alt="nextMemory.title"
              class="h-10 w-10 shrink-0 rounded-xl object-cover"
            />
            <span
              v-else
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-brand-indigo"
            >
              <Scan class="h-4 w-4" />
            </span>
            <div class="min-w-0 flex-1">
              <span class="block text-[10px] font-bold tracking-wider text-brand-indigo uppercase">
                Up Next
              </span>
              <p class="truncate text-xs font-bold text-slate-900">{{ nextMemory.title }}</p>
            </div>
            <ChevronDown class="h-4 w-4 shrink-0 text-brand-indigo" />
          </button>
        </div>

        <p class="text-center text-[11px] text-slate-400">
          Scroll wheel, click arrows, or press ↑ / ↓
        </p>
      </aside>
    </div>

    <!-- Edit Memory Modal -->
    <EditMemoryModal
      :open="Boolean(editingMemory)"
      :memory="editingMemory"
      :spaces="spaces"
      @close="editingMemory = null"
      @save="handleSaveEdit"
    />

    <!-- Share Cloud Memory Modal -->
    <ShareMemoryModal
      :open="Boolean(sharingMemory)"
      :memory="sharingMemory"
      @close="sharingMemory = null"
      @updated="fetchSharedFeeds"
    />

    <!-- Delete Confirmation & Space Filter Selection Modals -->
    <Teleport to="body">
      <!-- Space & Storage Filter Selection Modal -->
      <div
        v-if="isSpaceFilterModalOpen"
        class="fixed inset-0 z-[95] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Filter Memory Feed"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="isSpaceFilterModalOpen = false"
        />
        <div
          class="relative z-10 flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        >
          <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 class="font-display text-base font-extrabold text-slate-950">
                Filter Memory Feed
              </h2>
              <p class="text-xs text-slate-500">
                Choose a Vault Space or storage filter ({{ spaces.length }} spaces)
              </p>
            </div>
            <button
              type="button"
              aria-label="Close filter modal"
              class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              @click="isSpaceFilterModalOpen = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <!-- Search Spaces Input -->
          <div class="border-b border-slate-100 px-5 py-3">
            <div class="relative">
              <Search
                class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                v-model="spaceFilterSearch"
                type="text"
                placeholder="Search vault spaces..."
                class="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
            </div>

            <!-- Quick Storage Filter inside Modal -->
            <div class="mt-2.5 flex items-center gap-1.5">
              <button
                type="button"
                class="flex-1 cursor-pointer rounded-lg py-1.5 text-[11px] font-bold transition-colors"
                :class="
                  storageFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                "
                @click="storageFilter = 'all'"
              >
                All ({{ memories.length }})
              </button>
              <button
                type="button"
                class="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors"
                :class="
                  storageFilter === 'local'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-50 text-amber-700 hover:bg-amber-100/70'
                "
                @click="storageFilter = 'local'"
              >
                <HardDrive class="h-3 w-3" />
                Local ({{ localOnlyCount }})
              </button>
              <button
                type="button"
                class="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors"
                :class="
                  storageFilter === 'synced'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
                "
                @click="storageFilter = 'synced'"
              >
                <Cloud class="h-3 w-3" />
                Cloud ({{ syncedCount }})
              </button>
            </div>
          </div>

          <!-- Scrollable Space Selection List -->
          <div class="flex-1 space-y-1.5 overflow-y-auto px-5 py-3">
            <button
              type="button"
              class="flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition-colors"
              :class="
                selectedSpace === ''
                  ? 'bg-indigo-50 text-brand-deep ring-1 ring-indigo-200'
                  : 'text-slate-700 hover:bg-slate-50'
              "
              @click="selectSpaceFromModal('')"
            >
              <span>All Spaces</span>
              <span
                class="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-500 ring-1 ring-slate-200/80"
              >
                {{ memories.length }}
              </span>
            </button>

            <button
              v-for="space in filteredModalSpaces"
              :key="`modal-space-${space}`"
              type="button"
              class="flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-bold transition-colors"
              :class="
                selectedSpace === space
                  ? 'bg-indigo-50 text-brand-deep ring-1 ring-indigo-200'
                  : 'text-slate-700 hover:bg-slate-50'
              "
              @click="selectSpaceFromModal(space)"
            >
              <span class="truncate">{{ space }}</span>
              <span
                class="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-slate-500 ring-1 ring-slate-200/80"
              >
                {{ countMemoriesInSpace(space) }}
              </span>
            </button>

            <p
              v-if="filteredModalSpaces.length === 0"
              class="py-6 text-center text-xs text-slate-400"
            >
              No matching spaces found.
            </p>
          </div>
        </div>
      </div>

      <div
        v-if="deletingMemory"
        class="fixed inset-0 z-[95] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="deletingMemory = null"
        />
        <div
          class="relative z-10 w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
        >
          <h3 class="font-display text-lg font-extrabold text-slate-950">Delete Memory?</h3>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-500">
            Remove <strong class="text-slate-800">{{ deletingMemory.title }}</strong> from your
            Memory Vault? This cannot be undone.
          </p>
          <div class="mt-5 flex items-center justify-end gap-2">
            <BaseButton variant="secondary" size="sm" @click="deletingMemory = null">
              Cancel
            </BaseButton>
            <BaseButton
              variant="primary"
              size="sm"
              class="!bg-rose-600 !from-rose-600 !to-rose-600 hover:!bg-rose-700"
              @click="confirmDelete"
            >
              Delete
            </BaseButton>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
