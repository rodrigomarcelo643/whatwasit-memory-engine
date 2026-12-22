<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowRightLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  GripVertical,
  Hash,
  Layers,
  MapPin,
  Pencil,
  Plus,
  Scan,
  Trash2,
  Vault,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import EditMemoryModal from '@/components/dashboard/EditMemoryModal.vue'
import { useVaultStore, type DemoMemory, type TimeRangeFilter } from '@/composables/useVaultStore'
import { getDetailBadgeIcon, type MemoryDetailKind } from '@/utils/memoryDetails'

const router = useRouter()
const {
  spaces,
  filterMemories,
  updateMemory,
  deleteMemory,
  renameSpace,
  deleteSpace,
  openCaptureModal,
  openAddSpaceModal,
} = useVaultStore()

const timeRange = ref<TimeRangeFilter>('all')
const spaceFilter = ref('')

const inspectedMemory = ref<DemoMemory | null>(null)
const editingMemory = ref<DemoMemory | null>(null)
const deletingMemory = ref<DemoMemory | null>(null)

// Vault Space CRUD Modals
const renamingSpace = ref<string | null>(null)
const renameSpaceDraft = ref('')
const deletingSpace = ref<string | null>(null)

function openRenameSpace(spaceName: string) {
  renamingSpace.value = spaceName
  renameSpaceDraft.value = spaceName
}

function confirmRenameSpaceModal() {
  if (!renamingSpace.value) return
  const oldName = renamingSpace.value
  const nextName = renameSpaceDraft.value.trim()
  if (nextName && nextName.toLowerCase() !== oldName.toLowerCase()) {
    renameSpace(oldName, nextName)
    if (spaceFilter.value.toLowerCase() === oldName.toLowerCase()) {
      spaceFilter.value = nextName
    }
  }
  renamingSpace.value = null
}

function confirmDeleteSpaceModal() {
  if (!deletingSpace.value) return
  const target = deletingSpace.value
  deleteSpace(target)
  if (spaceFilter.value.toLowerCase() === target.toLowerCase()) {
    spaceFilter.value = ''
  }
  deletingSpace.value = null
}

// Drag & Drop state for moving memories between Vault Spaces
const draggingMemoryId = ref<string | null>(null)
const dragOverSpace = ref<string | null>(null)
const moveToast = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

const timeOptions: BaseSelectOption[] = [
  { value: 'all', label: 'Any Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
]

const spaceOptions = computed<BaseSelectOption[]>(() => [
  { value: '', label: 'All Spaces' },
  ...spaces.value.map((s) => ({ value: s, label: s })),
])

const allFiltered = computed(() => filterMemories(spaceFilter.value || null, timeRange.value))
const newestMemoryId = computed(() => allFiltered.value[0]?.id ?? null)

const spaceAccents = [
  { badge: 'bg-blue-50 text-brand-deep border-blue-200/80', dot: 'bg-brand-blue', ring: 'border-blue-400 bg-blue-50/40' },
  { badge: 'bg-amber-50 text-amber-800 border-amber-200/80', dot: 'bg-amber-500', ring: 'border-amber-400 bg-amber-50/40' },
  { badge: 'bg-violet-50 text-violet-700 border-violet-200/80', dot: 'bg-brand-purple', ring: 'border-violet-400 bg-violet-50/40' },
  { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500', ring: 'border-emerald-400 bg-emerald-50/40' },
  { badge: 'bg-rose-50 text-rose-700 border-rose-200/80', dot: 'bg-rose-500', ring: 'border-rose-400 bg-rose-50/40' },
  { badge: 'bg-indigo-50 text-brand-indigo border-indigo-200/80', dot: 'bg-brand-indigo', ring: 'border-indigo-400 bg-indigo-50/40' },
]

// Show all active spaces (or filtered space) so users can drag & drop into any space — even empty ones
const spaceLanes = computed(() => {
  const laneNames = spaceFilter.value
    ? [spaceFilter.value]
    : Array.from(new Set([...spaces.value, ...allFiltered.value.map((m) => m.category)]))

  return laneNames.map((spaceName, idx) => ({
    spaceName,
    accent: spaceAccents[idx % spaceAccents.length]!,
    items: allFiltered.value.filter(
      (m) => m.category.toLowerCase() === spaceName.toLowerCase(),
    ),
  }))
})

function showMoveToast(message: string) {
  moveToast.value = message
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    moveToast.value = null
  }, 2600)
}

function onDragStart(mem: DemoMemory, event: DragEvent) {
  draggingMemoryId.value = mem.id
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', mem.id)
  }
}

function onDragEnd() {
  draggingMemoryId.value = null
  dragOverSpace.value = null
}

function onDragOverLane(spaceName: string, event: DragEvent) {
  event.preventDefault()
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move'
  }
  dragOverSpace.value = spaceName
}

function onDragLeaveLane(spaceName: string, event: DragEvent) {
  const currentTarget = event.currentTarget as HTMLElement | null
  const related = event.relatedTarget as Node | null
  if (currentTarget && related && currentTarget.contains(related)) return
  if (dragOverSpace.value === spaceName) {
    dragOverSpace.value = null
  }
}

function moveMemoryToSpace(mem: DemoMemory, targetSpace: string) {
  if (mem.category.toLowerCase() === targetSpace.toLowerCase()) return
  updateMemory(mem.id, {
    title: mem.title,
    category: targetSpace,
    price: mem.price,
    location: mem.location,
    notes: mem.notes,
    tags: mem.tags,
    image: mem.image,
  })
  if (inspectedMemory.value?.id === mem.id) {
    inspectedMemory.value = { ...mem, category: targetSpace }
  }
  showMoveToast(`Moved "${mem.title}" to #${targetSpace}`)
}

function onDropOnLane(targetSpace: string, event: DragEvent) {
  event.preventDefault()
  const memId = event.dataTransfer?.getData('text/plain') || draggingMemoryId.value
  dragOverSpace.value = null
  draggingMemoryId.value = null

  if (!memId) return
  const mem = allFiltered.value.find((m) => m.id === memId)
  if (!mem) return

  moveMemoryToSpace(mem, targetSpace)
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
  if (inspectedMemory.value?.id === payload.id) {
    inspectedMemory.value =
      allFiltered.value.find((m) => m.id === payload.id) ?? inspectedMemory.value
  }
  editingMemory.value = null
}

function confirmDelete() {
  if (!deletingMemory.value) return
  const id = deletingMemory.value.id
  deleteMemory(id)
  if (inspectedMemory.value?.id === id) inspectedMemory.value = null
  deletingMemory.value = null
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1440px]">
    <!-- Top Header & Controls -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="flex items-center gap-2 text-brand-indigo">
          <Vault class="h-4.5 w-4.5" />
          <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
            Vault Board
          </h1>
        </div>
        <p class="mt-1 text-xs font-medium text-slate-500">
          Drag any memory card into another Space to recategorize it instantly.
        </p>
      </div>

      <div class="flex flex-wrap items-end gap-4">
        <div data-tour="board-filters" class="grid w-full grid-cols-2 gap-4 sm:w-auto sm:min-w-[320px]">
          <BaseSelect
            id="board-time-filter"
            :model-value="timeRange"
            :options="timeOptions"
            label="Timeframe"
            :icon="Calendar"
            @update:model-value="(val) => (timeRange = val as TimeRangeFilter)"
          />
          <BaseSelect
            id="board-space-filter"
            v-model="spaceFilter"
            :options="spaceOptions"
            label="Vault Space"
            :icon="Hash"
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
          title="Compile board as an editable book"
          @click="
            router.push(
              spaceFilter ? `/dashboard/book/${encodeURIComponent(spaceFilter)}` : '/dashboard/book',
            )
          "
        >
          <BookOpen class="h-3.5 w-3.5 text-brand-indigo" />
          <span>Compile Book</span>
        </BaseButton>

        <BaseButton variant="primary" size="sm" sheen class="lg:hidden" @click="openCaptureModal">
          <Plus class="relative h-3.5 w-3.5" />
          <span class="relative">Capture</span>
        </BaseButton>
      </div>
    </div>

    <!-- Big Plain-White Responsive & Interactive Vault Board -->
    <div
      class="relative mt-6 min-h-[460px] rounded-3xl border border-slate-200/85 bg-white p-4 shadow-[0_14px_40px_-24px_rgba(15,23,42,0.12)] sm:p-6 xl:min-h-[560px] xl:overflow-x-auto xl:p-7"
    >
      <!-- Subtle pale dot canvas -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:24px_24px] opacity-55"
      />

      <!-- Compact Board Status Strip -->
      <div class="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div class="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
          <Layers class="h-3.5 w-3.5 text-brand-indigo" />
          <span>{{ allFiltered.length }} memories across {{ spaceLanes.length }} spaces</span>
        </div>
        <span class="hidden items-center gap-1.5 text-[11px] font-medium text-slate-400 xl:inline-flex">
          <GripVertical class="h-3.5 w-3.5" />
          <span>Drag cards between lanes or click a card to move</span>
        </span>
        <span class="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 xl:hidden">
          <ArrowRightLeft class="h-3.5 w-3.5" />
          <span>Tap any card to move spaces</span>
        </span>
      </div>

      <!-- Responsive Lanes: 1-col mobile, 2-col tablet, horizontal arrow-connected flow on xl desktop -->
      <div class="relative z-10 grid grid-cols-1 gap-4 md:grid-cols-2 xl:flex xl:flex-nowrap xl:items-start xl:gap-2 xl:pb-2">
        <template v-for="(lane, laneIdx) in spaceLanes" :key="lane.spaceName">
          <!-- Space Drop Lane -->
          <section
            :data-tour="laneIdx === 0 ? 'vault-board-lane' : undefined"
            class="flex w-full flex-col rounded-2xl border p-3.5 transition-all duration-200 xl:w-[286px] xl:shrink-0"
            :class="
              dragOverSpace === lane.spaceName
                ? `${lane.accent.ring} border-dashed shadow-md`
                : 'border-slate-200/75 bg-slate-50/60'
            "
            @dragover="onDragOverLane(lane.spaceName, $event)"
            @dragleave="onDragLeaveLane(lane.spaceName, $event)"
            @drop="onDropOnLane(lane.spaceName, $event)"
          >
            <!-- Space Header Pill -->
            <div
              class="flex items-center justify-between rounded-xl border px-3 py-2"
              :class="lane.accent.badge"
            >
              <span class="inline-flex items-center gap-2 text-xs font-extrabold">
                <span class="h-2 w-2 rounded-full" :class="lane.accent.dot" />
                {{ lane.spaceName }}
              </span>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  :title="`Compile #${lane.spaceName} as Book`"
                  :aria-label="`Compile ${lane.spaceName} as Book`"
                  class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/85 text-brand-indigo shadow-2xs transition-colors hover:bg-brand-indigo hover:text-white"
                  @click="router.push(`/dashboard/book/${encodeURIComponent(lane.spaceName)}`)"
                >
                  <BookOpen class="h-3 w-3" />
                </button>
                <button
                  type="button"
                  :title="`Rename #${lane.spaceName}`"
                  :aria-label="`Rename ${lane.spaceName}`"
                  class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/85 text-slate-600 shadow-2xs transition-colors hover:bg-indigo-600 hover:text-white"
                  @click="openRenameSpace(lane.spaceName)"
                >
                  <Pencil class="h-3 w-3" />
                </button>
                <button
                  v-if="spaces.length > 1"
                  type="button"
                  :title="`Delete #${lane.spaceName}`"
                  :aria-label="`Delete ${lane.spaceName}`"
                  class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg bg-white/85 text-slate-600 shadow-2xs transition-colors hover:bg-rose-600 hover:text-white"
                  @click="deletingSpace = lane.spaceName"
                >
                  <Trash2 class="h-3 w-3" />
                </button>
                <span class="ml-0.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-2xs">
                  {{ lane.items.length }}
                </span>
              </div>
            </div>

            <!-- Drop Hint Banner when dragging over this Space -->
            <div
              v-if="dragOverSpace === lane.spaceName"
              class="mt-2.5 rounded-xl border border-dashed border-brand-indigo/60 bg-indigo-50/80 px-3 py-2 text-center text-[11px] font-bold text-brand-deep"
            >
              Drop to move into #{{ lane.spaceName }}
            </div>

            <!-- Memory Cards Stack with Styled Curved Connectors -->
            <div v-if="lane.items.length > 0" class="mt-3 flex flex-col">
              <template v-for="(mem, itemIdx) in lane.items" :key="mem.id">
                <!-- Styled Organic Curved SVG Connector between Cards (not plain straight sticks) -->
                <div
                  v-if="itemIdx > 0"
                  aria-hidden="true"
                  class="flex items-center justify-center py-0.5"
                >
                  <svg viewBox="0 0 48 26" fill="none" class="h-6 w-12">
                    <defs>
                      <linearGradient :id="`cardFlow-${mem.id}`" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.55" />
                        <stop offset="100%" stop-color="#a855f7" stop-opacity="0.7" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 24 2 C 30 9, 18 15, 24 22"
                      :stroke="`url(#cardFlow-${mem.id})`"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-dasharray="3 3"
                    />
                    <path
                      d="M 20 19 L 24 23.5 L 28 19"
                      :stroke="`url(#cardFlow-${mem.id})`"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </div>

                <!-- Draggable Memory Card -->
                <article
                  draggable="true"
                  class="group relative cursor-grab overflow-hidden rounded-2xl border bg-white p-2.5 transition-all duration-200 active:cursor-grabbing"
                  :class="[
                    draggingMemoryId === mem.id
                      ? 'scale-[0.97] border-brand-indigo/50 opacity-50 shadow-none'
                      : mem.id === newestMemoryId
                        ? 'border-brand-indigo/55 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.28)] ring-2 ring-brand-indigo/15 hover:-translate-y-0.5'
                        : 'border-slate-200/90 shadow-2xs hover:-translate-y-0.5 hover:border-brand-indigo/40 hover:shadow-md',
                  ]"
                  @dragstart="onDragStart(mem, $event)"
                  @dragend="onDragEnd"
                  @click="inspectedMemory = mem"
                >
                  <div class="relative overflow-hidden rounded-xl bg-slate-100">
                    <img
                      v-if="mem.image"
                      :src="mem.image"
                      :alt="mem.title"
                      draggable="false"
                      class="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <div
                      v-else
                      class="flex aspect-[16/10] w-full items-center justify-center bg-slate-50 text-brand-indigo"
                    >
                      <Scan class="h-5 w-5" />
                    </div>

                    <!-- Drag Handle Pill (top-left) -->
                    <span
                      title="Drag to another Space"
                      class="absolute top-2 left-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-slate-950/65 text-white/90 backdrop-blur-sm transition-opacity group-hover:bg-slate-950/85"
                    >
                      <GripVertical class="h-3.5 w-3.5" />
                    </span>

                    <!-- Newest Badge -->
                    <span
                      v-if="mem.id === newestMemoryId"
                      class="absolute bottom-2 left-2 rounded-md bg-gradient-to-r from-brand-deep to-brand-purple px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs"
                    >
                      Newest
                    </span>

                    <span
                      v-if="mem.price"
                      class="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-bold text-slate-900 shadow-xs"
                    >
                      <component
                        :is="getDetailBadgeIcon(mem.price, mem.detailKind)"
                        class="h-2.5 w-2.5 text-brand-indigo"
                      />
                      <span>{{ mem.price }}</span>
                    </span>
                  </div>

                  <div class="mt-2.5 flex items-start justify-between gap-2 px-0.5 pb-0.5">
                    <div class="min-w-0">
                      <h3 class="font-display truncate text-xs font-bold text-slate-900 sm:text-sm">
                        {{ mem.title }}
                      </h3>
                      <p class="mt-0.5 truncate text-[10px] text-slate-400">
                        {{ mem.savedAgo }} · {{ mem.source }}
                      </p>
                    </div>

                    <div class="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        aria-label="Edit memory"
                        class="inline-flex h-6.5 w-6.5 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-brand-deep"
                        @click.stop="editingMemory = mem"
                      >
                        <Pencil class="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete memory"
                        class="inline-flex h-6.5 w-6.5 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        @click.stop="deletingMemory = mem"
                      >
                        <Trash2 class="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </article>
              </template>
            </div>

            <!-- Empty Space Drop Placeholder -->
            <div
              v-else
              class="mt-3 flex min-h-[120px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/70 p-4 text-center"
            >
              <p class="text-[11px] font-semibold text-slate-400">
                Drag a memory card here
              </p>
            </div>
          </section>

          <!-- Styled Lateral Curved Connector Arrow Between Spaces (Desktop horizontal flow) -->
          <div
            v-if="laneIdx < spaceLanes.length - 1"
            aria-hidden="true"
            class="mt-3.5 hidden shrink-0 items-center justify-center xl:flex"
          >
            <svg viewBox="0 0 54 28" fill="none" class="h-7 w-12">
              <defs>
                <linearGradient :id="`laneArrow-${laneIdx}`" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.55" />
                  <stop offset="100%" stop-color="#a855f7" stop-opacity="0.75" />
                </linearGradient>
              </defs>
              <circle cx="5" cy="14" r="2.5" fill="#3b82f6" fill-opacity="0.6" />
              <path
                d="M 8 14 Q 27 4 46 14"
                :stroke="`url(#laneArrow-${laneIdx})`"
                stroke-width="2"
                stroke-linecap="round"
                stroke-dasharray="4 3"
              />
              <path
                d="M 41 9.5 L 48 14 L 41 18.5"
                :stroke="`url(#laneArrow-${laneIdx})`"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
        </template>
      </div>
    </div>

    <!-- Transient Toast after Drag-and-Drop Category Move -->
    <div
      v-if="moveToast"
      role="status"
      class="fixed right-5 bottom-5 z-50 inline-flex items-center gap-2 rounded-2xl border border-indigo-200/80 bg-white/95 px-4 py-2.5 text-xs font-bold text-brand-deep shadow-lg backdrop-blur-md"
    >
      <CheckCircle2 class="h-4 w-4 text-emerald-500" />
      <span>{{ moveToast }}</span>
    </div>

    <!-- Memory Detail Quick Modal -->
    <Teleport to="body">
      <div
        v-if="inspectedMemory"
        class="fixed inset-0 z-[90] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="inspectedMemory = null"
        />
        <div class="relative z-10 w-full max-w-[520px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />
          <button
            type="button"
            aria-label="Close detail"
            class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            @click="inspectedMemory = null"
          >
            <X class="h-4.5 w-4.5" />
          </button>

          <div class="p-6">
            <div v-if="inspectedMemory.image" class="overflow-hidden rounded-2xl bg-slate-100">
              <img
                :src="inspectedMemory.image"
                :alt="inspectedMemory.title"
                class="max-h-60 w-full object-cover"
              />
            </div>

            <div class="mt-4 flex items-center justify-between gap-2">
              <span class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-brand-deep">
                {{ inspectedMemory.category }}
              </span>
              <span
                v-if="inspectedMemory.price"
                class="inline-flex items-center gap-1 text-sm font-extrabold text-slate-900"
              >
                <component
                  :is="getDetailBadgeIcon(inspectedMemory.price, inspectedMemory.detailKind)"
                  class="h-3.5 w-3.5 text-brand-indigo"
                />
                <span>{{ inspectedMemory.price }}</span>
              </span>
            </div>

            <h2 class="font-display mt-2.5 text-xl font-extrabold text-slate-950">
              {{ inspectedMemory.title }}
            </h2>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
              {{ inspectedMemory.notes }}
            </p>

            <div class="mt-4 flex flex-wrap gap-1.5">
              <span
                v-if="inspectedMemory.location"
                class="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700"
              >
                <MapPin class="h-3.5 w-3.5" />
                {{ inspectedMemory.location }}
              </span>
              <span
                v-for="tag in inspectedMemory.tags"
                :key="tag"
                class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600"
              >
                #{{ tag }}
              </span>
            </div>

            <!-- Quick Move to Another Space (touch & desktop friendly) -->
            <div class="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
              <p class="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <ArrowRightLeft class="h-3.5 w-3.5 text-brand-indigo" />
                <span>Move to Space</span>
              </p>
              <div class="mt-2 flex flex-wrap gap-1.5">
                <button
                  v-for="sp in spaces"
                  :key="`move-${sp}`"
                  type="button"
                  class="cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all"
                  :class="
                    inspectedMemory.category.toLowerCase() === sp.toLowerCase()
                      ? 'bg-brand-indigo text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-indigo/40 hover:text-brand-deep'
                  "
                  @click="moveMemoryToSpace(inspectedMemory, sp)"
                >
                  {{ sp }}
                </button>
              </div>
            </div>

            <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <span class="text-xs text-slate-400">
                {{ inspectedMemory.source }} · {{ inspectedMemory.savedAgo }}
              </span>
              <div class="flex items-center gap-2">
                <BaseButton
                  variant="secondary"
                  size="sm"
                  @click="
                    () => {
                      editingMemory = inspectedMemory
                      inspectedMemory = null
                    }
                  "
                >
                  <Pencil class="h-3.5 w-3.5" />
                  <span>Edit</span>
                </BaseButton>
                <BaseButton
                  variant="secondary"
                  size="sm"
                  class="hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
                  @click="
                    () => {
                      deletingMemory = inspectedMemory
                      inspectedMemory = null
                    }
                  "
                >
                  <Trash2 class="h-3.5 w-3.5" />
                  <span>Delete</span>
                </BaseButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Edit Modal -->
    <EditMemoryModal
      :open="Boolean(editingMemory)"
      :memory="editingMemory"
      :spaces="spaces"
      @close="editingMemory = null"
      @save="handleSaveEdit"
    />

    <!-- Vault Space & Memory CRUD Modals -->
    <Teleport to="body">
      <div
        v-if="renamingSpace"
        class="fixed inset-0 z-[95] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="renamingSpace = null"
        />
        <div class="relative z-10 w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
          <div aria-hidden="true" class="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200/90" />
          <h2 class="font-display text-lg font-extrabold text-slate-950">Rename Vault Space</h2>
          <p class="mt-1 text-xs text-slate-500">
            All memories in <strong>#{{ renamingSpace }}</strong> will move under the new name.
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
              <BaseButton type="submit" variant="primary" size="sm" :disabled="!renameSpaceDraft.trim()">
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
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="deletingSpace = null"
        />
        <div class="relative z-10 w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
          <div aria-hidden="true" class="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200/90" />
          <h2 class="font-display text-lg font-extrabold text-slate-950">Delete #{{ deletingSpace }}?</h2>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-500">
            This removes the <strong>#{{ deletingSpace }}</strong> Vault Space. Any memories inside it will be safely moved to another space so nothing is lost.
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
        <div class="relative z-10 w-full max-w-[400px] rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl">
          <div aria-hidden="true" class="mx-auto mb-4 h-1 w-12 rounded-full bg-slate-200/90" />
          <div class="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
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
