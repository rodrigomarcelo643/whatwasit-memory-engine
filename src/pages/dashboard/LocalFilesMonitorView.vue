<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Archive,
  Calendar,
  ExternalLink,
  FileText,
  Film,
  FolderCheck,
  FolderOpen,
  FolderSync,
  HardDrive,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Unplug,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import {
  formatBytesCompact,
  ORGANIZED_CATEGORIES,
  useFileOrganizer,
  type OrganizedFileEntry,
} from '@/composables/useFileOrganizer'
import { useVaultStore } from '@/composables/useVaultStore'

const {
  isElectronApp,
  isBrowserFsSupported,
  isConnected,
  needsResume,
  connectionMode,
  sourceFolderLabel,
  outputFolderLabel,
  autoWatchEnabled,
  isScanning,
  organizedFiles,
  recentActivity,
  lastScanAt,
  organizerError,
  totalSizeBytes,
  categoryCounts,
  availableMonths,
  connectDefaultDownloads,
  pickFolderToOrganize,
  resumeBrowserFolder,
  scanAndOrganizeNow,
  toggleAutoWatch,
  openInOsExplorer,
  disconnectFolder,
} = useFileOrganizer()

const { addMemory, spaces } = useVaultStore()

const searchQuery = ref('')
const selectedCategory = ref('')
const selectedMonth = ref('')

const monthOptions = computed<BaseSelectOption[]>(() => [
  { value: '', label: 'All Dates' },
  ...availableMonths.value.map((m) => ({ value: m, label: m })),
])

const filteredFiles = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return organizedFiles.value.filter((f) => {
    if (selectedCategory.value && f.category !== selectedCategory.value) return false
    if (selectedMonth.value && f.monthFolder !== selectedMonth.value) return false
    if (!q) return true
    return (
      f.organizedName.toLowerCase().includes(q) ||
      f.originalName.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q) ||
      f.monthFolder.includes(q)
    )
  })
})

const LAZY_FILE_CHUNK = 50
const visibleFileLimit = ref(LAZY_FILE_CHUNK)

const visibleFiles = computed(() =>
  filteredFiles.value.slice(0, visibleFileLimit.value),
)

const remainingFilesCount = computed(() =>
  Math.max(0, filteredFiles.value.length - visibleFiles.value.length),
)

watch([selectedCategory, selectedMonth, searchQuery], () => {
  visibleFileLimit.value = LAZY_FILE_CHUNK
})

function loadMoreFiles() {
  if (remainingFilesCount.value > 0) {
    visibleFileLimit.value += LAZY_FILE_CHUNK
  }
}

function categoryMeta(cat: string) {
  switch (cat) {
    case 'PDFs & Documents':
      return { icon: FileText, bg: 'bg-rose-50 text-rose-600 border-rose-200/70' }
    case 'Images & Screenshots':
      return { icon: ImageIcon, bg: 'bg-indigo-50 text-brand-indigo border-indigo-200/70' }
    case 'Videos & Audio':
      return { icon: Film, bg: 'bg-violet-50 text-violet-600 border-violet-200/70' }
    case 'Archives & Installers':
      return { icon: Archive, bg: 'bg-amber-50 text-amber-700 border-amber-200/70' }
    default:
      return { icon: HardDrive, bg: 'bg-slate-100 text-slate-600 border-slate-200/80' }
  }
}

function saveOrganizedFileToVault(file: OrganizedFileEntry) {
  const targetSpace =
    file.category === 'PDFs & Documents'
      ? spaces.value.find((s) => /learn|ojt|work|doc/i.test(s)) || spaces.value[0] || 'Personal'
      : spaces.value[0] || 'Personal'

  addMemory({
    title: file.originalName.replace(/\.[^/.]+$/, ''),
    category: targetSpace,
    source: `Device · ${file.category}`,
    notes: `Organized locally at ${file.relativePath} (${formatBytesCompact(file.sizeBytes)})`,
  })
}
</script>

<template>
  <div class="mx-auto w-full max-w-[1440px] space-y-6">
    <!-- Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="flex items-center gap-2 text-brand-indigo">
          <FolderSync class="h-4.5 w-4.5" />
          <span class="text-xs font-extrabold tracking-wide uppercase">Local Vault Storage</span>
        </div>
        <h1 class="font-display mt-1 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
          Local Vault
        </h1>
        <p class="mt-0.5 text-xs text-slate-500">
          Automatically sorts downloaded PDFs, PNGs, JPGs, videos, and archives into sequential date-categorized folders on your device.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <BaseButton
          v-if="isConnected"
          variant="primary"
          size="sm"
          sheen
          :loading="isScanning"
          @click="scanAndOrganizeNow"
        >
          <RefreshCw class="relative h-3.5 w-3.5" :class="isScanning ? 'animate-spin' : ''" />
          <span class="relative">{{ isScanning ? 'Organizing...' : 'Organize Now' }}</span>
        </BaseButton>

        <BaseButton
          v-if="isConnected && isElectronApp"
          variant="secondary"
          size="sm"
          @click="openInOsExplorer()"
        >
          <ExternalLink class="h-3.5 w-3.5 text-brand-indigo" />
          <span>Open Folder</span>
        </BaseButton>
      </div>
    </div>

    <!-- Browser Security Notice (only shown in web browser, not in Electron Desktop App) -->
    <div
      v-if="!isElectronApp"
      class="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-3 text-xs leading-relaxed text-slate-700"
    >
      <p class="font-bold text-brand-deep">
        Tip for Chrome / Edge users: Why browsers block the root <code class="rounded bg-white px-1 py-0.5 text-[11px]">Downloads</code> folder
      </p>
      <p class="mt-1 text-[11px] text-slate-600">
        Web browsers block direct access to the root <strong>Downloads</strong> folder (showing <em>"contains system files"</em>).
        To organize your root <strong>Downloads</strong> folder directly with 1 click and live background watching, use the <strong>WhatWasIT? Desktop App (Electron)</strong>.
        In the browser, pick a subfolder (e.g. <code class="rounded bg-white px-1 py-0.5 text-[10px]">Downloads/Inbox</code>) and set it as your browser's download location.
      </p>
    </div>

    <!-- Error Alert -->
    <div
      v-if="organizerError"
      role="alert"
      class="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
    >
      {{ organizerError }}
    </div>

    <!-- Device Connection & Auto-Watch Status Card -->
    <section
      data-tour="local-files-connect"
      class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
    >
      <div class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-start gap-3.5">
          <span
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            :class="
              isConnected
                ? 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70'
                : 'bg-indigo-50 text-brand-indigo ring-1 ring-indigo-200/70'
            "
          >
            <FolderCheck v-if="isConnected" class="h-5 w-5" />
            <FolderOpen v-else class="h-5 w-5" />
          </span>

          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-display text-base font-extrabold text-slate-950">
                {{
                  isConnected
                    ? `Connected: ${sourceFolderLabel}`
                    : needsResume
                      ? `Folder Linked: ${sourceFolderLabel}`
                      : 'Connect Your Device Downloads Folder'
                }}
              </h2>
              <span
                class="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                :class="
                  isConnected
                    ? 'bg-emerald-50 text-emerald-700'
                    : needsResume
                      ? 'bg-indigo-50 text-brand-deep'
                      : 'bg-amber-50 text-amber-700'
                "
              >
                {{
                  isConnected
                    ? connectionMode === 'electron'
                      ? 'Desktop Native Bridge'
                      : 'Browser Device Link'
                    : needsResume
                      ? 'Click Resume'
                      : 'Not Connected'
                }}
              </span>
            </div>

            <p v-if="isConnected" class="mt-1 text-xs text-slate-500">
              Organized output: <code class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">{{ outputFolderLabel }}</code>
              <span v-if="lastScanAt"> · Last scan {{ lastScanAt }}</span>
            </p>
            <p v-else class="mt-1 text-xs text-slate-500">
              Structure created: <code class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">WhatWasIT-Organized / YYYY-MM / Category / YYYY-MM-DD_001_file.pdf</code>
            </p>
          </div>
        </div>

        <!-- Connection & Live Watch Controls -->
        <div class="flex flex-wrap items-center gap-3">
          <template v-if="isConnected">
            <!-- Live Auto-Watch Switch -->
            <div class="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5">
              <span class="text-xs font-bold text-slate-700">Auto-Organize</span>
              <button
                type="button"
                role="switch"
                :aria-checked="autoWatchEnabled"
                class="relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200"
                :class="autoWatchEnabled ? 'bg-emerald-500' : 'bg-slate-300'"
                @click="toggleAutoWatch"
              >
                <span
                  class="pointer-events-none inline-block h-4.5 w-4.5 translate-y-0.5 rounded-full bg-white shadow-2xs transition-transform duration-200"
                  :class="autoWatchEnabled ? 'translate-x-5' : 'translate-x-0.5'"
                />
              </button>
            </div>

            <BaseButton variant="secondary" size="sm" @click="pickFolderToOrganize">
              Change Folder
            </BaseButton>

            <BaseButton
              variant="ghost"
              size="sm"
              class="hover:!bg-rose-50 hover:!text-rose-600"
              @click="disconnectFolder"
            >
              <Unplug class="h-3.5 w-3.5" />
              <span>Disconnect</span>
            </BaseButton>
          </template>

          <template v-else-if="needsResume">
            <BaseButton variant="primary" size="md" sheen @click="resumeBrowserFolder">
              <FolderCheck class="relative h-4 w-4" />
              <span class="relative">Resume Folder Access</span>
            </BaseButton>
            <BaseButton variant="secondary" size="md" @click="disconnectFolder">
              Unlink
            </BaseButton>
          </template>

          <template v-else>
            <BaseButton
              v-if="isElectronApp"
              variant="primary"
              size="md"
              sheen
              @click="connectDefaultDownloads"
            >
              <Sparkles class="relative h-4 w-4" />
              <span class="relative">Connect Downloads Folder</span>
            </BaseButton>
            <BaseButton
              :variant="isElectronApp ? 'secondary' : 'primary'"
              size="md"
              :sheen="!isElectronApp"
              :disabled="!isElectronApp && !isBrowserFsSupported"
              @click="pickFolderToOrganize"
            >
              <FolderOpen class="relative h-4 w-4" />
              <span class="relative">{{ isElectronApp ? 'Pick Custom Folder' : 'Connect Downloads / Device Folder' }}</span>
            </BaseButton>
          </template>
        </div>
      </div>

      <!-- Category Summary Cards -->
      <div
        data-tour="local-files-categories"
        class="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3 lg:grid-cols-5"
      >
        <button
          v-for="cat in ORGANIZED_CATEGORIES"
          :key="cat"
          type="button"
          class="flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition-all"
          :class="
            selectedCategory === cat
              ? 'border-brand-indigo bg-indigo-50/50 ring-2 ring-brand-indigo/15'
              : 'border-slate-200/80 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
          "
          @click="selectedCategory = selectedCategory === cat ? '' : cat"
        >
          <span
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
            :class="categoryMeta(cat).bg"
          >
            <component :is="categoryMeta(cat).icon" class="h-4 w-4" />
          </span>
          <div class="min-w-0">
            <p class="truncate text-[11px] font-bold text-slate-600">{{ cat }}</p>
            <p class="font-display text-lg font-extrabold text-slate-950">
              {{ categoryCounts[cat] ?? 0 }}
            </p>
          </div>
        </button>
      </div>
    </section>

    <!-- Main Monitor Table + Live Activity -->
    <div class="grid gap-6 xl:grid-cols-[1fr_320px]">
      <!-- Organized Files Sequential List -->
      <section
        data-tour="local-files-list"
        class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-display text-base font-extrabold text-slate-950">
              Organized Device Files ({{ filteredFiles.length }})
            </h2>
            <p class="text-xs text-slate-500">
              Total monitored size: <strong class="text-slate-700">{{ formatBytesCompact(totalSizeBytes) }}</strong>
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <div class="relative w-full sm:w-56">
              <Search class="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Search organized files..."
                class="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-8 text-xs font-medium text-slate-800 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
            </div>

            <div class="w-36">
              <BaseSelect
                id="org-month-filter"
                v-model="selectedMonth"
                :options="monthOptions"
                label="Date"
                :icon="Calendar"
              />
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div
          v-if="filteredFiles.length === 0"
          class="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center"
        >
          <FolderSync class="mx-auto h-9 w-9 text-slate-300" />
          <p class="mt-3 text-sm font-bold text-slate-800">
            {{ isConnected ? 'No organized files yet' : 'Connect a folder to start organizing' }}
          </p>
          <p class="mx-auto mt-1 max-w-md text-xs text-slate-500">
            {{
              isConnected
                ? 'Click "Organize Now" or turn on "Auto-Organize" to sort downloaded PDFs, PNGs, JPGs, and more into dated folders.'
                : 'Connect your Downloads folder so WhatWasIT? can keep all your downloaded files sequentially dated and categorized.'
            }}
          </p>
        </div>

        <!-- Organized File Rows (Lazy-loaded 50 items at a time) -->
        <div v-else class="mt-5">
          <div class="divide-y divide-slate-100 rounded-2xl border border-slate-200/80">
            <div
              v-for="file in visibleFiles"
              :key="file.id"
              class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50/70"
            >
              <div class="flex min-w-0 flex-1 items-center gap-3">
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                  :class="categoryMeta(file.category).bg"
                >
                  <component :is="categoryMeta(file.category).icon" class="h-4 w-4" />
                </span>

                <div class="min-w-0 flex-1">
                  <p class="truncate text-xs font-bold text-slate-900 sm:text-sm">
                    {{ file.organizedName }}
                  </p>
                  <div class="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span class="rounded-md bg-slate-100 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-slate-600">
                      {{ file.monthFolder }}
                    </span>
                    <span>{{ file.category }}</span>
                    <span>·</span>
                    <span>{{ formatBytesCompact(file.sizeBytes) }}</span>
                  </div>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-1.5">
                <BaseButton
                  variant="secondary"
                  size="sm"
                  title="Add reference to Memory Vault"
                  @click="saveOrganizedFileToVault(file)"
                >
                  <Plus class="h-3.5 w-3.5 text-brand-indigo" />
                  <span>Add to Vault</span>
                </BaseButton>
                <BaseButton
                  v-if="isElectronApp && file.fullPath"
                  variant="ghost"
                  size="sm"
                  title="Open file on device"
                  @click="openInOsExplorer(file.fullPath)"
                >
                  <ExternalLink class="h-3.5 w-3.5" />
                </BaseButton>
              </div>
            </div>
          </div>

          <div
            v-if="remainingFilesCount > 0"
            class="mt-3 flex items-center justify-between gap-2 px-1 text-xs"
          >
            <span class="font-medium text-slate-400">
              Showing {{ visibleFiles.length }} of {{ filteredFiles.length }} files
            </span>
            <BaseButton variant="secondary" size="sm" @click="loadMoreFiles">
              Load next {{ Math.min(LAZY_FILE_CHUNK, remainingFilesCount) }} (+{{ remainingFilesCount }} left)
            </BaseButton>
          </div>
        </div>
      </section>

      <!-- Live Activity Feed -->
      <aside class="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs sm:p-6">
        <div class="flex items-center justify-between">
          <h2 class="font-display text-sm font-extrabold text-slate-950">Live Activity</h2>
          <span
            class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold"
            :class="autoWatchEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'"
          >
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="autoWatchEnabled ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'"
            />
            {{ autoWatchEnabled ? 'Watching' : 'Idle' }}
          </span>
        </div>

        <div v-if="recentActivity.length === 0" class="mt-5 rounded-2xl bg-slate-50/80 p-4 text-center">
          <p class="text-xs font-semibold text-slate-600">No recent auto-sorted files</p>
          <p class="mt-1 text-[11px] text-slate-400">
            Newly downloaded PDFs, PNGs, and JPGs will stream here as they are organized.
          </p>
        </div>

        <div v-else class="mt-4 space-y-2.5">
          <div
            v-for="ev in recentActivity.slice(0, 10)"
            :key="ev.id"
            class="rounded-2xl border border-slate-100 bg-slate-50/70 p-3"
          >
            <p class="truncate text-xs font-bold text-slate-900">{{ ev.originalName }}</p>
            <p class="mt-0.5 truncate font-mono text-[10px] text-brand-indigo">
              → {{ ev.monthFolder }}/{{ ev.category }}
            </p>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
