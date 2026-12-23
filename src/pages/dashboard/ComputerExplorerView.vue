<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Archive,
  ArrowLeft,
  ArrowUp,
  BookmarkPlus,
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
const isSavingToVault = ref(false)

const quickRoots = computed(() => roots.value.filter((r) => r.kind === 'quick'))
const driveRoots = computed(() => roots.value.filter((r) => r.kind === 'drive' || r.kind === 'mounted'))

const filteredEntries = computed(() => {
  const q = searchText.value.trim().toLowerCase()
  return entries.value.filter((item) => {
    if (filterKind.value !== 'all' && item.kind !== filterKind.value) return false
    if (q && !item.name.toLowerCase().includes(q)) return false
    return true
  })
})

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
      <div>
        <div class="flex flex-wrap items-center gap-2.5">
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-slate-950">
            My Computer
          </h1>
          <span
            class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700"
          >
            <ShieldCheck class="h-3.5 w-3.5" />
            Strictly Local · Never Uploaded
          </span>
        </div>
        <p class="mt-0.5 text-xs font-medium text-slate-500">
          Visually browse, preview, and navigate your laptop files directly inside WhatWasIT? without opening File Explorer.
        </p>
      </div>

      <div v-if="permissionGranted" class="flex flex-wrap items-center gap-2">
        <BaseButton
          v-if="!isElectronApp && isBrowserFsSupported"
          variant="secondary"
          size="sm"
          @click="mountBrowserFolder"
        >
          <FolderPlus class="h-3.5 w-3.5" />
          <span>Connect Folder</span>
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

    <!-- ==================== PERMISSION GATE SCREEN ==================== -->
    <section
      v-if="!permissionGranted"
      class="mx-auto max-w-2xl rounded-3xl border border-slate-200/90 bg-white p-7 text-center shadow-[0_18px_50px_-24px_rgba(15,23,42,0.2)] sm:p-10"
    >
      <div
        class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-deep via-brand-indigo to-brand-purple text-white shadow-[0_14px_30px_-10px_rgba(79,70,229,0.5)]"
      >
        <Laptop class="h-8 w-8" />
      </div>

      <h2 class="font-display mt-5 text-xl font-extrabold text-slate-950 sm:text-2xl">
        {{
          needsBrowserResume
            ? 'Resume Local Computer Access'
            : 'Connect Your Computer Files Locally'
        }}
      </h2>

      <p class="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-500">
        <template v-if="isElectronApp">
          Grant one-time permission to visually explore all your laptop drives and folders
          (Desktop, Documents, Downloads, Pictures, C:\, D:\) directly here — strictly offline on your device.
        </template>
        <template v-else-if="needsBrowserResume">
          Your previously connected local folders are ready. Click below to re-confirm local read permission for this session.
        </template>
        <template v-else>
          Grant permission to connect your computer folders and navigate subfolders, images, PDFs, and notes visually without switching to your OS File Manager.
        </template>
      </p>

      <!-- Privacy Guarantee Pills -->
      <div class="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-slate-600">
        <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
          <ShieldCheck class="h-3.5 w-3.5 text-emerald-600" />
          100% Local-Only
        </span>
        <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
          <Lock class="h-3.5 w-3.5 text-brand-indigo" />
          Permission Required
        </span>
        <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
          <HardDrive class="h-3.5 w-3.5 text-slate-600" />
          Revoke Anytime
        </span>
      </div>

      <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
        <BaseButton
          v-if="needsBrowserResume"
          variant="primary"
          size="lg"
          sheen
          @click="resumeBrowserPermission"
        >
          <ShieldCheck class="relative h-4.5 w-4.5" />
          <span class="relative">Resume Local Permission</span>
        </BaseButton>

        <BaseButton
          v-else
          variant="primary"
          size="lg"
          sheen
          :disabled="!isElectronApp && !isBrowserFsSupported"
          @click="grantPermission"
        >
          <HardDrive class="relative h-4.5 w-4.5" />
          <span class="relative">
            {{ isElectronApp ? 'Grant Laptop File Access' : 'Connect Computer Folders' }}
          </span>
        </BaseButton>

        <BaseButton
          v-if="needsBrowserResume"
          variant="secondary"
          size="lg"
          @click="mountBrowserFolder"
        >
          <FolderPlus class="h-4 w-4" />
          <span>Add Another Folder</span>
        </BaseButton>
      </div>

      <p
        v-if="!isElectronApp && !isBrowserFsSupported"
        class="mt-4 text-xs font-semibold text-rose-600"
      >
        Your current browser does not support direct local folder browsing. Open in Chrome, Edge, or the WhatWasIT? Desktop App.
      </p>
    </section>

    <!-- ==================== VISUAL COMPUTER FILE EXPLORER ==================== -->
    <div
      v-else
      class="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]"
    >
      <!-- Left Sidebar: Quick Access & Drives -->
      <aside class="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs">
        <div v-if="quickRoots.length > 0">
          <p class="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Quick Access
          </p>
          <div class="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            <button
              v-for="root in quickRoots"
              :key="root.id"
              type="button"
              class="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors"
              :class="
                currentPath === root.path
                  ? 'bg-indigo-50 text-brand-deep'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              "
              @click="navigateTo(root.path)"
            >
              <Home v-if="root.id === 'home'" class="h-3.5 w-3.5 shrink-0 text-brand-indigo" />
              <Folder v-else class="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span class="truncate">{{ root.label }}</span>
            </button>
          </div>
        </div>

        <div :class="quickRoots.length > 0 ? 'mt-4 border-t border-slate-100 pt-3' : ''">
          <p class="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {{ isElectronApp ? 'Drives' : 'Connected Folders' }}
          </p>
          <div class="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            <button
              v-for="root in driveRoots"
              :key="root.id"
              type="button"
              class="flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors"
              :class="
                currentPath === root.path
                  ? 'bg-indigo-50 text-brand-deep'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              "
              @click="navigateTo(root.path)"
            >
              <HardDrive v-if="root.kind === 'drive'" class="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <FolderOpen v-else class="h-3.5 w-3.5 shrink-0 text-brand-indigo" />
              <span class="truncate">{{ root.label }}</span>
            </button>
          </div>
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
                placeholder="Filter this folder..."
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

          <!-- Filter Pills & Counts -->
          <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div class="flex flex-wrap gap-1.5">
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
                class="cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors"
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

            <span class="text-[11px] font-medium text-slate-400">
              {{ folderCount }} folders · {{ fileCount }} files
            </span>
          </div>
        </div>

        <!-- Files Area + Preview Split -->
        <div
          class="grid gap-4"
          :class="selectedEntry ? 'xl:grid-cols-[minmax(0,1fr)_320px]' : 'grid-cols-1'"
        >
          <!-- File List / Grid Container -->
          <div class="min-h-[380px] rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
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

            <!-- Visual Grid View -->
            <div
              v-else-if="viewMode === 'grid'"
              class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5"
            >
              <button
                v-for="item in filteredEntries"
                :key="item.id"
                type="button"
                class="group flex cursor-pointer flex-col items-start rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:border-brand-indigo/40 hover:shadow-xs"
                :class="
                  selectedEntry?.id === item.id
                    ? 'border-brand-indigo bg-indigo-50/40 ring-2 ring-brand-indigo/15'
                    : 'border-slate-200/80 bg-white'
                "
                @click="selectEntry(item)"
              >
                <div class="flex w-full items-center justify-between">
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
              </button>
            </div>

            <!-- Compact List View -->
            <div v-else class="divide-y divide-slate-100">
              <button
                v-for="item in filteredEntries"
                :key="item.id"
                type="button"
                class="flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-slate-50"
                :class="selectedEntry?.id === item.id ? 'bg-indigo-50/60' : ''"
                @click="selectEntry(item)"
              >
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
              </button>
            </div>
          </div>

          <!-- Right Quick Preview Inspector -->
          <aside
            v-if="selectedEntry"
            class="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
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
