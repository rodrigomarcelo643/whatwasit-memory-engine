<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Archive,
  ArrowLeft,
  ArrowUp,
  BookmarkPlus,
  Check,
  CheckSquare,
  ChevronRight,
  Code2,
  ExternalLink,
  File,
  FileText,
  Film,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Home,
  Image as ImageIcon,
  Laptop,
  LayoutGrid,
  List,
  Loader2,
  Lock,
  Music,
  RefreshCw,
  Search,
  ShieldCheck,
  Square,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import {
  useComputerExplorer,
  formatExplorerDate,
  formatExplorerSize,
  type ExplorerEntry,
} from '@/composables/useComputerExplorer'
import { useVaultStore } from '@/composables/useVaultStore'
import { useToast } from '@/composables/useToast'

const {
  isElectronApp,
  isBrowserFsSupported,
  permissionGranted,
  needsBrowserResume,
  isLoading,
  explorerError,
  roots,
  currentPath,
  parentPath,
  breadcrumbs,
  entries,
  selectedEntry,
  preview,
  isLoadingPreview,
  canGoBack,
  grantPermission,
  resumeBrowserPermission,
  mountBrowserFolder,
  mountDroppedFolders,
  pinSelectedFolders,
  removeMountedRoot,
  revokePermission,
  navigateTo,
  goBack,
  goUp,
  selectEntry,
  openWithOsApp,
  revealInOs,
  getImageDataUrlForVault,
} = useComputerExplorer()

const { spaces, addMemory, addSpace } = useVaultStore()
const toast = useToast()

const viewMode = ref<'grid' | 'list'>('grid')
const filterKind = ref<'all' | 'folder' | 'image' | 'document' | 'video' | 'code'>('all')
const searchText = ref('')
const sidebarSearch = ref('')
const showAllConnected = ref(false)
const LAZY_CHUNK_SIZE = 50
const visibleEntryLimit = ref(LAZY_CHUNK_SIZE)
const MAX_VISIBLE_ROOTS = 12
const isSavingToVault = ref(false)
const isDraggingFolders = ref(false)
const selectedIds = ref<string[]>([])

function handleFolderDragOver(e: DragEvent) {
  e.preventDefault()
  isDraggingFolders.value = true
}

function handleFolderDragLeave() {
  isDraggingFolders.value = false
}

async function handleFolderDrop(e: DragEvent) {
  e.preventDefault()
  isDraggingFolders.value = false
  if (!isElectronApp.value) {
    await mountDroppedFolders(e.dataTransfer)
  }
}

const quickRoots = computed(() => roots.value.filter((r) => r.kind === 'quick'))
const driveRoots = computed(() => roots.value.filter((r) => r.kind === 'drive' || r.kind === 'mounted'))

const filteredDriveRoots = computed(() => {
  const q = sidebarSearch.value.trim().toLowerCase()
  if (!q) return driveRoots.value
  return driveRoots.value.filter((r) => r.label.toLowerCase().includes(q))
})

const visibleDriveRoots = computed(() => {
  if (showAllConnected.value || sidebarSearch.value.trim().length > 0) {
    return filteredDriveRoots.value
  }
  const base = filteredDriveRoots.value.slice(0, MAX_VISIBLE_ROOTS)
  // Always keep currently active folder visible even when collapsed
  const active = filteredDriveRoots.value.find((r) => r.path === currentPath.value)
  if (active && !base.some((r) => r.id === active.id)) {
    return [...base.slice(0, MAX_VISIBLE_ROOTS - 1), active]
  }
  return base
})

const hiddenDriveRootsCount = computed(() =>
  Math.max(0, filteredDriveRoots.value.length - visibleDriveRoots.value.length),
)

const filteredEntries = computed(() => {
  const q = searchText.value.trim().toLowerCase()
  return entries.value.filter((item) => {
    if (filterKind.value !== 'all' && item.kind !== filterKind.value) return false
    if (q && !item.name.toLowerCase().includes(q)) return false
    return true
  })
})

const visibleEntries = computed(() =>
  filteredEntries.value.slice(0, visibleEntryLimit.value),
)

const remainingEntriesCount = computed(() =>
  Math.max(0, filteredEntries.value.length - visibleEntries.value.length),
)

function loadMoreEntries() {
  if (remainingEntriesCount.value > 0) {
    visibleEntryLimit.value += LAZY_CHUNK_SIZE
  }
}

function handleEntriesScroll(e: Event) {
  if (remainingEntriesCount.value <= 0) return
  const el = e.target as HTMLElement | null
  if (!el) return
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
    loadMoreEntries()
  }
}

const selectedSet = computed(() => new Set(selectedIds.value))
const selectedEntries = computed(() =>
  filteredEntries.value.filter((item) => selectedSet.value.has(item.id)),
)
const selectedFolderCount = computed(
  () => selectedEntries.value.filter((item) => item.isDirectory).length,
)
const allVisibleSelected = computed(
  () => filteredEntries.value.length > 0 && selectedEntries.value.length === filteredEntries.value.length,
)

watch([currentPath, filterKind, searchText], () => {
  visibleEntryLimit.value = LAZY_CHUNK_SIZE
})

watch(currentPath, () => {
  selectedIds.value = []
  filterKind.value = 'all'
  searchText.value = ''
})

function toggleSelectItem(item: ExplorerEntry) {
  if (selectedSet.value.has(item.id)) {
    selectedIds.value = selectedIds.value.filter((id) => id !== item.id)
  } else {
    selectedIds.value = [...selectedIds.value, item.id]
  }
}

function toggleSelectAll() {
  if (allVisibleSelected.value) {
    selectedIds.value = []
  } else {
    selectedIds.value = filteredEntries.value.map((e) => e.id)
  }
}

function selectAllFolders() {
  selectedIds.value = filteredEntries.value.filter((e) => e.isDirectory).map((e) => e.id)
}

function clearSelection() {
  selectedIds.value = []
}

function handleItemClick(item: ExplorerEntry, event: MouseEvent) {
  // Ctrl/Cmd+Click or when multi-select is active toggles selection for multiple folders/files
  if (event.ctrlKey || event.metaKey) {
    toggleSelectItem(item)
    return
  }
  void selectEntry(item)
}

async function saveBatchToVault() {
  if (selectedEntries.value.length === 0) return
  isSavingToVault.value = true
  try {
    const targetSpace = spaces.value[0] || 'Personal'
    if (!spaces.value.includes(targetSpace)) {
      addSpace(targetSpace)
    }
    let count = 0
    for (const item of selectedEntries.value) {
      const imgDataUrl = !item.isDirectory && item.kind === 'image' ? await getImageDataUrlForVault(item) : undefined
      addMemory({
        title: item.name,
        category: targetSpace,
        source: item.isDirectory ? 'My Computer Folder (Local)' : 'My Computer (Local)',
        notes: item.isDirectory
          ? `Local folder: ${item.path}`
          : `Local path: ${item.path} (${formatExplorerSize(item.sizeBytes)})`,
        ocrText: item.name,
        image: imgDataUrl,
      })
      count++
    }
    toast.success(`Saved ${count} ${count === 1 ? 'item' : 'items'} to #${targetSpace}`)
    selectedIds.value = []
  } finally {
    isSavingToVault.value = false
  }
}

const folderCount = computed(() => entries.value.filter((e) => e.isDirectory).length)
const fileCount = computed(() => entries.value.filter((e) => !e.isDirectory).length)

function getEntryIcon(kind: ExplorerEntry['kind']) {
  switch (kind) {
    case 'folder':
      return Folder
    case 'image':
      return ImageIcon
    case 'document':
      return FileText
    case 'video':
      return Film
    case 'audio':
      return Music
    case 'archive':
      return Archive
    case 'code':
      return Code2
    default:
      return File
  }
}

function getEntryColorClass(kind: ExplorerEntry['kind']): string {
  switch (kind) {
    case 'folder':
      return 'bg-amber-50 text-amber-600'
    case 'image':
      return 'bg-violet-50 text-violet-600'
    case 'document':
      return 'bg-rose-50 text-rose-600'
    case 'video':
      return 'bg-sky-50 text-sky-600'
    case 'audio':
      return 'bg-emerald-50 text-emerald-600'
    case 'archive':
      return 'bg-orange-50 text-orange-600'
    case 'code':
      return 'bg-indigo-50 text-brand-indigo'
    default:
      return 'bg-slate-100 text-slate-500'
  }
}

async function saveSelectedToVault() {
  const item = selectedEntry.value
  if (!item || item.isDirectory) return
  isSavingToVault.value = true
  try {
    const targetSpace = spaces.value[0] || 'Personal'
    if (!spaces.value.includes(targetSpace)) {
      addSpace(targetSpace)
    }
    const imgDataUrl = item.kind === 'image' ? await getImageDataUrlForVault(item) : undefined
    addMemory({
      title: item.name,
      category: targetSpace,
      source: 'My Computer (Local)',
      notes: `Local path: ${item.path} (${formatExplorerSize(item.sizeBytes)})`,
      ocrText: item.name,
      image: imgDataUrl,
    })
    toast.success(`Saved "${item.name}" to #${targetSpace}`)
  } finally {
    isSavingToVault.value = false
  }
}
</script>

<template>
  <div class="space-y-5">
    <!-- Top Page Header -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-2.5">
        <h1 class="font-display text-2xl font-extrabold tracking-tight text-slate-950">
          My Computer
        </h1>
        <span
          class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/80"
        >
          <ShieldCheck class="h-3 w-3" />
          Local Only
        </span>
      </div>

      <div v-if="permissionGranted" class="flex flex-wrap items-center gap-2">
        <BaseButton
          v-if="isElectronApp || isBrowserFsSupported"
          variant="secondary"
          size="sm"
          @click="mountBrowserFolder"
        >
          <FolderPlus class="h-3.5 w-3.5" />
          <span>{{ isElectronApp ? 'Pin Folders' : 'Add Folder' }}</span>
        </BaseButton>
        <BaseButton variant="ghost" size="sm" class="text-rose-600 hover:bg-rose-50 hover:text-rose-700" @click="revokePermission">
          <Lock class="h-3.5 w-3.5" />
          <span>Revoke Access</span>
        </BaseButton>
      </div>
    </div>

    <!-- Error Alert -->
    <div
      v-if="explorerError"
      role="alert"
      class="rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs font-semibold text-amber-800"
    >
      {{ explorerError }}
    </div>

    <!-- ==================== PERMISSION GATE SCREEN (Clean Minimal UI) ==================== -->
    <section
      v-if="!permissionGranted"
      class="mx-auto mt-6 max-w-lg rounded-3xl border bg-white p-7 text-center shadow-[0_14px_40px_-24px_rgba(15,23,42,0.18)] transition-all sm:p-9"
      :class="
        isDraggingFolders
          ? 'border-brand-indigo bg-indigo-50/40 ring-4 ring-brand-indigo/15'
          : 'border-slate-200/80'
      "
      @dragover="handleFolderDragOver"
      @dragleave="handleFolderDragLeave"
      @drop="handleFolderDrop"
    >
      <div
        class="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-indigo-50 text-brand-indigo ring-1 ring-indigo-100"
      >
        <Laptop class="h-6 w-6" />
      </div>

      <h2 class="font-display mt-4 text-xl font-extrabold tracking-tight text-slate-950">
        {{ needsBrowserResume ? 'Resume Local Access' : 'Connect Local Folders' }}
      </h2>

      <p class="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
        <template v-if="isElectronApp">
          Browse your laptop drives and folders directly inside WhatWasIT? — 100% offline.
        </template>
        <template v-else-if="needsBrowserResume">
          Re-confirm local permission to restore your previously connected folders.
        </template>
        <template v-else>
          Browse and preview your local folders offline — files never leave your device.
        </template>
      </p>

      <!-- Clean Dropzone Box (Browser) or Action Area -->
      <div
        class="mt-6 rounded-2xl border border-dashed p-5 transition-colors"
        :class="
          isDraggingFolders
            ? 'border-brand-indigo bg-indigo-50/70'
            : 'border-slate-200 bg-slate-50/60'
        "
      >
        <div class="flex flex-wrap items-center justify-center gap-2.5">
          <BaseButton
            v-if="needsBrowserResume"
            variant="primary"
            size="md"
            sheen
            @click="resumeBrowserPermission"
          >
            <ShieldCheck class="relative h-4 w-4" />
            <span class="relative">Resume Access</span>
          </BaseButton>

          <BaseButton
            v-else
            variant="primary"
            size="md"
            sheen
            :disabled="!isElectronApp && !isBrowserFsSupported"
            @click="grantPermission"
          >
            <HardDrive class="relative h-4 w-4" />
            <span class="relative">
              {{ isElectronApp ? 'Grant Laptop Access' : 'Select Folder' }}
            </span>
          </BaseButton>

          <BaseButton
            v-if="isElectronApp || needsBrowserResume"
            variant="secondary"
            size="md"
            @click="mountBrowserFolder"
          >
            <FolderPlus class="h-4 w-4" />
            <span>{{ isElectronApp ? 'Pick Folders' : 'Add Folder' }}</span>
          </BaseButton>
        </div>

        <p
          v-if="!isElectronApp && isBrowserFsSupported"
          class="mt-3 text-[11px] font-medium text-slate-400"
        >
          Or drag &amp; drop multiple folders here
        </p>
      </div>

      <p class="mt-4 text-[11px] font-medium text-slate-400">
        Permission required · Revoke anytime
      </p>

      <p
        v-if="!isElectronApp && !isBrowserFsSupported"
        class="mt-3 text-xs font-semibold text-rose-600"
      >
        Open in Chrome, Edge, or the Desktop app to browse local folders.
      </p>
    </section>

    <!-- ==================== VISUAL COMPUTER FILE EXPLORER ==================== -->
    <div
      v-else
      class="grid gap-4 rounded-3xl transition-all lg:grid-cols-[260px_minmax(0,1fr)]"
      :class="isDraggingFolders ? 'ring-2 ring-brand-indigo/40' : ''"
      @dragover="handleFolderDragOver"
      @dragleave="handleFolderDragLeave"
      @drop="handleFolderDrop"
    >
      <!-- Left Sidebar: Quick Access & Connected Folders (Horizontal strip on mobile, tall rail on lg+) -->
      <aside
        class="flex min-w-0 flex-col rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs lg:sticky lg:top-20 lg:min-h-[calc(100vh-12rem)] lg:max-h-[calc(100vh-9.5rem)] lg:self-start lg:p-3.5"
      >
        <div v-if="quickRoots.length > 0" class="shrink-0">
          <p class="px-1.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Quick Access
          </p>
          <div class="flex flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible">
            <button
              v-for="root in quickRoots"
              :key="root.id"
              type="button"
              class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-left text-xs font-semibold transition-colors lg:rounded-xl lg:border-0 lg:px-2.5 lg:py-2"
              :class="
                currentPath === root.path
                  ? 'border-indigo-200 bg-indigo-50 text-brand-deep'
                  : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 lg:bg-transparent'
              "
              @click="navigateTo(root.path)"
            >
              <Home v-if="root.id === 'home'" class="h-3.5 w-3.5 shrink-0 text-brand-indigo" />
              <Folder v-else class="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span class="max-w-[140px] truncate lg:max-w-none">{{ root.label }}</span>
            </button>
          </div>
        </div>

        <div
          class="flex min-h-0 flex-1 flex-col"
          :class="quickRoots.length > 0 ? 'mt-2.5 border-t border-slate-100 pt-2.5 lg:mt-3 lg:pt-3' : ''"
        >
          <div class="flex items-center justify-between px-1.5 pb-1.5">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {{ isElectronApp ? 'Drives & Pinned' : 'Connected Folders' }}
            </p>
            <span class="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
              {{ driveRoots.length }}
            </span>
          </div>

          <!-- Compact Filter Input when > 6 Folders Connected -->
          <div v-if="driveRoots.length > 6" class="relative mb-2 px-0.5">
            <Search class="pointer-events-none absolute top-1/2 left-2.5 h-3 w-3 -translate-y-1/2 text-slate-400" />
            <input
              v-model="sidebarSearch"
              type="search"
              placeholder="Find folder..."
              class="w-full rounded-lg border border-slate-200/90 bg-slate-50 py-1 pr-2 pl-7 text-[11px] font-medium text-slate-800 placeholder:text-slate-400 focus:border-brand-indigo focus:bg-white focus:outline-none"
            />
          </div>

          <!-- Horizontal Pills on Mobile, Independently Scrollable Vertical List on Desktop -->
          <div class="flex min-h-0 flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-1 lg:flex-col lg:gap-1 lg:overflow-x-hidden lg:overflow-y-auto lg:pr-0.5">
            <div
              v-for="root in visibleDriveRoots"
              :key="root.id"
              class="group flex shrink-0 items-center gap-1 rounded-full border transition-colors lg:rounded-xl lg:border-0"
              :class="
                currentPath === root.path
                  ? 'border-indigo-200 bg-indigo-50 text-brand-deep'
                  : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 lg:bg-transparent'
              "
            >
              <button
                type="button"
                class="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-left text-xs font-semibold lg:gap-2"
                :title="root.label"
                @click="navigateTo(root.path)"
              >
                <HardDrive v-if="root.kind === 'drive'" class="h-3.5 w-3.5 shrink-0 text-slate-500" />
                <FolderOpen v-else class="h-3.5 w-3.5 shrink-0 text-brand-indigo" />
                <span class="max-w-[130px] truncate lg:max-w-none">{{ root.label }}</span>
              </button>
              <button
                v-if="root.kind === 'mounted'"
                type="button"
                title="Disconnect folder"
                class="mr-1 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-opacity hover:bg-rose-100 hover:text-rose-600 lg:mr-1.5 lg:rounded-md lg:opacity-0 lg:group-hover:opacity-100"
                @click.stop="removeMountedRoot(root.path)"
              >
                <X class="h-3 w-3" />
              </button>
            </div>

            <p
              v-if="filteredDriveRoots.length === 0"
              class="px-2 py-3 text-center text-[11px] font-medium text-slate-400"
            >
              No matching folders
            </p>
          </div>

          <!-- Show All / Show Less Toggle when > 12 Folders -->
          <button
            v-if="!sidebarSearch.trim() && (hiddenDriveRootsCount > 0 || (showAllConnected && driveRoots.length > MAX_VISIBLE_ROOTS))"
            type="button"
            class="mt-2 shrink-0 cursor-pointer rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-center text-[11px] font-bold text-slate-600 transition-colors hover:border-brand-indigo/40 hover:bg-indigo-50/60 hover:text-brand-deep"
            @click="showAllConnected = !showAllConnected"
          >
            {{ showAllConnected ? 'Show less' : `Show +${hiddenDriveRootsCount} more` }}
          </button>
        </div>
      </aside>

      <!-- Main Explorer Canvas + Optional Quick Preview -->
      <div class="flex min-w-0 flex-col gap-4">
        <!-- Toolbar: Back / Up / Breadcrumbs / Search / View Toggle -->
        <div class="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
          <div class="flex flex-wrap items-center gap-2">
            <!-- Nav Controls -->
            <div class="flex items-center gap-1">
              <button
                type="button"
                title="Back"
                :disabled="!canGoBack"
                class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                @click="goBack"
              >
                <ArrowLeft class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Up one folder"
                :disabled="!parentPath"
                class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                @click="goUp"
              >
                <ArrowUp class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Refresh folder"
                class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100"
                @click="navigateTo(currentPath, false)"
              >
                <RefreshCw class="h-3.5 w-3.5" :class="isLoading ? 'animate-spin' : ''" />
              </button>
            </div>

            <!-- Breadcrumb Path Bar -->
            <nav
              aria-label="Folder path"
              class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-xs"
            >
              <template v-for="(crumb, idx) in breadcrumbs" :key="crumb.path">
                <ChevronRight v-if="idx > 0" class="h-3.5 w-3.5 shrink-0 text-slate-300" />
                <button
                  type="button"
                  class="shrink-0 cursor-pointer rounded-md px-1.5 py-0.5 font-semibold transition-colors hover:bg-white hover:text-brand-deep"
                  :class="idx === breadcrumbs.length - 1 ? 'text-slate-900' : 'text-slate-500'"
                  @click="navigateTo(crumb.path)"
                >
                  {{ crumb.label }}
                </button>
              </template>
            </nav>

            <!-- Search Input -->
            <div class="relative w-full sm:w-52">
              <Search class="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                v-model="searchText"
                type="search"
                placeholder="Search files & folders..."
                class="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
            </div>

            <!-- View Switcher -->
            <div class="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                title="Grid view"
                class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors"
                :class="viewMode === 'grid' ? 'bg-white text-brand-deep shadow-2xs' : 'text-slate-500'"
                @click="viewMode = 'grid'"
              >
                <LayoutGrid class="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="List view"
                class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors"
                :class="viewMode === 'list' ? 'bg-white text-brand-deep shadow-2xs' : 'text-slate-500'"
                @click="viewMode = 'list'"
              >
                <List class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <!-- Filter Pills, Multi-Select Controls & Counts -->
          <div class="mt-2.5 flex flex-col gap-2 border-t border-slate-100 pt-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div class="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
              <button
                v-for="tab in [
                  { id: 'all', label: 'All' },
                  { id: 'folder', label: 'Folders' },
                  { id: 'image', label: 'Images' },
                  { id: 'document', label: 'Docs & PDFs' },
                  { id: 'video', label: 'Videos' },
                  { id: 'code', label: 'Code' },
                ] as const"
                :key="tab.id"
                type="button"
                class="shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors"
                :class="
                  filterKind === tab.id
                    ? 'bg-brand-deep text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                "
                @click="filterKind = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                v-if="filteredEntries.length > 0"
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-brand-indigo/40 hover:bg-indigo-50/60 hover:text-brand-deep"
                @click="toggleSelectAll"
              >
                <CheckSquare v-if="allVisibleSelected" class="h-3 w-3 text-brand-indigo" />
                <Square v-else class="h-3 w-3 text-slate-400" />
                <span>{{ allVisibleSelected ? 'Deselect All' : 'Select All' }}</span>
              </button>
              <button
                v-if="folderCount > 0 && !allVisibleSelected"
                type="button"
                class="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
                @click="selectAllFolders"
              >
                Select Folders ({{ folderCount }})
              </button>
              <span class="text-[11px] font-medium text-slate-400">
                {{ folderCount }} folders · {{ fileCount }} files
              </span>
            </div>
          </div>

          <!-- Active Multi-Select Action Bar -->
          <div
            v-if="selectedEntries.length > 0"
            class="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs"
          >
            <span class="font-bold text-brand-deep">
              {{ selectedEntries.length }} selected
            </span>
            <div class="flex flex-wrap items-center gap-2">
              <BaseButton
                v-if="selectedFolderCount > 0"
                variant="secondary"
                size="sm"
                @click="pinSelectedFolders(selectedEntries).then(() => clearSelection())"
              >
                <FolderPlus class="h-3.5 w-3.5" />
                <span>Pin {{ selectedFolderCount }} {{ selectedFolderCount === 1 ? 'Folder' : 'Folders' }}</span>
              </BaseButton>
              <BaseButton
                variant="primary"
                size="sm"
                :loading="isSavingToVault"
                @click="saveBatchToVault"
              >
                <BookmarkPlus class="h-3.5 w-3.5" />
                <span>Save Selected to Vault</span>
              </BaseButton>
              <BaseButton variant="ghost" size="sm" @click="clearSelection">
                Clear
              </BaseButton>
            </div>
          </div>
        </div>

        <!-- Files Area + Preview Split (Natural mobile flow + desktop split) -->
        <div
          class="grid gap-4"
          :class="selectedEntry ? 'xl:grid-cols-[minmax(0,1fr)_360px]' : 'grid-cols-1'"
        >
          <!-- File List / Grid Container (Natural scroll on mobile, height-capped on lg+) -->
          <div class="flex min-h-[280px] flex-col rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4 lg:max-h-[calc(100vh-16rem)] lg:min-h-[340px]">
            <div v-if="isLoading" class="flex h-64 items-center justify-center gap-2 text-xs font-semibold text-slate-400">
              <Loader2 class="h-4 w-4 animate-spin text-brand-indigo" />
              <span>Reading local folder…</span>
            </div>

            <div
              v-else-if="filteredEntries.length === 0"
              class="flex h-64 flex-col items-center justify-center text-center"
            >
              <FolderOpen class="h-9 w-9 text-slate-300" />
              <p class="mt-2 text-sm font-bold text-slate-700">No items here</p>
              <p class="mt-0.5 text-xs text-slate-400">Try another filter or open a different folder.</p>
            </div>

            <!-- Visual Grid View (Lazy-loads 50 items per scroll chunk) -->
            <div
              v-else-if="viewMode === 'grid'"
              class="min-h-0 flex-1 overflow-y-auto pr-1"
              @scroll="handleEntriesScroll"
            >
              <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                <div
                  v-for="item in visibleEntries"
                  :key="item.id"
                  class="group relative flex cursor-pointer flex-col items-start rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:border-brand-indigo/40 hover:shadow-xs"
                  :class="
                    selectedSet.has(item.id) || selectedEntry?.id === item.id
                      ? 'border-brand-indigo bg-indigo-50/45 ring-2 ring-brand-indigo/15'
                      : 'border-slate-200/80 bg-white'
                  "
                  @click="handleItemClick(item, $event)"
                >
                  <!-- Multi-Select Checkbox -->
                  <button
                    type="button"
                    :aria-label="`Select ${item.name}`"
                    class="absolute top-2.5 right-2.5 z-10 flex h-5 w-5 cursor-pointer items-center justify-center rounded-md border transition-all"
                    :class="
                      selectedSet.has(item.id)
                        ? 'border-brand-indigo bg-brand-indigo text-white opacity-100'
                        : selectedEntries.length > 0
                          ? 'border-slate-300 bg-white text-transparent opacity-100 hover:border-brand-indigo'
                          : 'border-slate-300 bg-white text-transparent opacity-0 group-hover:opacity-100 hover:border-brand-indigo'
                    "
                    @click.stop="toggleSelectItem(item)"
                  >
                    <Check class="h-3 w-3" />
                  </button>

                  <div class="flex w-full items-center justify-between pr-6">
                    <span
                      class="flex h-9 w-9 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                      :class="getEntryColorClass(item.kind)"
                    >
                      <component :is="getEntryIcon(item.kind)" class="h-4.5 w-4.5" />
                    </span>
                    <span
                      v-if="!item.isDirectory && item.ext"
                      class="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500"
                    >
                      {{ item.ext }}
                    </span>
                  </div>
                  <p class="mt-2.5 w-full truncate text-xs font-bold text-slate-900" :title="item.name">
                    {{ item.name }}
                  </p>
                  <p class="mt-0.5 text-[10px] font-medium text-slate-400">
                    {{ item.isDirectory ? 'Folder' : formatExplorerSize(item.sizeBytes) }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Compact List View (Lazy-loads 50 items per scroll chunk) -->
            <div
              v-else
              class="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto pr-1"
              @scroll="handleEntriesScroll"
            >
              <div
                v-for="item in visibleEntries"
                :key="item.id"
                class="group flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-slate-50"
                :class="selectedSet.has(item.id) || selectedEntry?.id === item.id ? 'bg-indigo-50/60' : ''"
                @click="handleItemClick(item, $event)"
              >
                <button
                  type="button"
                  :aria-label="`Select ${item.name}`"
                  class="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors"
                  :class="
                    selectedSet.has(item.id)
                      ? 'border-brand-indigo bg-brand-indigo text-white'
                      : 'border-slate-300 bg-white text-transparent hover:border-brand-indigo'
                  "
                  @click.stop="toggleSelectItem(item)"
                >
                  <Check class="h-3 w-3" />
                </button>
                <span
                  class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  :class="getEntryColorClass(item.kind)"
                >
                  <component :is="getEntryIcon(item.kind)" class="h-4 w-4" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-xs font-bold text-slate-900">{{ item.name }}</p>
                  <p class="text-[10px] text-slate-400">
                    {{ item.isDirectory ? 'Folder' : (item.ext ? item.ext.toUpperCase() : 'File') }}
                  </p>
                </div>
                <span class="hidden text-[11px] font-medium text-slate-500 sm:inline">
                  {{ formatExplorerSize(item.sizeBytes) }}
                </span>
                <span class="hidden w-24 text-right text-[11px] text-slate-400 md:inline">
                  {{ formatExplorerDate(item.modifiedMs) }}
                </span>
              </div>
            </div>

            <!-- Lazy Load Next 50 Items Bar -->
            <div
              v-if="remainingEntriesCount > 0"
              class="mt-3 flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]"
            >
              <span class="font-medium text-slate-400">
                Showing {{ visibleEntries.length }} of {{ filteredEntries.length }}
              </span>
              <button
                type="button"
                class="cursor-pointer rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-1 font-bold text-slate-700 transition-colors hover:border-brand-indigo/40 hover:bg-indigo-50/60 hover:text-brand-deep"
                @click="loadMoreEntries"
              >
                Load next {{ Math.min(LAZY_CHUNK_SIZE, remainingEntriesCount) }} (+{{ remainingEntriesCount }} left)
              </button>
            </div>
          </div>

          <!-- Mobile/Tablet Backdrop for Quick Preview Sheet -->
          <div
            v-if="selectedEntry"
            class="fixed inset-0 z-[72] bg-slate-950/40 backdrop-blur-xs xl:hidden"
            @click="selectedEntry = null"
          />

          <!-- Quick Preview Inspector (Bottom sheet on mobile/tablet, sticky right rail on xl+) -->
          <aside
            v-if="selectedEntry"
            class="fixed inset-x-3 bottom-[88px] z-[73] flex max-h-[68dvh] flex-col overflow-y-auto rounded-3xl border border-slate-200/90 bg-white p-4 shadow-[0_24px_60px_-14px_rgba(15,23,42,0.35)] xl:static xl:z-auto xl:max-h-[calc(100vh-16rem)] xl:rounded-2xl xl:shadow-2xs xl:sticky xl:top-20 xl:self-start"
          >
            <div class="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div class="min-w-0">
                <p class="truncate text-xs font-extrabold text-slate-950" :title="selectedEntry.name">
                  {{ selectedEntry.name }}
                </p>
                <p class="mt-0.5 text-[10px] font-medium text-slate-400">
                  {{ formatExplorerSize(selectedEntry.sizeBytes) }} · {{ formatExplorerDate(selectedEntry.modifiedMs) }}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                class="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                @click="selectedEntry = null"
              >
                <X class="h-3.5 w-3.5" />
              </button>
            </div>

            <!-- Live Preview Content -->
            <div class="my-3 flex-1 overflow-hidden">
              <div v-if="isLoadingPreview" class="flex h-44 items-center justify-center text-xs text-slate-400">
                <Loader2 class="h-4 w-4 animate-spin text-brand-indigo" />
              </div>

              <img
                v-else-if="preview?.kind === 'image' && (preview.dataUrl || preview.objectUrl)"
                :src="preview.dataUrl || preview.objectUrl"
                :alt="selectedEntry.name"
                loading="lazy"
                class="max-h-64 w-full rounded-xl border border-slate-200 object-contain bg-slate-50"
              />

              <iframe
                v-else-if="preview?.kind === 'pdf' && preview.objectUrl"
                :src="preview.objectUrl"
                title="PDF preview"
                class="h-64 w-full rounded-xl border border-slate-200"
              />

              <pre
                v-else-if="preview?.kind === 'text'"
                class="max-h-64 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100"
              >{{ preview.text }}</pre>

              <div
                v-else
                class="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center"
              >
                <component :is="getEntryIcon(selectedEntry.kind)" class="h-8 w-8 text-slate-400" />
                <p class="mt-2 text-xs font-semibold text-slate-600">
                  {{ selectedEntry.ext ? `.${selectedEntry.ext.toUpperCase()} file` : 'Local file' }}
                </p>
                <p class="mt-0.5 text-[10px] text-slate-400">Click Open File to launch in your default app.</p>
              </div>
            </div>

            <!-- Inspector Actions -->
            <div class="space-y-2 border-t border-slate-100 pt-3">
              <BaseButton
                variant="primary"
                size="sm"
                full-width
                :loading="isSavingToVault"
                @click="saveSelectedToVault"
              >
                <BookmarkPlus class="h-3.5 w-3.5" />
                <span>Save to Memory Vault</span>
              </BaseButton>

              <div class="flex gap-2">
                <BaseButton
                  variant="secondary"
                  size="sm"
                  full-width
                  @click="openWithOsApp(selectedEntry)"
                >
                  <ExternalLink class="h-3.5 w-3.5" />
                  <span>Open File</span>
                </BaseButton>

                <BaseButton
                  v-if="isElectronApp"
                  variant="ghost"
                  size="sm"
                  title="Show in OS Explorer"
                  @click="revealInOs(selectedEntry)"
                >
                  <FolderOpen class="h-3.5 w-3.5" />
                </BaseButton>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  </div>
</template>
