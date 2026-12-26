<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Cloud,
  GalleryHorizontalEnd,
  HardDrive,
  Hash,
  LayoutGrid,
  MapPin,
  Pencil,
  Plus,
  Scan,
  Search,
  Share2,
  SlidersHorizontal,
  Trash2,
  Vault,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BasePagination from '@/components/ui/BasePagination.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import BaseTabs, { type BaseTabItem } from '@/components/ui/BaseTabs.vue'
import EditMemoryModal from '@/components/dashboard/EditMemoryModal.vue'
import ShareMemoryModal from '@/components/dashboard/ShareMemoryModal.vue'
import { useVaultStore, type DemoMemory, type TimeRangeFilter } from '@/composables/useVaultStore'
import { getDetailBadgeIcon, type MemoryDetailKind } from '@/utils/memoryDetails'

const route = useRoute()
const router = useRouter()
const {
  userName,
  isGuestMode,
  memories,
  spaces,
  filterMemories,
  updateMemory,
  deleteMemory,
  renameSpace,
  deleteSpace,
  openCaptureModal,
  openAddSpaceModal,
} = useVaultStore()

const viewMode = ref<string>('grid')
const timeRange = ref<TimeRangeFilter>('all')
const currentPage = ref(1)
const PAGE_SIZE = 6

const selectedMemoryId = ref<string | null>(null)
const slideIndex = ref(0)
const slideCardRefs = ref<Array<HTMLElement | null>>([])
const inspectorRef = ref<HTMLElement | null>(null)

// CRUD Modal States
const editingMemory = ref<DemoMemory | null>(null)
const sharingMemory = ref<DemoMemory | null>(null)
const deletingMemory = ref<DemoMemory | null>(null)

// Vault Space CRUD Modal States
const renamingSpace = ref<string | null>(null)
const renameSpaceDraft = ref('')
const deletingSpace = ref<string | null>(null)
const isManageSpacesOpen = ref(false)
const manageSpacesQuery = ref('')

const MAX_INLINE_SPACES = 5

// Keep the inline strip strictly compact (never wraps into giant multi-row walls)
const visibleInlineSpaces = computed(() => {
  const list = spaces.value.slice(0, MAX_INLINE_SPACES)
  if (
    activeSpace.value &&
    !list.some((s) => s.toLowerCase() === activeSpace.value.toLowerCase()) &&
    spaces.value.some((s) => s.toLowerCase() === activeSpace.value.toLowerCase())
  ) {
    return [...list.slice(0, MAX_INLINE_SPACES - 1), activeSpace.value]
  }
  return list
})

const overflowSpacesCount = computed(() =>
  Math.max(0, spaces.value.length - visibleInlineSpaces.value.length),
)

const filteredManageSpaces = computed(() => {
  const q = manageSpacesQuery.value.trim().toLowerCase()
  if (!q) return spaces.value
  return spaces.value.filter((s) => s.toLowerCase().includes(q))
})

function openRenameSpace(spaceName: string) {
  renamingSpace.value = spaceName
  renameSpaceDraft.value = spaceName
}

function confirmRenameSpaceModal() {
  if (!renamingSpace.value) return
  const oldName = renamingSpace.value
  const nextName = renameSpaceDraft.value.trim()
  if (!nextName || nextName.toLowerCase() === oldName.toLowerCase()) {
    renamingSpace.value = null
    return
  }
  renameSpace(oldName, nextName)
  renamingSpace.value = null
  if (activeSpace.value.toLowerCase() === oldName.toLowerCase()) {
    router.replace(`/dashboard/space/${encodeURIComponent(nextName)}`)
  }
}

function confirmDeleteSpaceModal() {
  if (!deletingSpace.value) return
  const target = deletingSpace.value
  deleteSpace(target)
  deletingSpace.value = null
  if (activeSpace.value.toLowerCase() === target.toLowerCase()) {
    router.replace('/dashboard/library')
  }
}

function countMemoriesInSpace(spaceName: string) {
  return memories.value.filter((m) => m.category.toLowerCase() === spaceName.toLowerCase()).length
}

const viewTabs: BaseTabItem[] = [
  { id: 'grid', label: 'Grid', icon: LayoutGrid },
  { id: 'slides', label: 'Slides', icon: GalleryHorizontalEnd },
  { id: 'feed', label: 'Feed', icon: Clapperboard },
  { id: 'vault-board', label: 'Vault Board', icon: Vault },
]

function handleViewTabChange(tabId: string) {
  if (tabId === 'vault-board') {
    router.push('/dashboard/vault-board')
    return
  }
  if (tabId === 'feed') {
    router.push('/dashboard')
    return
  }
  viewMode.value = tabId
}

const timeOptions: BaseSelectOption[] = [
  { value: 'all', label: 'Any Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
]

const activeSpace = computed(() =>
  typeof route.params.space === 'string' ? decodeURIComponent(route.params.space) : '',
)

const spaceOptions = computed<BaseSelectOption[]>(() => [
  { value: '', label: `All Spaces (${memories.value.length})` },
  ...spaces.value.map((s) => ({ value: s, label: s })),
])

function handleSpaceChange(val: string) {
  if (!val) {
    router.push('/dashboard/library')
  } else {
    router.push(`/dashboard/space/${encodeURIComponent(val)}`)
  }
}

// Sorted newest first by useVaultStore.filterMemories
const visibleMemories = computed(() => filterMemories(activeSpace.value || null, timeRange.value))

// Global newest memory ID across the filtered list (always highlighted)
const newestMemoryId = computed(() => visibleMemories.value[0]?.id ?? null)

const paginatedMemories = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return visibleMemories.value.slice(start, start + PAGE_SIZE)
})

const selectedMemory = computed<DemoMemory | null>(() => {
  if (paginatedMemories.value.length === 0) return null
  return (
    paginatedMemories.value.find((m) => m.id === selectedMemoryId.value) ??
    paginatedMemories.value[0] ??
    null
  )
})

// Organic scattered positions & natural tilts on plain white board
const scatterSlots = [
  { left: '6%', top: '8%', rotate: '-2.5deg' },
  { left: '46%', top: '6%', rotate: '2deg' },
  { left: '12%', top: '50%', rotate: '2deg' },
  { left: '52%', top: '48%', rotate: '-2deg' },
  { left: '28%', top: '27%', rotate: '-1deg' },
  { left: '67%', top: '26%', rotate: '2.5deg' },
]

const scatteredItems = computed(() =>
  paginatedMemories.value.map((mem, idx) => ({
    memory: mem,
    slot: scatterSlots[idx % scatterSlots.length]!,
  })),
)

// Card Slides helpers
function getSlideOffset(index: number) {
  const total = visibleMemories.value.length
  if (total <= 1) return 0
  const diff = (index - slideIndex.value + total) % total
  if (diff === 0) return 0
  if (diff === 1) return 1
  if (diff === total - 1) return -1
  return 2
}

function goSlide(index: number) {
  const total = visibleMemories.value.length
  if (total === 0) return
  slideIndex.value = ((index % total) + total) % total
  const mem = visibleMemories.value[slideIndex.value]
  if (mem) selectedMemoryId.value = mem.id
}

function animateSlides(immediate = false) {
  if (viewMode.value !== 'slides') return
  const isCompact = typeof window !== 'undefined' && window.innerWidth < 768
  const spreadX = isCompact ? 210 : 320

  slideCardRefs.value.forEach((el, index) => {
    if (!el) return
    const offset = getSlideOffset(index)
    const target =
      offset === 0
        ? { x: 0, scale: 1, opacity: 1 }
        : offset === -1
          ? { x: -spreadX, scale: 0.85, opacity: 0.5 }
          : offset === 1
            ? { x: spreadX, scale: 0.85, opacity: 0.5 }
            : { x: 0, scale: 0.72, opacity: 0 }

    el.style.zIndex = offset === 0 ? '30' : offset === -1 || offset === 1 ? '20' : '10'
    el.style.pointerEvents = offset === 2 ? 'none' : 'auto'

    animate(el, target, {
      duration: immediate ? 0 : 0.48,
      ease: [0.22, 1, 0.36, 1],
    })
  })
}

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
  const deletedId = deletingMemory.value.id
  deleteMemory(deletedId)
  deletingMemory.value = null

  if (selectedMemoryId.value === deletedId) {
    selectedMemoryId.value = visibleMemories.value[0]?.id ?? null
  }
  const maxPage = Math.max(1, Math.ceil(visibleMemories.value.length / PAGE_SIZE))
  if (currentPage.value > maxPage) {
    currentPage.value = maxPage
  }
}

watch([activeSpace, timeRange], () => {
  currentPage.value = 1
  selectedMemoryId.value = visibleMemories.value[0]?.id ?? null
})

watch(newestMemoryId, (newId) => {
  if (newId && currentPage.value === 1) {
    selectedMemoryId.value = newId
  }
})

watch(selectedMemoryId, async () => {
  await nextTick()
  if (inspectorRef.value) {
    animate(
      inspectorRef.value,
      { opacity: [0.55, 1], y: [8, 0] },
      { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
    )
  }
})

watch([viewMode, slideIndex, visibleMemories], async () => {
  if (slideIndex.value >= visibleMemories.value.length) {
    slideIndex.value = 0
  }
  await nextTick()
  if (viewMode.value === 'slides') {
    animateSlides(false)
  }
})

function handleResize() {
  if (viewMode.value === 'slides') animateSlides(true)
}

onMounted(() => {
  if (newestMemoryId.value) {
    selectedMemoryId.value = newestMemoryId.value
  }
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <div class="mx-auto w-full max-w-[1480px]">
    <!-- Minimal Header + Global Tabs + Global Selects -->
    <div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <h1
              class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl"
            >
              {{ activeSpace || `${userName}'s Vault` }}
            </h1>
            <template v-if="activeSpace">
              <button
                type="button"
                title="Rename this Vault Space"
                aria-label="Rename this Vault Space"
                class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 transition-colors hover:border-brand-indigo/40 hover:bg-indigo-50 hover:text-brand-deep"
                @click="openRenameSpace(activeSpace)"
              >
                <Pencil class="h-3.5 w-3.5" />
              </button>
              <button
                v-if="spaces.length > 1"
                type="button"
                title="Delete this Vault Space"
                aria-label="Delete this Vault Space"
                class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                @click="deletingSpace = activeSpace"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </template>
          </div>

          <!-- Quick Capture button on mobile & md (when sidebar is hidden in drawer) -->
          <BaseButton
            data-tour="mobile-quick-capture"
            variant="primary"
            size="sm"
            sheen
            class="lg:hidden"
            @click="openCaptureModal"
          >
            <Scan class="relative h-3.5 w-3.5" />
            <span class="relative">Quick Capture</span>
          </BaseButton>
        </div>

        <div data-tour="library-views" class="mt-4">
          <BaseTabs
            :model-value="viewMode"
            :tabs="viewTabs"
            @update:model-value="handleViewTabChange"
          />
        </div>
      </div>

      <!-- Timeframe (defaults to Any Time) + Vault Space + Compile Book -->
      <div class="flex flex-wrap items-end gap-3">
        <div
          data-tour="library-filters"
          class="grid w-full grid-cols-2 gap-4 sm:w-auto sm:min-w-[320px]"
        >
          <BaseSelect
            id="vault-time-filter"
            :model-value="timeRange"
            :options="timeOptions"
            label="Timeframe"
            :icon="Calendar"
            @update:model-value="(val) => (timeRange = val as TimeRangeFilter)"
          />
          <BaseSelect
            id="vault-space-filter"
            :model-value="activeSpace"
            :options="spaceOptions"
            label="Vault Space"
            :icon="Hash"
            @update:model-value="handleSpaceChange"
          />
        </div>

        <BaseButton
          variant="secondary"
          size="sm"
          title="Add a new Vault Space"
          @click="openAddSpaceModal"
        >
          <Plus class="h-3.5 w-3.5 text-brand-indigo" />
          <span>New Vault</span>
        </BaseButton>

        <BaseButton
          variant="secondary"
          size="sm"
          title="Compile this vault as an editable book"
          @click="
            router.push(
              activeSpace
                ? `/dashboard/book/${encodeURIComponent(activeSpace)}`
                : '/dashboard/book',
            )
          "
        >
          <BookOpen class="h-3.5 w-3.5 text-brand-indigo" />
          <span>Compile Book</span>
        </BaseButton>
      </div>
    </div>

    <!-- Compact Single-Row Vault Spaces Strip (shown once at least 1 Vault Space exists) -->
    <div v-if="spaces.length > 0" class="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all"
        :class="
          !activeSpace
            ? 'border-brand-indigo bg-indigo-50 text-brand-deep shadow-2xs'
            : 'border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
        "
        @click="handleSpaceChange('')"
      >
        <span>All Spaces</span>
        <span class="rounded-full bg-white/90 px-1.5 py-0.2 text-[10px] font-bold text-slate-500">
          {{ memories.length }}
        </span>
      </button>

      <div
        v-for="space in visibleInlineSpaces"
        :key="space"
        class="group inline-flex shrink-0 items-center gap-1 rounded-full border py-1 pr-1.5 pl-3 text-xs font-semibold transition-all"
        :class="
          activeSpace.toLowerCase() === space.toLowerCase()
            ? 'border-brand-indigo bg-indigo-50 text-brand-deep shadow-2xs'
            : 'border-slate-200/80 bg-white text-slate-700 hover:border-brand-indigo/35'
        "
      >
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 pr-1"
          @click="handleSpaceChange(space)"
        >
          <Hash class="h-3 w-3 shrink-0 text-brand-indigo" />
          <span class="max-w-[120px] truncate">{{ space }}</span>
          <span class="rounded-full bg-slate-100 px-1.5 text-[10px] font-bold text-slate-500">
            {{ countMemoriesInSpace(space) }}
          </span>
        </button>

        <button
          type="button"
          :title="`Rename #${space}`"
          :aria-label="`Rename ${space}`"
          class="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-indigo-100 hover:text-brand-deep"
          @click.stop="openRenameSpace(space)"
        >
          <Pencil class="h-2.5 w-2.5" />
        </button>

        <button
          v-if="spaces.length > 1"
          type="button"
          :title="`Delete #${space}`"
          :aria-label="`Delete ${space}`"
          class="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-rose-100 hover:text-rose-600"
          @click.stop="deletingSpace = space"
        >
          <Trash2 class="h-2.5 w-2.5" />
        </button>
      </div>

      <!-- Overflow / Manage All Vaults Trigger -->
      <button
        type="button"
        class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-slate-300 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-600 transition-colors hover:border-brand-indigo hover:bg-indigo-50/60 hover:text-brand-deep"
        @click="isManageSpacesOpen = true"
      >
        <SlidersHorizontal class="h-3 w-3 text-brand-indigo" />
        <span v-if="overflowSpacesCount > 0">+{{ overflowSpacesCount }} more</span>
        <span v-else>Manage All ({{ spaces.length }})</span>
      </button>
    </div>

    <!-- Empty State -->
    <div
      v-if="visibleMemories.length === 0"
      class="mt-8 rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center"
    >
      <LayoutGrid class="mx-auto h-7 w-7 text-slate-300" />
      <p class="mt-3 text-sm font-bold text-slate-700">No memories found</p>
    </div>

    <!-- ==================== VIEW 1: PLAIN WHITE SCATTERED BOARD ==================== -->
    <template v-else-if="viewMode === 'scattered'">
      <div class="mt-7 grid gap-6 lg:grid-cols-12">
        <!-- Plain White Scattered Photo Board -->
        <div
          class="relative min-h-[440px] overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_-22px_rgba(15,23,42,0.12)] sm:min-h-[480px] lg:col-span-8"
        >
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:24px_24px] opacity-65"
          />

          <div class="relative z-10 grid grid-cols-2 gap-3.5 sm:block sm:h-[430px]">
            <button
              v-for="(item, idx) in scatteredItems"
              :key="item.memory.id"
              :data-tour="idx === 0 ? 'memory-card' : undefined"
              type="button"
              class="group relative w-full cursor-pointer overflow-hidden rounded-2xl border bg-white p-2 text-left transition-all duration-300 sm:absolute sm:w-[198px]"
              :style="{
                left: item.slot.left,
                top: item.slot.top,
                transform:
                  selectedMemory?.id === item.memory.id
                    ? 'rotate(0deg) scale(1.04)'
                    : `rotate(${item.slot.rotate})`,
              }"
              :class="
                selectedMemory?.id === item.memory.id
                  ? 'z-30 border-brand-indigo/55 shadow-[0_20px_42px_-16px_rgba(79,70,229,0.28)] ring-2 ring-brand-indigo/15'
                  : 'z-10 border-slate-200/90 shadow-[0_10px_24px_-14px_rgba(15,23,42,0.18)] hover:z-20 hover:scale-[1.03] hover:border-slate-300'
              "
              @click="selectedMemoryId = item.memory.id"
            >
              <div class="relative overflow-hidden rounded-xl bg-slate-100">
                <img
                  v-if="item.memory.image"
                  :src="item.memory.image"
                  :alt="item.memory.title"
                  class="aspect-[16/10] w-full object-cover"
                />
                <div
                  v-else
                  class="flex aspect-[16/10] w-full items-center justify-center bg-slate-50 text-brand-indigo"
                >
                  <Scan class="h-5 w-5" />
                </div>

                <!-- Newest Highlight Pill -->
                <span
                  v-if="item.memory.id === newestMemoryId"
                  class="absolute top-1.5 left-1.5 rounded-md bg-gradient-to-r from-brand-deep to-brand-purple px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs"
                >
                  Newest
                </span>

                <span
                  v-if="item.memory.price"
                  class="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-slate-900 shadow-xs"
                >
                  <component
                    :is="getDetailBadgeIcon(item.memory.price, item.memory.detailKind)"
                    class="h-2.5 w-2.5 text-brand-indigo"
                  />
                  <span>{{ item.memory.price }}</span>
                </span>
              </div>

              <div class="mt-2 px-0.5 pb-0.5">
                <p class="truncate text-xs font-bold text-slate-900">{{ item.memory.title }}</p>
                <p class="truncate text-[10px] font-medium text-slate-400">
                  {{ item.memory.category }} · {{ item.memory.savedAgo }}
                </p>
              </div>
            </button>
          </div>
        </div>

        <!-- Selected Card Inspector with CRUD Actions -->
        <div
          v-if="selectedMemory"
          ref="inspectorRef"
          class="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xs lg:col-span-4"
        >
          <div>
            <div class="relative overflow-hidden rounded-2xl bg-slate-100">
              <img
                v-if="selectedMemory.image"
                :src="selectedMemory.image"
                :alt="selectedMemory.title"
                class="aspect-[16/10] w-full object-cover"
              />
              <div
                v-else
                class="flex aspect-[16/10] w-full items-center justify-center bg-slate-50 text-brand-indigo"
              >
                <Scan class="h-7 w-7" />
              </div>

              <span
                v-if="selectedMemory.id === newestMemoryId"
                class="absolute top-2.5 left-2.5 rounded-md bg-gradient-to-r from-brand-deep to-brand-purple px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
              >
                Newest
              </span>
            </div>

            <div class="mt-4 flex items-center justify-between gap-2">
              <span
                class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep"
              >
                {{ selectedMemory.category }}
              </span>
              <span
                v-if="selectedMemory.price"
                class="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900"
              >
                <component
                  :is="getDetailBadgeIcon(selectedMemory.price, selectedMemory.detailKind)"
                  class="h-3.5 w-3.5 text-brand-indigo"
                />
                <span>{{ selectedMemory.price }}</span>
              </span>
              <span v-else class="text-xs text-slate-400">{{ selectedMemory.savedAgo }}</span>
            </div>

            <h2 class="font-display mt-2.5 text-lg font-extrabold text-slate-950">
              {{ selectedMemory.title }}
            </h2>
            <p class="mt-1.5 text-xs leading-relaxed text-slate-600">
              {{ selectedMemory.notes }}
            </p>

            <div class="mt-4 flex flex-wrap gap-1.5">
              <span
                v-if="selectedMemory.location"
                class="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700"
              >
                <MapPin class="h-3 w-3" />
                {{ selectedMemory.location }}
              </span>
              <span
                v-for="tag in selectedMemory.tags"
                :key="tag"
                class="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
              >
                #{{ tag }}
              </span>
            </div>
          </div>

          <!-- Edit & Delete CRUD Controls -->
          <div
            data-tour="library-crud"
            class="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5"
          >
            <span class="truncate text-[11px] font-medium text-slate-400">
              {{ selectedMemory.source }} · {{ selectedMemory.savedAgo }}
            </span>

            <div class="flex shrink-0 items-center gap-1.5">
              <BaseButton
                variant="icon"
                size="sm"
                aria-label="Edit memory"
                title="Edit memory"
                @click="editingMemory = selectedMemory"
              >
                <Pencil class="h-3.5 w-3.5" />
              </BaseButton>
              <BaseButton
                variant="icon"
                size="sm"
                aria-label="Delete memory"
                title="Delete memory"
                class="hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
                @click="deletingMemory = selectedMemory"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </BaseButton>
            </div>
          </div>
        </div>
      </div>

      <BasePagination
        v-model:current-page="currentPage"
        :total-items="visibleMemories.length"
        :page-size="PAGE_SIZE"
      />
    </template>

    <!-- ==================== VIEW 2: COVERFLOW CARD SLIDES ==================== -->
    <div v-else-if="viewMode === 'slides'" class="relative mt-7">
      <div
        class="relative mx-auto flex h-[435px] w-full items-center justify-center overflow-hidden sm:h-[455px]"
      >
        <article
          v-for="(mem, index) in visibleMemories"
          :key="mem.id"
          :data-tour="index === slideIndex ? 'memory-card' : undefined"
          :ref="(el) => (slideCardRefs[index] = el as HTMLElement | null)"
          class="absolute w-full max-w-[330px] cursor-pointer select-none rounded-3xl border bg-white p-4 transition-shadow duration-300 sm:max-w-[420px]"
          :class="
            slideIndex === index
              ? 'border-brand-indigo/45 shadow-[0_24px_60px_-18px_rgba(79,70,229,0.28)] ring-1 ring-brand-indigo/15'
              : 'border-slate-200/90 shadow-md'
          "
          @click="goSlide(index)"
        >
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span
                v-if="mem.id === newestMemoryId"
                class="rounded-md bg-gradient-to-r from-brand-deep to-brand-purple px-2 py-0.5 text-[10px] font-bold text-white"
              >
                Newest
              </span>
              <span class="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-brand-deep">
                {{ mem.category }}
              </span>
            </div>

            <span
              v-if="mem.price"
              class="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800"
            >
              <component :is="getDetailBadgeIcon(mem.price, mem.detailKind)" class="h-3 w-3" />
              <span>{{ mem.price }}</span>
            </span>
            <span v-else class="text-xs font-medium text-slate-400">{{ mem.savedAgo }}</span>
          </div>

          <div class="relative mt-3 overflow-hidden rounded-2xl bg-slate-100">
            <img
              v-if="mem.image"
              :src="mem.image"
              :alt="mem.title"
              class="aspect-[16/9] w-full object-cover"
            />
            <div
              v-else
              class="flex aspect-[16/9] w-full items-center justify-center bg-slate-50 text-brand-indigo"
            >
              <Scan class="h-8 w-8" />
            </div>
          </div>

          <h3 class="font-display mt-3.5 text-lg font-extrabold text-slate-950">
            {{ mem.title }}
          </h3>
          <p class="mt-1 line-clamp-2 text-xs text-slate-600">
            {{ mem.notes }}
          </p>

          <div class="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
            <span class="text-[11px] font-medium text-slate-400">{{ mem.savedAgo }}</span>
            <div class="flex items-center gap-1.5">
              <BaseButton
                variant="icon"
                size="sm"
                aria-label="Edit memory"
                @click.stop="editingMemory = mem"
              >
                <Pencil class="h-3.5 w-3.5" />
              </BaseButton>
              <BaseButton
                variant="icon"
                size="sm"
                aria-label="Delete memory"
                class="hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
                @click.stop="deletingMemory = mem"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </BaseButton>
            </div>
          </div>
        </article>
      </div>

      <div class="mt-4 flex items-center justify-center gap-4">
        <BaseButton
          variant="icon"
          size="md"
          aria-label="Previous memory"
          @click="goSlide(slideIndex - 1)"
        >
          <ChevronLeft class="h-4.5 w-4.5" />
        </BaseButton>

        <div class="flex items-center gap-2">
          <button
            v-for="(mem, idx) in visibleMemories"
            :key="`dot-${mem.id}`"
            type="button"
            :aria-label="`Go to ${mem.title}`"
            class="h-2 cursor-pointer rounded-full transition-all duration-300"
            :class="
              slideIndex === idx
                ? 'w-7 bg-gradient-to-r from-brand-deep via-brand-blue to-brand-purple'
                : 'w-2 bg-slate-300 hover:bg-slate-400'
            "
            @click="goSlide(idx)"
          />
        </div>

        <BaseButton
          variant="icon"
          size="md"
          aria-label="Next memory"
          @click="goSlide(slideIndex + 1)"
        >
          <ChevronRight class="h-4.5 w-4.5" />
        </BaseButton>
      </div>
    </div>

    <!-- ==================== VIEW 3: CLEAN PAGINATED GRID ==================== -->
    <template v-else>
      <div class="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        <article
          v-for="(mem, idx) in paginatedMemories"
          :key="mem.id"
          :data-tour="idx === 0 ? 'memory-card' : undefined"
          class="group overflow-hidden rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          :class="
            mem.id === newestMemoryId
              ? 'border-brand-indigo/45 ring-1 ring-brand-indigo/15'
              : 'border-slate-200/90 hover:border-brand-indigo/35'
          "
        >
          <div v-if="mem.image" class="relative overflow-hidden bg-slate-100">
            <img
              :src="mem.image"
              :alt="mem.title"
              class="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <span
              v-if="mem.id === newestMemoryId"
              class="absolute top-2.5 left-2.5 rounded-md bg-gradient-to-r from-brand-deep to-brand-purple px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
            >
              Newest
            </span>
            <span
              v-if="mem.price"
              class="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2 py-0.5 text-xs font-bold text-slate-900 shadow-xs"
            >
              <component
                :is="getDetailBadgeIcon(mem.price, mem.detailKind)"
                class="h-3 w-3 text-brand-indigo"
              />
              <span>{{ mem.price }}</span>
            </span>
          </div>

          <div class="p-4">
            <div class="flex items-center justify-between gap-2">
              <span
                class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep"
              >
                {{ mem.category }}
              </span>
              <span class="text-[11px] font-medium text-slate-400">{{ mem.savedAgo }}</span>
            </div>

            <h3 class="font-display mt-2.5 text-base font-bold text-slate-950">
              {{ mem.title }}
            </h3>
            <p class="mt-1 line-clamp-2 text-xs text-slate-600">
              {{ mem.notes }}
            </p>

            <div
              class="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3"
            >
              <span
                class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                :class="
                  mem.isSynced && !isGuestMode
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                "
                :title="
                  mem.isSynced && !isGuestMode
                    ? 'Saved locally & synced to Cloud'
                    : 'Saved locally on this device only'
                "
              >
                <Cloud v-if="mem.isSynced && !isGuestMode" class="h-3 w-3" />
                <HardDrive v-else class="h-3 w-3" />
                <span>{{ mem.isSynced && !isGuestMode ? 'Cloud Synced' : 'Local Only' }}</span>
              </span>

              <div class="flex items-center gap-1.5">
                <BaseButton
                  variant="icon"
                  size="sm"
                  :title="
                    mem.isSynced && !isGuestMode ? 'Share Cloud Memory' : 'Sync to Cloud to Share'
                  "
                  aria-label="Share memory"
                  :class="
                    mem.shareToken ? '!border-emerald-200 !bg-emerald-50 !text-emerald-700' : ''
                  "
                  @click="sharingMemory = mem"
                >
                  <Share2 class="h-3.5 w-3.5" />
                </BaseButton>
                <BaseButton
                  variant="icon"
                  size="sm"
                  aria-label="Edit memory"
                  @click="editingMemory = mem"
                >
                  <Pencil class="h-3.5 w-3.5" />
                </BaseButton>
                <BaseButton
                  variant="icon"
                  size="sm"
                  aria-label="Delete memory"
                  class="hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
                  @click="deletingMemory = mem"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </BaseButton>
              </div>
            </div>
          </div>
        </article>
      </div>

      <BasePagination
        v-model:current-page="currentPage"
        :total-items="visibleMemories.length"
        :page-size="PAGE_SIZE"
      />
    </template>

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
    />

    <!-- Delete Confirmation Modal -->
    <Teleport to="body">
      <!-- Searchable Manage All Vault Spaces Modal (handles 50+ spaces cleanly) -->
      <div
        v-if="isManageSpacesOpen"
        class="fixed inset-0 z-[94] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="isManageSpacesOpen = false"
        />
        <div
          class="relative z-10 flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        >
          <div
            aria-hidden="true"
            class="mx-auto mt-3.5 h-1 w-12 shrink-0 rounded-full bg-slate-200/90"
          />

          <div
            class="flex items-center justify-between gap-3 border-b border-slate-100 px-6 pt-3 pb-4"
          >
            <div>
              <h2 class="font-display text-lg font-extrabold text-slate-950">
                All Vault Spaces ({{ spaces.length }})
              </h2>
              <p class="text-xs text-slate-500">Search, open, rename, or delete any Vault Space.</p>
            </div>
            <button
              type="button"
              aria-label="Close spaces manager"
              class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              @click="isManageSpacesOpen = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div class="flex items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-6 py-3">
            <div class="relative flex-1">
              <Search
                class="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              />
              <input
                v-model="manageSpacesQuery"
                type="text"
                placeholder="Search vault spaces..."
                class="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs font-medium text-slate-800 focus:border-brand-indigo focus:outline-none"
              />
            </div>
            <BaseButton
              variant="primary"
              size="sm"
              @click="
                () => {
                  isManageSpacesOpen = false
                  openAddSpaceModal()
                }
              "
            >
              <Plus class="h-3.5 w-3.5" />
              <span>New</span>
            </BaseButton>
          </div>

          <div class="flex-1 divide-y divide-slate-100 overflow-y-auto px-4 py-2">
            <div
              v-for="space in filteredManageSpaces"
              :key="`mgr-${space}`"
              class="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-slate-50"
            >
              <button
                type="button"
                class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                @click="
                  () => {
                    isManageSpacesOpen = false
                    handleSpaceChange(space)
                  }
                "
              >
                <span
                  class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-brand-indigo"
                >
                  <Hash class="h-3.5 w-3.5" />
                </span>
                <span class="truncate text-sm font-bold text-slate-900">{{ space }}</span>
                <span
                  class="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500"
                >
                  {{ countMemoriesInSpace(space) }}
                </span>
              </button>

              <div class="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  :title="`Rename #${space}`"
                  class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-brand-deep"
                  @click="openRenameSpace(space)"
                >
                  <Pencil class="h-3.5 w-3.5" />
                </button>
                <button
                  v-if="spaces.length > 1"
                  type="button"
                  :title="`Delete #${space}`"
                  class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                  @click="deletingSpace = space"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p
              v-if="filteredManageSpaces.length === 0"
              class="py-8 text-center text-xs font-medium text-slate-400"
            >
              No Vault Spaces match "{{ manageSpacesQuery }}".
            </p>
          </div>
        </div>
      </div>

      <div
        v-if="renamingSpace"
        class="fixed inset-0 z-[95] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" @click="renamingSpace = null" />
        <div
          class="relative z-10 w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
        >
          <div aria-hidden="true" class="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200/90" />
          <h2 class="font-display text-lg font-extrabold text-slate-950">Rename Vault Space</h2>
          <p class="mt-1 text-xs text-slate-500">
            All memories in <strong>#{{ renamingSpace }}</strong> will automatically move to the new
            name.
          </p>
          <form class="mt-4 space-y-4" @submit.prevent="confirmRenameSpaceModal">
            <input
              v-model="renameSpaceDraft"
              type="text"
              required
              maxlength="80"
              placeholder="New space name..."
              class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-indigo focus:outline-none focus:ring-2 focus:ring-brand-indigo/15"
            />
            <div class="flex justify-end gap-2">
              <BaseButton variant="secondary" size="sm" @click="renamingSpace = null">
                Cancel
              </BaseButton>
              <BaseButton
                type="submit"
                variant="primary"
                size="sm"
                :disabled="!renameSpaceDraft.trim()"
              >
                Save Name
              </BaseButton>
            </div>
          </form>
        </div>
      </div>

      <div
        v-if="deletingSpace"
        class="fixed inset-0 z-[95] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" @click="deletingSpace = null" />
        <div
          class="relative z-10 w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
        >
          <div aria-hidden="true" class="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200/90" />
          <h2 class="font-display text-lg font-extrabold text-slate-950">
            Delete #{{ deletingSpace }}?
          </h2>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-500">
            This removes the <strong>#{{ deletingSpace }}</strong> Vault Space. Any memories inside
            it will be safely moved to another space so nothing is lost.
          </p>
          <div class="mt-6 flex justify-end gap-2">
            <BaseButton variant="secondary" size="sm" @click="deletingSpace = null">
              Cancel
            </BaseButton>
            <BaseButton
              variant="primary"
              size="sm"
              class="!bg-rose-600 !bg-none hover:!bg-rose-700"
              @click="confirmDeleteSpaceModal"
            >
              Delete Vault
            </BaseButton>
          </div>
        </div>
      </div>

      <div
        v-if="deletingMemory"
        class="fixed inset-0 z-[94] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="deletingMemory = null"
        />
        <div
          class="relative z-10 w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
        >
          <div aria-hidden="true" class="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200/90" />
          <div
            class="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600"
          >
            <Trash2 class="h-5 w-5" />
          </div>
          <h2 class="font-display mt-3.5 text-lg font-extrabold text-slate-950">
            Delete this memory?
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            <strong class="text-slate-700">{{ deletingMemory.title }}</strong> will be removed from
            your Vault.
          </p>

          <div class="mt-6 grid grid-cols-2 gap-2.5">
            <BaseButton variant="secondary" size="md" full-width @click="deletingMemory = null">
              Cancel
            </BaseButton>
            <BaseButton
              variant="secondary"
              size="md"
              full-width
              class="!border-rose-200 !bg-rose-600 !text-white hover:!bg-rose-700"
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
