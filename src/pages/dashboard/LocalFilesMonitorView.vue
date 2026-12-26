<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Archive,
  Calendar,
  ExternalLink,
  FileText,
  Film,
  Folder,
  FolderCheck,
  FolderOpen,
  FolderSync,
  Image as ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unplug,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import {
  formatBytesCompact,
  useFileOrganizer,
  type OrganizedFileEntry,
  type OrganizeMode,
} from '@/composables/useFileOrganizer'
import { useVaultStore } from '@/composables/useVaultStore'

const {
  organizerPrefs,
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
  availableFolders,
  availableMonths,
  updateOrganizerPrefs,
  addNameRule,
  removeNameRule,
  editOrganizedFile,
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

// Custom Organization Rules Panel
const isRulesPanelOpen = ref(false)
const draftRootFolder = ref(organizerPrefs.value.rootFolderName)
const newRuleKeyword = ref('')
const newRuleFolder = ref('')

// Custom File Editing Modal (Rename + Move Folder on Disk)
const editingFile = ref<OrganizedFileEntry | null>(null)
const editFileNameDraft = ref('')
const editFileFolderDraft = ref('')
const isSavingFileEdit = ref(false)

const organizeModes: Array<{ id: OrganizeMode; label: string; desc: string }> = [
  {
    id: 'by-name',
    label: 'By Name (Custom Rules & A–Z)',
    desc: 'Matches your custom keywords first, then groups alphabetically A–Z. Keeps original filenames.',
  },
  {
    id: 'by-type',
    label: 'By File Type',
    desc: 'Groups PDFs, Images, Videos, and Archives without date folders or timestamp prefixes.',
  },
  {
    id: 'by-date-type',
    label: 'By Date & Type',
    desc: 'Creates YYYY-MM / Category folders with optional sequential date prefixes.',
  },
]

async function handleSelectMode(mode: OrganizeMode) {
  await updateOrganizerPrefs({
    mode,
    addDatePrefix: mode === 'by-date-type' ? organizerPrefs.value.addDatePrefix : false,
  })
}

async function handleSaveRootFolder() {
  await updateOrganizerPrefs({ rootFolderName: draftRootFolder.value })
  draftRootFolder.value = organizerPrefs.value.rootFolderName
}

async function handleAddRule() {
  if (!newRuleKeyword.value.trim() || !newRuleFolder.value.trim()) return
  await addNameRule(newRuleKeyword.value, newRuleFolder.value)
  newRuleKeyword.value = ''
  newRuleFolder.value = ''
}

function openEditFileModal(file: OrganizedFileEntry) {
  editingFile.value = file
  editFileNameDraft.value = file.organizedName
  editFileFolderDraft.value = file.category
}

async function handleSaveFileEdit() {
  if (!editingFile.value) return
  isSavingFileEdit.value = true
  try {
    const ok = await editOrganizedFile(editingFile.value, {
      newName: editFileNameDraft.value,
      newFolder: editFileFolderDraft.value,
    })
    if (ok) {
      editingFile.value = null
    }
  } finally {
    isSavingFileEdit.value = false
  }
}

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

const pageLimitOptions: BaseSelectOption[] = [
  { value: '30', label: '30 files' },
  { value: '50', label: '50 files' },
  { value: '100', label: '100 files' },
  { value: '200', label: '200 files' },
  { value: 'all', label: 'All files' },
]

const selectedPageLimit = ref('30')
const visibleFileLimit = ref(30)

const activeChunkSize = computed(() =>
  selectedPageLimit.value === 'all'
    ? filteredFiles.value.length
    : Number(selectedPageLimit.value) || 30,
)

const visibleFiles = computed(() => {
  if (selectedPageLimit.value === 'all') return filteredFiles.value
  return filteredFiles.value.slice(0, visibleFileLimit.value)
})

const remainingFilesCount = computed(() =>
  Math.max(0, filteredFiles.value.length - visibleFiles.value.length),
)

watch([selectedCategory, selectedMonth, searchQuery, selectedPageLimit], () => {
  visibleFileLimit.value =
    selectedPageLimit.value === 'all'
      ? filteredFiles.value.length
      : Number(selectedPageLimit.value) || 30
})

function loadMoreFiles() {
  if (remainingFilesCount.value > 0) {
    visibleFileLimit.value += activeChunkSize.value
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
      return { icon: Folder, bg: 'bg-indigo-50/70 text-brand-deep border-indigo-200/70' }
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
        <h1
          class="font-display mt-1 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl"
        >
          Local Vault
        </h1>
        <p class="mt-0.5 text-xs text-slate-500">
          Organize your device files by custom name rules, A–Z folders, file type, or date — and
          rename or move files anytime.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <BaseButton variant="secondary" size="sm" @click="isRulesPanelOpen = !isRulesPanelOpen">
          <SlidersHorizontal class="h-3.5 w-3.5 text-brand-indigo" />
          <span>{{ isRulesPanelOpen ? 'Hide Rules' : 'Customize Rules' }}</span>
        </BaseButton>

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

    <!-- Custom Organization Rules & Naming Panel -->
    <section
      v-if="isRulesPanelOpen"
      class="rounded-3xl border border-indigo-200/80 bg-white p-5 shadow-xs sm:p-6"
    >
      <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 class="font-display text-base font-extrabold text-slate-950">
            Custom Organization Rules
          </h2>
          <p class="mt-0.5 text-xs text-slate-500">
            Choose how files are grouped, customize your root folder name, and add keyword-to-folder
            rules.
          </p>
        </div>
        <button
          type="button"
          aria-label="Close rules panel"
          class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          @click="isRulesPanelOpen = false"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <!-- Mode Cards -->
      <div class="mt-4 grid gap-3 md:grid-cols-3">
        <button
          v-for="mode in organizeModes"
          :key="mode.id"
          type="button"
          class="cursor-pointer rounded-2xl border p-4 text-left transition-all"
          :class="
            organizerPrefs.mode === mode.id
              ? 'border-brand-indigo bg-indigo-50/50 ring-2 ring-brand-indigo/15'
              : 'border-slate-200 bg-white hover:border-slate-300'
          "
          @click="handleSelectMode(mode.id)"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-slate-900">{{ mode.label }}</span>
            <span
              class="h-2.5 w-2.5 shrink-0 rounded-full"
              :class="organizerPrefs.mode === mode.id ? 'bg-brand-indigo' : 'bg-slate-200'"
            />
          </div>
          <p class="mt-1.5 text-[11px] leading-relaxed text-slate-500">{{ mode.desc }}</p>
        </button>
      </div>

      <!-- Root Folder Name + Filename Prefix Toggles -->
      <div class="mt-5 grid gap-4 md:grid-cols-2">
        <div class="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
          <label class="text-xs font-bold text-slate-700">Output Root Folder Name</label>
          <p class="mt-0.5 text-[11px] text-slate-500">
            Folder created inside your connected directory (replaces default "WhatWasIT-Organized").
          </p>
          <div class="mt-2.5 flex items-center gap-2">
            <input
              v-model="draftRootFolder"
              type="text"
              placeholder="e.g., Organized-Files"
              class="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:outline-none"
            />
            <BaseButton variant="primary" size="sm" @click="handleSaveRootFolder">
              Save
            </BaseButton>
          </div>
        </div>

        <div
          class="flex flex-col justify-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4"
        >
          <label class="flex cursor-pointer items-center justify-between gap-3">
            <div>
              <span class="block text-xs font-bold text-slate-800"
                >Add Date Prefix to Filenames</span
              >
              <span class="block text-[11px] text-slate-500">
                Off = keeps original filename. On = prepends
                <code class="font-mono">YYYY-MM-DD_001_</code>.
              </span>
            </div>
            <input
              type="checkbox"
              :checked="organizerPrefs.addDatePrefix"
              class="h-4 w-4 accent-brand-indigo"
              @change="
                updateOrganizerPrefs({ addDatePrefix: ($event.target as HTMLInputElement).checked })
              "
            />
          </label>

          <label
            v-if="organizerPrefs.mode === 'by-name'"
            class="flex cursor-pointer items-center justify-between gap-3 border-t border-slate-200/70 pt-3"
          >
            <div>
              <span class="block text-xs font-bold text-slate-800">Group Unmatched Files A–Z</span>
              <span class="block text-[11px] text-slate-500">
                Put files that don't match a keyword rule into A–Z folders (otherwise uses file
                type).
              </span>
            </div>
            <input
              type="checkbox"
              :checked="organizerPrefs.groupByFirstLetter"
              class="h-4 w-4 accent-brand-indigo"
              @change="
                updateOrganizerPrefs({
                  groupByFirstLetter: ($event.target as HTMLInputElement).checked,
                })
              "
            />
          </label>
        </div>
      </div>

      <!-- Custom Keyword -> Folder Rules (By Name Mode) -->
      <div v-if="organizerPrefs.mode === 'by-name'" class="mt-5 border-t border-slate-100 pt-4">
        <h3 class="text-xs font-extrabold tracking-wide text-slate-800 uppercase">
          Name Keyword Rules ({{ organizerPrefs.nameRules.length }})
        </h3>
        <p class="mt-0.5 text-[11px] text-slate-500">
          Comma-separated keywords matched against the filename (case-insensitive).
        </p>

        <div class="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            v-model="newRuleKeyword"
            type="text"
            placeholder="Keywords (e.g., invoice, receipt, billing)"
            class="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
          />
          <input
            v-model="newRuleFolder"
            type="text"
            placeholder="Target folder (e.g., Finance)"
            class="sm:w-52 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
          />
          <BaseButton variant="primary" size="sm" @click="handleAddRule">
            <Plus class="h-3.5 w-3.5" />
            <span>Add Rule</span>
          </BaseButton>
        </div>

        <div v-if="organizerPrefs.nameRules.length > 0" class="mt-3 flex flex-wrap gap-2">
          <div
            v-for="rule in organizerPrefs.nameRules"
            :key="rule.id"
            class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
          >
            <span class="font-medium text-slate-600">"{{ rule.keyword }}"</span>
            <span class="text-slate-400">→</span>
            <span class="font-extrabold text-brand-deep">{{ rule.folderName }}</span>
            <button
              type="button"
              aria-label="Remove rule"
              class="ml-1 cursor-pointer text-slate-400 hover:text-rose-600"
              @click="removeNameRule(rule.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Browser Security Notice (only shown in web browser, not in Electron Desktop App) -->
    <div
      v-if="!isElectronApp"
      class="rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-3 text-xs leading-relaxed text-slate-700"
    >
      <p class="font-bold text-brand-deep">
        Tip for Chrome / Edge users: Why browsers block the root
        <code class="rounded bg-white px-1 py-0.5 text-[11px]">Downloads</code> folder
      </p>
      <p class="mt-1 text-[11px] text-slate-600">
        Web browsers block direct access to the root <strong>Downloads</strong> folder (showing
        <em>"contains system files"</em>). To organize your root <strong>Downloads</strong> folder
        directly with 1 click and live background watching, use the
        <strong>WhatWasIT? Desktop App (Electron)</strong>. In the browser, pick a subfolder (e.g.
        <code class="rounded bg-white px-1 py-0.5 text-[10px]">Downloads/Inbox</code>) and set it as
        your browser's download location.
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
              Organized output:
              <code
                class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700"
                >{{ outputFolderLabel }}</code
              >
              <span v-if="lastScanAt"> · Last scan {{ lastScanAt }}</span>
            </p>
            <p v-else class="mt-1 text-xs text-slate-500">
              Structure created:
              <code class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700"
                >WhatWasIT-Organized / YYYY-MM / Category / YYYY-MM-DD_001_file.pdf</code
              >
            </p>
          </div>
        </div>

        <!-- Connection & Live Watch Controls -->
        <div class="flex flex-wrap items-center gap-3">
          <template v-if="isConnected">
            <!-- Live Auto-Watch Switch -->
            <div
              class="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5"
            >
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
              <span class="relative">{{
                isElectronApp ? 'Pick Custom Folder' : 'Connect Downloads / Device Folder'
              }}</span>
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
          v-for="cat in availableFolders"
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
              Total monitored size:
              <strong class="text-slate-700">{{ formatBytesCompact(totalSizeBytes) }}</strong>
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <div class="relative w-full sm:w-56">
              <Search
                class="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              />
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

            <div class="w-32">
              <BaseSelect
                id="org-limit-filter"
                v-model="selectedPageLimit"
                :options="pageLimitOptions"
                label="Show"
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
                    <span
                      class="rounded-md bg-slate-100 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-slate-600"
                    >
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
                  variant="ghost"
                  size="sm"
                  title="Rename or move file to another folder"
                  @click="openEditFileModal(file)"
                >
                  <Pencil class="h-3.5 w-3.5 text-slate-500" />
                  <span class="hidden sm:inline">Edit</span>
                </BaseButton>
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
              Load next {{ Math.min(activeChunkSize, remainingFilesCount) }} (+{{
                remainingFilesCount
              }}
              left)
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
            :class="
              autoWatchEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            "
          >
            <span
              class="h-1.5 w-1.5 rounded-full"
              :class="autoWatchEnabled ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'"
            />
            {{ autoWatchEnabled ? 'Watching' : 'Idle' }}
          </span>
        </div>

        <div
          v-if="recentActivity.length === 0"
          class="mt-5 rounded-2xl bg-slate-50/80 p-4 text-center"
        >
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
              → {{ ev.relativePath }}
            </p>
          </div>
        </div>
      </aside>
    </div>

    <!-- Custom Edit File Modal (Rename & Move Folder Directly on Device) -->
    <Teleport to="body">
      <div
        v-if="editingFile"
        class="fixed inset-0 z-[96] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Edit Local File"
      >
        <div class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs" @click="editingFile = null" />

        <div
          class="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        >
          <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
            <div class="flex items-center gap-2.5">
              <span
                class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-brand-deep"
              >
                <Pencil class="h-4 w-4" />
              </span>
              <div>
                <h2 class="font-display text-base font-extrabold text-slate-950">
                  Edit Local File
                </h2>
                <p class="text-xs text-slate-500">Rename or move this file to any custom folder.</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close edit modal"
              class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              @click="editingFile = null"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <form class="space-y-4 p-6" @submit.prevent="handleSaveFileEdit">
            <div>
              <label class="text-xs font-bold text-slate-700">File Name</label>
              <input
                v-model="editFileNameDraft"
                type="text"
                required
                class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label class="text-xs font-bold text-slate-700">Folder Name</label>
              <input
                v-model="editFileFolderDraft"
                type="text"
                required
                placeholder="Type an existing or new folder name..."
                class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
              <div v-if="availableFolders.length > 0" class="mt-2 flex flex-wrap gap-1.5">
                <button
                  v-for="folder in availableFolders.slice(0, 8)"
                  :key="`pick-${folder}`"
                  type="button"
                  class="cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors"
                  :class="
                    editFileFolderDraft === folder
                      ? 'bg-brand-deep text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-brand-deep'
                  "
                  @click="editFileFolderDraft = folder"
                >
                  {{ folder }}
                </button>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <BaseButton variant="secondary" size="sm" type="button" @click="editingFile = null">
                Cancel
              </BaseButton>
              <BaseButton variant="primary" size="sm" type="submit" :loading="isSavingFileEdit">
                {{ isSavingFileEdit ? 'Saving...' : 'Save Changes' }}
              </BaseButton>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
