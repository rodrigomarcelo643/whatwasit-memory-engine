<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Folder,
  FolderKanban,
  FolderPlus,
  Layers,
  LayoutGrid,
  Link2,
  Plus,
  Scan,
  Trash2,
  Unlink,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTabs, { type BaseTabItem } from '@/components/ui/BaseTabs.vue'
import { useVaultStore } from '@/composables/useVaultStore'
import { getDetailBadgeIcon } from '@/utils/memoryDetails'

const {
  memories,
  collections,
  searchQuery,
  createCollection,
  deleteCollection,
  toggleMemoryInCollection,
  acceptSuggestedCollection,
} = useVaultStore()

const activeTab = ref<string>('all')
const openedCollectionId = ref<string | null>(null)
const isCreateOpen = ref(false)

// Create Collection Form
const newColName = ref('')
const newColDesc = ref('')
const newColMemoryIds = ref<string[]>([])

const filterTabs = computed<BaseTabItem[]>(() => [
  { id: 'all', label: 'All', icon: LayoutGrid, count: collections.value.length },
  {
    id: 'personal',
    label: 'Personal',
    icon: Folder,
    count: collections.value.filter((c) => !c.isSuggested).length,
  },
  {
    id: 'suggested',
    label: 'Suggested',
    icon: Compass,
    count: collections.value.filter((c) => c.isSuggested).length,
  },
])

const visibleCollections = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return collections.value.filter((col) => {
    if (activeTab.value === 'personal' && col.isSuggested) return false
    if (activeTab.value === 'suggested' && !col.isSuggested) return false
    if (!q) return true
    return (
      col.name.toLowerCase().includes(q) ||
      col.description.toLowerCase().includes(q) ||
      col.items.some((m) => m.title.toLowerCase().includes(q))
    )
  })
})

const openedCollection = computed(
  () => collections.value.find((c) => c.id === openedCollectionId.value) ?? null,
)

// Memories not yet linked to the currently opened collection
const unlinkedMemories = computed(() => {
  if (!openedCollection.value) return []
  const linkedSet = new Set(openedCollection.value.memoryIds)
  return [...memories.value]
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .filter((m) => !linkedSet.has(m.id))
})

function toggleDraftMemory(id: string) {
  if (newColMemoryIds.value.includes(id)) {
    newColMemoryIds.value = newColMemoryIds.value.filter((x) => x !== id)
  } else {
    newColMemoryIds.value.push(id)
  }
}

function submitNewCollection() {
  if (!newColName.value.trim()) return
  createCollection({
    name: newColName.value,
    description: newColDesc.value,
    memoryIds: newColMemoryIds.value,
  })
  newColName.value = ''
  newColDesc.value = ''
  newColMemoryIds.value = []
  isCreateOpen.value = false
}

function handleDeleteCollection(id: string) {
  if (openedCollectionId.value === id) openedCollectionId.value = null
  deleteCollection(id)
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1480px]">
    <!-- ==================== COLLECTION DETAIL VIEW ==================== -->
    <template v-if="openedCollection">
      <div>
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-brand-indigo"
          @click="openedCollectionId = null"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          <span>Back to Collections</span>
        </button>

        <div class="mt-2.5 flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
                {{ openedCollection.name }}
              </h1>
              <span
                class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                :class="
                  openedCollection.isSuggested
                    ? 'bg-indigo-50 text-brand-deep'
                    : 'bg-slate-100 text-slate-600'
                "
              >
                <Compass v-if="openedCollection.isSuggested" class="h-3 w-3" />
                <Folder v-else class="h-3 w-3" />
                <span>{{ openedCollection.badge }}</span>
              </span>
            </div>
            <p class="mt-1 text-xs text-slate-500">
              {{ openedCollection.description }} · {{ openedCollection.count }}
              {{ openedCollection.count === 1 ? 'memory' : 'memories' }}
            </p>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <BaseButton
              v-if="openedCollection.isSuggested"
              variant="primary"
              size="sm"
              @click="acceptSuggestedCollection(openedCollection.id)"
            >
              <Check class="h-3.5 w-3.5" />
              <span>Save to Personal</span>
            </BaseButton>
            <BaseButton
              variant="icon"
              size="sm"
              aria-label="Delete collection"
              class="hover:!border-rose-200 hover:!bg-rose-50 hover:!text-rose-600"
              @click="handleDeleteCollection(openedCollection.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </BaseButton>
          </div>
        </div>
      </div>

      <!-- Linked Memories Inside This Collection -->
      <div
        v-if="openedCollection.items.length > 0"
        class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <article
          v-for="mem in openedCollection.items"
          :key="mem.id"
          class="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all hover:border-brand-indigo/35 hover:shadow-md"
        >
          <div v-if="mem.image" class="relative overflow-hidden bg-slate-100">
            <img
              :src="mem.image"
              :alt="mem.title"
              class="aspect-[16/10] w-full object-cover"
            />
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

          <div class="flex flex-1 flex-col p-4">
            <div class="flex items-center justify-between gap-2">
              <span class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep">
                {{ mem.category }}
              </span>
              <span class="text-[11px] text-slate-400">{{ mem.savedAgo }}</span>
            </div>

            <h3 class="font-display mt-2.5 text-base font-bold text-slate-950">{{ mem.title }}</h3>
            <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">{{ mem.notes }}</p>

            <div class="mt-auto pt-4">
              <div class="flex justify-end border-t border-slate-100 pt-3">
                <button
                  type="button"
                  class="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-400 transition-colors hover:text-rose-600"
                  @click="toggleMemoryInCollection(openedCollection.id, mem.id)"
                >
                  <Unlink class="h-3.5 w-3.5" />
                  <span>Remove from collection</span>
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      <div
        v-else
        class="mt-6 rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs font-medium text-slate-500"
      >
        <Link2 class="mx-auto mb-2 h-6 w-6 text-slate-300" />
        No memories linked yet. Add any saved memory from your Vault below.
      </div>

      <!-- Link Previous Vault Memories Into This Collection -->
      <div v-if="unlinkedMemories.length > 0" class="mt-9 border-t border-slate-200/80 pt-7">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 text-slate-700">
            <Link2 class="h-4 w-4 text-brand-indigo" />
            <h2 class="font-display text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Link from Your Vault
            </h2>
          </div>
          <span class="text-[11px] font-medium text-slate-400">
            {{ unlinkedMemories.length }} available
          </span>
        </div>

        <div class="mt-3.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="mem in unlinkedMemories"
            :key="`add-${mem.id}`"
            type="button"
            class="group flex cursor-pointer items-center gap-3 rounded-2xl border border-slate-200/85 bg-white p-3 text-left transition-all hover:border-brand-indigo/45 hover:bg-indigo-50/25"
            @click="toggleMemoryInCollection(openedCollection.id, mem.id)"
          >
            <div class="h-12 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
              <img
                v-if="mem.image"
                :src="mem.image"
                :alt="mem.title"
                class="h-full w-full object-cover"
              />
              <div v-else class="flex h-full w-full items-center justify-center text-brand-indigo">
                <Scan class="h-4 w-4" />
              </div>
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-xs font-bold text-slate-900">{{ mem.title }}</p>
              <p class="mt-0.5 truncate text-[11px] text-slate-400">
                {{ mem.category }} · {{ mem.price || mem.savedAgo }}
              </p>
            </div>
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-brand-indigo group-hover:text-white"
            >
              <Plus class="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      </div>
    </template>

    <!-- ==================== COLLECTIONS OVERVIEW ==================== -->
    <template v-else>
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div class="flex items-center gap-2 text-brand-indigo">
            <FolderKanban class="h-4.5 w-4.5" />
            <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
              Collections
            </h1>
          </div>
          <div data-tour="collections-tabs" class="mt-4">
            <BaseTabs v-model="activeTab" :tabs="filterTabs" />
          </div>
        </div>

        <BaseButton data-tour="collections-create" variant="primary" size="sm" sheen @click="isCreateOpen = true">
          <FolderPlus class="relative h-3.5 w-3.5" />
          <span class="relative">New Collection</span>
        </BaseButton>
      </div>

      <!-- Dynamic Connected Collections Grid -->
      <div v-if="visibleCollections.length > 0" class="mt-7 grid gap-5 sm:grid-cols-2">
        <article
          v-for="(col, idx) in visibleCollections"
          :key="col.id"
          :data-tour="idx === 0 ? 'collection-card' : undefined"
          class="group cursor-pointer overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-indigo/40 hover:shadow-md"
          @click="openedCollectionId = col.id"
        >
          <!-- Live Multi-Photo Strip from Linked Memories -->
          <div class="grid grid-cols-3 gap-2 overflow-hidden rounded-2xl bg-slate-100 p-1.5">
            <div
              v-for="slotIdx in 3"
              :key="slotIdx"
              class="aspect-[4/3] overflow-hidden rounded-xl bg-white"
            >
              <img
                v-if="col.items[slotIdx - 1]?.image"
                :src="col.items[slotIdx - 1]?.image"
                :alt="col.items[slotIdx - 1]?.title"
                class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div
                v-else
                class="flex h-full w-full items-center justify-center bg-slate-50 text-slate-300"
              >
                <FolderKanban class="h-4 w-4" />
              </div>
            </div>
          </div>

          <div class="mt-4 flex items-start justify-between gap-2 px-1">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h2 class="font-display truncate text-base font-extrabold text-slate-950">
                  {{ col.name }}
                </h2>
                <span
                  class="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="
                    col.isSuggested
                      ? 'bg-indigo-50 text-brand-deep'
                      : 'bg-slate-100 text-slate-600'
                  "
                >
                  <Compass v-if="col.isSuggested" class="h-3 w-3" />
                  <Folder v-else class="h-3 w-3" />
                  <span>{{ col.badge }}</span>
                </span>
              </div>
              <p class="mt-1 line-clamp-1 text-xs text-slate-500">{{ col.description }}</p>
            </div>

            <button
              type="button"
              aria-label="Delete collection"
              class="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 opacity-0 transition-all group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600"
              @click.stop="handleDeleteCollection(col.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>

          <div class="mt-3.5 flex items-center justify-between border-t border-slate-100 px-1 pt-3 text-xs">
            <span class="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <Layers class="h-3.5 w-3.5 text-slate-400" />
              <span>{{ col.count }} {{ col.count === 1 ? 'memory' : 'memories' }}</span>
            </span>
            <span class="inline-flex items-center gap-1 font-semibold text-brand-indigo group-hover:text-brand-deep">
              <span>Open &amp; Link</span>
              <ArrowRight class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </article>
      </div>

      <div
        v-else
        class="mt-8 rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center"
      >
        <FolderKanban class="mx-auto h-7 w-7 text-slate-300" />
        <p class="mt-3 text-sm font-bold text-slate-700">No collections found</p>
      </div>
    </template>

    <!-- ==================== CREATE COLLECTION MODAL ==================== -->
    <Teleport to="body">
      <div
        v-if="isCreateOpen"
        class="fixed inset-0 z-[92] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="isCreateOpen = false"
        />
        <div class="relative z-10 max-h-[88vh] w-full max-w-[540px] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />
          <button
            type="button"
            aria-label="Close modal"
            class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            @click="isCreateOpen = false"
          >
            <X class="h-4.5 w-4.5" />
          </button>

          <div class="p-6 sm:p-7">
            <div class="flex items-center gap-2 text-brand-indigo">
              <FolderPlus class="h-5 w-5" />
              <h2 class="font-display text-xl font-extrabold text-slate-950">New Collection</h2>
            </div>

            <form class="mt-5 space-y-5" @submit.prevent="submitNewCollection">
              <BaseInput
                id="new-col-name"
                v-model="newColName"
                label="Collection Name (e.g. Gift Ideas)"
                :icon="FolderKanban"
                required
              />

              <BaseInput
                id="new-col-desc"
                v-model="newColDesc"
                label="Short description (optional)"
                :icon="AlignLeft"
              />

              <div>
                <span class="block text-xs font-semibold text-slate-500">
                  Link existing memories ({{ newColMemoryIds.length }} selected)
                </span>
                <div class="mt-2.5 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto pr-1">
                  <button
                    v-for="mem in memories"
                    :key="`pick-${mem.id}`"
                    type="button"
                    class="flex cursor-pointer items-center gap-2 rounded-xl border p-2 text-left transition-all"
                    :class="
                      newColMemoryIds.includes(mem.id)
                        ? 'border-brand-indigo bg-indigo-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    "
                    @click="toggleDraftMemory(mem.id)"
                  >
                    <img
                      v-if="mem.image"
                      :src="mem.image"
                      :alt="mem.title"
                      class="h-8 w-10 shrink-0 rounded-lg object-cover"
                    />
                    <span class="min-w-0 flex-1 truncate text-xs font-semibold text-slate-800">
                      {{ mem.title }}
                    </span>
                    <Check
                      v-if="newColMemoryIds.includes(mem.id)"
                      class="h-3.5 w-3.5 shrink-0 text-brand-indigo"
                    />
                  </button>
                </div>
              </div>

              <div class="flex justify-end gap-2.5 pt-2">
                <BaseButton variant="secondary" size="md" @click="isCreateOpen = false">
                  Cancel
                </BaseButton>
                <BaseButton type="submit" variant="primary" size="md" sheen>
                  <span class="relative">Create Collection</span>
                </BaseButton>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
