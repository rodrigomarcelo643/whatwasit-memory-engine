<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowRight,
  Check,
  Compass,
  FolderPlus,
  GitBranch,
  Layers,
  Link2,
  Network,
  Scan,
  Tag,
  Trash2,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import BaseTabs, { type BaseTabItem } from '@/components/ui/BaseTabs.vue'
import { type DemoMemory, useVaultStore } from '@/composables/useVaultStore'
import { getDetailBadgeIcon } from '@/utils/memoryDetails'

interface ConnectionThread {
  id: string
  title: string
  reason: string
  type: 'auto' | 'manual'
  items: DemoMemory[]
  sharedTag?: string
}

const router = useRouter()
const {
  memories,
  collections,
  manualConnections,
  searchQuery,
  createManualConnection,
  deleteManualConnection,
  createCollection,
} = useVaultStore()

const activeTab = ref<string>('all')
const isLinkModalOpen = ref(false)
const promotedIds = ref<Set<string>>(new Set())

// Manual link modal state
const newTitle = ref('')
const newReason = ref('Related research')
const selectedMemoryIds = ref<string[]>([])

const reasonOptions: BaseSelectOption[] = [
  { value: 'Related research', label: 'Related research' },
  { value: 'Price comparison', label: 'Price comparison' },
  { value: 'Same itinerary', label: 'Same itinerary' },
  { value: 'Companion item', label: 'Companion item' },
  { value: 'Project reference', label: 'Project reference' },
]

const TAG_THREAD_LABELS: Record<string, string> = {
  desk: 'Desk & Gear Research',
  wishlist: 'Wishlist & Price Watch',
  code: 'Mobile & Offline Dev Notes',
  ramen: 'Food & Ramen Picks',
  travel: 'Travel & Cafes',
  sneakers: 'Sneaker Finds',
}

function formatTagTitle(tag: string) {
  if (TAG_THREAD_LABELS[tag]) return TAG_THREAD_LABELS[tag]
  return `${tag.charAt(0).toUpperCase()}${tag.slice(1)} Thread`
}

// Auto-detected threads derived dynamically from shared tags across live Vault memories
const autoThreads = computed<ConnectionThread[]>(() => {
  const byTag = new Map<string, DemoMemory[]>()
  for (const mem of memories.value) {
    for (const rawTag of mem.tags) {
      const tag = rawTag.trim().toLowerCase()
      if (!tag || tag === 'captured') continue
      const list = byTag.get(tag) ?? []
      list.push(mem)
      byTag.set(tag, list)
    }
  }

  const threads: ConnectionThread[] = []
  for (const [tag, list] of byTag.entries()) {
    if (list.length < 2) continue
    const sorted = [...list].sort((a, b) => b.createdAtMs - a.createdAtMs)
    threads.push({
      id: `auto-tag-${tag}`,
      title: formatTagTitle(tag),
      reason: `Shared #${tag}`,
      type: 'auto',
      sharedTag: tag,
      items: sorted,
    })
  }

  return threads.sort((a, b) => b.items.length - a.items.length)
})

// Manual threads resolved against live Vault memories
const manualThreads = computed<ConnectionThread[]>(() =>
  manualConnections.value
    .map((conn) => {
      const items = conn.memoryIds
        .map((id) => memories.value.find((m) => m.id === id))
        .filter((m): m is DemoMemory => Boolean(m))
        .sort((a, b) => b.createdAtMs - a.createdAtMs)
      return {
        id: conn.id,
        title: conn.title,
        reason: conn.reason,
        type: 'manual' as const,
        items,
      }
    })
    .filter((t) => t.items.length >= 2),
)

const allThreads = computed<ConnectionThread[]>(() => [
  ...manualThreads.value,
  ...autoThreads.value,
])

const filterTabs = computed<BaseTabItem[]>(() => [
  { id: 'all', label: 'All Threads', icon: Network, count: allThreads.value.length },
  { id: 'auto', label: 'Auto-Detected', icon: Compass, count: autoThreads.value.length },
  { id: 'manual', label: 'Manual Links', icon: Link2, count: manualThreads.value.length },
])

const visibleThreads = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return allThreads.value.filter((thread) => {
    if (activeTab.value === 'auto' && thread.type !== 'auto') return false
    if (activeTab.value === 'manual' && thread.type !== 'manual') return false
    if (!q) return true
    return (
      thread.title.toLowerCase().includes(q) ||
      thread.reason.toLowerCase().includes(q) ||
      thread.items.some(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.tags.some((t) => t.toLowerCase().includes(q)),
      )
    )
  })
})

function isSavedAsCollection(thread: ConnectionThread) {
  return (
    promotedIds.value.has(thread.id) ||
    collections.value.some((c) => c.name.toLowerCase() === thread.title.toLowerCase())
  )
}

function saveThreadAsCollection(thread: ConnectionThread) {
  if (isSavedAsCollection(thread)) {
    router.push('/dashboard/collections')
    return
  }
  createCollection({
    name: thread.title,
    description: `Connected via ${thread.reason}.`,
    memoryIds: thread.items.map((m) => m.id),
  })
  promotedIds.value.add(thread.id)
}

function toggleMemorySelection(id: string) {
  if (selectedMemoryIds.value.includes(id)) {
    selectedMemoryIds.value = selectedMemoryIds.value.filter((x) => x !== id)
  } else {
    selectedMemoryIds.value.push(id)
  }
}

function submitManualLink() {
  if (!newTitle.value.trim() || selectedMemoryIds.value.length < 2) return
  createManualConnection({
    title: newTitle.value,
    reason: newReason.value,
    memoryIds: selectedMemoryIds.value,
  })
  newTitle.value = ''
  newReason.value = 'Related research'
  selectedMemoryIds.value = []
  isLinkModalOpen.value = false
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1480px]">
    <!-- Header & Tabs -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="flex items-center gap-2 text-brand-indigo">
          <Network class="h-4.5 w-4.5" />
          <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
            Memory Connections
          </h1>
        </div>
        <div data-tour="connections-tabs" class="mt-4">
          <BaseTabs v-model="activeTab" :tabs="filterTabs" />
        </div>
      </div>

      <BaseButton data-tour="connections-create" variant="primary" size="sm" sheen @click="isLinkModalOpen = true">
        <Link2 class="relative h-3.5 w-3.5" />
        <span class="relative">Link Memories</span>
      </BaseButton>
    </div>

    <!-- Connected Research Threads -->
    <div v-if="visibleThreads.length > 0" class="mt-7 space-y-5">
      <section
        v-for="(thread, idx) in visibleThreads"
        :key="thread.id"
        :data-tour="idx === 0 ? 'connection-thread' : undefined"
        class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs transition-all hover:border-brand-indigo/30 sm:p-6"
      >
        <!-- Thread Header -->
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-display text-base font-extrabold text-slate-950 sm:text-lg">
                {{ thread.title }}
              </h2>
              <span
                class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                :class="
                  thread.type === 'auto'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-indigo-50 text-brand-deep'
                "
              >
                <Tag v-if="thread.type === 'auto'" class="h-3 w-3" />
                <Link2 v-else class="h-3 w-3" />
                <span>{{ thread.reason }}</span>
              </span>
            </div>
            <p class="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Layers class="h-3.5 w-3.5 text-slate-400" />
              <span>{{ thread.items.length }} connected memories</span>
            </p>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <BaseButton
              :variant="isSavedAsCollection(thread) ? 'secondary' : 'ghost'"
              size="sm"
              @click="saveThreadAsCollection(thread)"
            >
              <Check v-if="isSavedAsCollection(thread)" class="h-3.5 w-3.5 text-emerald-600" />
              <FolderPlus v-else class="h-3.5 w-3.5" />
              <span>{{ isSavedAsCollection(thread) ? 'In Collections' : 'Save as Collection' }}</span>
            </BaseButton>

            <BaseButton
              v-if="thread.type === 'manual'"
              variant="icon"
              size="sm"
              aria-label="Remove connection thread"
              class="hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
              @click="deleteManualConnection(thread.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </BaseButton>
          </div>
        </div>

        <!-- Connected Node Chain -->
        <div class="mt-5 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-stretch">
          <template v-for="(mem, idx) in thread.items" :key="`${thread.id}-${mem.id}`">
            <article
              class="group flex min-w-0 flex-1 basis-[240px] items-center gap-3.5 rounded-2xl border border-slate-200/85 bg-slate-50/60 p-3 transition-all hover:border-brand-indigo/40 hover:bg-white hover:shadow-xs"
            >
              <div class="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-slate-200/70">
                <img
                  v-if="mem.image"
                  :src="mem.image"
                  :alt="mem.title"
                  class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div v-else class="flex h-full w-full items-center justify-center text-brand-indigo">
                  <Scan class="h-4 w-4" />
                </div>
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <span class="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-brand-deep">
                    {{ mem.category }}
                  </span>
                  <span
                    v-if="mem.price"
                    class="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800"
                  >
                    <component
                      :is="getDetailBadgeIcon(mem.price, mem.detailKind)"
                      class="h-3 w-3 text-brand-indigo"
                    />
                    <span>{{ mem.price }}</span>
                  </span>
                </div>
                <p class="mt-1 truncate text-sm font-bold text-slate-950">{{ mem.title }}</p>
                <p class="truncate text-[11px] text-slate-500">
                  {{ mem.source }} · {{ mem.savedAgo }}
                </p>
              </div>
            </article>

            <!-- Connector Arrow Between Linked Nodes -->
            <div
              v-if="idx < thread.items.length - 1"
              aria-hidden="true"
              class="flex items-center justify-center text-brand-indigo/60 lg:px-0.5"
            >
              <span class="inline-flex h-7 w-7 items-center justify-center rounded-full border border-indigo-100 bg-indigo-50/70">
                <ArrowRight class="h-3.5 w-3.5 rotate-90 lg:rotate-0" />
              </span>
            </div>
          </template>
        </div>
      </section>
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="mt-8 rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center"
    >
      <GitBranch class="mx-auto h-7 w-7 text-slate-300" />
      <p class="mt-3 text-sm font-bold text-slate-700">No connection threads yet</p>
      <p class="mt-1 text-xs text-slate-500">
        Link two or more memories manually, or add shared tags to auto-connect them.
      </p>
    </div>

    <!-- ==================== LINK MEMORIES MODAL ==================== -->
    <Teleport to="body">
      <div
        v-if="isLinkModalOpen"
        class="fixed inset-0 z-[92] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="isLinkModalOpen = false"
        />
        <div class="relative z-10 max-h-[88vh] w-full max-w-[560px] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />
          <button
            type="button"
            aria-label="Close modal"
            class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            @click="isLinkModalOpen = false"
          >
            <X class="h-4.5 w-4.5" />
          </button>

          <div class="p-6 sm:p-7">
            <div class="flex items-center gap-2 text-brand-indigo">
              <Link2 class="h-5 w-5" />
              <h2 class="font-display text-xl font-extrabold text-slate-950">Link Memories</h2>
            </div>

            <form class="mt-5 space-y-5" @submit.prevent="submitManualLink">
              <BaseInput
                id="conn-title"
                v-model="newTitle"
                label="Thread Name (e.g. Laptop Upgrade Research)"
                :icon="Network"
                required
              />

              <BaseSelect
                id="conn-reason"
                v-model="newReason"
                label="Connection Reason"
                :icon="GitBranch"
                :options="reasonOptions"
              />

              <div>
                <span class="block text-xs font-semibold text-slate-500">
                  Select at least 2 memories ({{ selectedMemoryIds.length }} selected)
                </span>
                <div class="mt-2.5 grid max-h-52 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  <button
                    v-for="mem in memories"
                    :key="`link-pick-${mem.id}`"
                    type="button"
                    class="flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-all"
                    :class="
                      selectedMemoryIds.includes(mem.id)
                        ? 'border-brand-indigo bg-indigo-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    "
                    @click="toggleMemorySelection(mem.id)"
                  >
                    <div class="h-9 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      <img
                        v-if="mem.image"
                        :src="mem.image"
                        :alt="mem.title"
                        class="h-full w-full object-cover"
                      />
                      <div v-else class="flex h-full w-full items-center justify-center text-brand-indigo">
                        <Scan class="h-3.5 w-3.5" />
                      </div>
                    </div>
                    <div class="min-w-0 flex-1">
                      <p class="truncate text-xs font-semibold text-slate-800">{{ mem.title }}</p>
                      <p class="truncate text-[10px] text-slate-400">{{ mem.category }}</p>
                    </div>
                    <Check
                      v-if="selectedMemoryIds.includes(mem.id)"
                      class="h-3.5 w-3.5 shrink-0 text-brand-indigo"
                    />
                  </button>
                </div>
              </div>

              <div class="flex justify-end gap-2.5 pt-2">
                <BaseButton variant="secondary" size="md" @click="isLinkModalOpen = false">
                  Cancel
                </BaseButton>
                <BaseButton
                  type="submit"
                  variant="primary"
                  size="md"
                  sheen
                  :disabled="!newTitle.trim() || selectedMemoryIds.length < 2"
                >
                  <span class="relative">Create Connection</span>
                </BaseButton>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
