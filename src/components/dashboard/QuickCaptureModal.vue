<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { animate } from 'framer-motion/dom'
import {
  Camera,
  CheckCircle2,
  Cloud,
  FileText,
  FolderSearch,
  Globe,
  HardDrive,
  Hash,
  ImagePlus,
  Link2,
  Mic,
  Monitor,
  Plus,
  Scan,
  Square,
  Upload,
  Vault,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import {
  DETAIL_KIND_OPTIONS,
  getDetailFieldConfig,
  inferDetailKindFromSpace,
  type MemoryDetailKind,
} from '@/utils/memoryDetails'
import type { CaptureMode } from '@/@types/dashboard'
import { useDesktopCapture } from '@/composables/useDesktopCapture'
import { useLocalVaultFolder } from '@/composables/useLocalVaultFolder'
import { useVaultStore } from '@/composables/useVaultStore'

const props = defineProps<{
  open: boolean
  spaces: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (
    e: 'save',
    payload: {
      title: string
      category: string
      source: string
      price?: string
      detailKind?: MemoryDetailKind
      location?: string
      notes?: string
      ocrText?: string
      image?: string
    },
  ): void
}>()

const backdropRef = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const galleryInputRef = ref<HTMLInputElement | null>(null)
const cameraInputRef = ref<HTMLInputElement | null>(null)

const mode = ref<CaptureMode>('media')
const isDragging = ref(false)
const previewImage = ref<string | null>(null)
const ocrSummary = ref('')
const isScanningOcr = ref(false)

// Link & Voice states
const linkUrl = ref('')
const isRecording = ref(false)
const voiceSeconds = ref(0)
const hasVoiceClip = ref(false)
let voiceTimer: ReturnType<typeof setInterval> | null = null

// Shared fields
const title = ref('')
const category = ref(props.spaces[0] || '')
const newFirstSpaceName = ref('')
const firstSpaceError = ref<string | null>(null)
const hasSpaces = computed(() => props.spaces.length > 0)
const sourcePlatform = ref('TikTok Screenshot')
const customPlatform = ref('')
const detailKind = ref<MemoryDetailKind>(inferDetailKindFromSpace(category.value || 'Personal'))
const detailKindManual = ref(false)
const detailValue = ref('')
const notes = ref('')

const {
  isScreenCaptureSupported,
  captureLiveScreenWindow,
  consumeQueuedCapture,
} = useDesktopCapture()
const {
  isSupported: isLocalFolderSupported,
  isConnected: isLocalFolderConnected,
  folderName: localFolderName,
  connectLocalVaultFolder,
} = useLocalVaultFolder()
const { isOfflineMode, toggleOfflineMode, memories, addSpace } = useVaultStore()

watch(
  () => props.spaces,
  (list) => {
    if (list.length === 0) {
      category.value = ''
    } else if (!category.value || !list.includes(category.value)) {
      category.value = list[0]!
    }
  },
  { immediate: true, deep: true },
)

function handleCreateFirstSpace() {
  firstSpaceError.value = null
  const name = newFirstSpaceName.value.trim()
  if (!name) {
    firstSpaceError.value = 'Enter a name for your first Vault Space.'
    return
  }
  addSpace(name)
  category.value = name
  newFirstSpaceName.value = ''
}
const isCapturingScreen = ref(false)
const isConnectingFolder = ref(false)

async function handleQuickConnectFolder() {
  isConnectingFolder.value = true
  try {
    await connectLocalVaultFolder(props.spaces, memories.value)
  } finally {
    isConnectingFolder.value = false
  }
}

const platformOptions: BaseSelectOption[] = [
  { value: 'Snipping Tool (Desktop)', label: 'Snipping Tool (Desktop)' },
  { value: 'Screenshots Folder', label: 'Screenshots Folder' },
  { value: 'Screen Capture', label: 'Screen / Window Capture' },
  { value: 'TikTok Screenshot', label: 'TikTok' },
  { value: 'Facebook Screenshot', label: 'Facebook' },
  { value: 'Instagram Screenshot', label: 'Instagram' },
  { value: 'YouTube Screenshot', label: 'YouTube' },
  { value: 'Browser Screenshot', label: 'Browser / Web' },
  { value: 'Camera Photo', label: 'Camera / In-Store' },
  { value: 'Gallery Screenshot', label: 'Gallery Screenshot' },
  { value: 'Chat / Messenger', label: 'Chat / Messenger' },
  { value: 'other', label: 'Other Platform' },
]

watch(linkUrl, (url) => {
  const lower = url.toLowerCase()
  if (lower.includes('tiktok.com')) sourcePlatform.value = 'TikTok Screenshot'
  else if (lower.includes('facebook.com') || lower.includes('fb.')) sourcePlatform.value = 'Facebook Screenshot'
  else if (lower.includes('instagram.com') || lower.includes('instagr.am')) sourcePlatform.value = 'Instagram Screenshot'
  else if (lower.includes('youtube.com') || lower.includes('youtu.be')) sourcePlatform.value = 'YouTube Screenshot'
  else if (lower.startsWith('http')) sourcePlatform.value = 'Browser Screenshot'
})

const detailConfig = computed(() => getDetailFieldConfig(detailKind.value))

watch(category, (newSpace) => {
  if (!detailKindManual.value) {
    detailKind.value = inferDetailKindFromSpace(newSpace)
  }
})

function onDetailKindChange(val: string) {
  detailKindManual.value = true
  detailKind.value = val as MemoryDetailKind
}

const spaceOptions = computed<BaseSelectOption[]>(() =>
  props.spaces.map((space) => ({ value: space, label: space })),
)

const modeTabs = [
  { id: 'media' as const, label: 'Photo / Screenshot', icon: ImagePlus },
  { id: 'link' as const, label: 'Link', icon: Link2 },
  { id: 'voice' as const, label: 'Voice', icon: Mic },
  { id: 'text' as const, label: 'Note', icon: FileText },
]

function resetForm() {
  mode.value = 'media'
  previewImage.value = null
  ocrSummary.value = ''
  isScanningOcr.value = false
  linkUrl.value = ''
  stopRecording()
  hasVoiceClip.value = false
  voiceSeconds.value = 0
  title.value = ''
  category.value = props.spaces[0] || ''
  newFirstSpaceName.value = ''
  firstSpaceError.value = null
  sourcePlatform.value = 'TikTok Screenshot'
  customPlatform.value = ''
  detailKindManual.value = false
  detailKind.value = inferDetailKindFromSpace(category.value || 'Personal')
  detailValue.value = ''
  notes.value = ''
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close')
}

function handlePaste(e: ClipboardEvent) {
  if (!props.open) return
  const items = e.clipboardData?.items
  if (!items) return
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) {
        mode.value = 'media'
        loadImageFile(file)
      }
      break
    }
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeydown)
      window.addEventListener('paste', handlePaste)

      const queued = consumeQueuedCapture()
      if (queued) {
        mode.value = 'media'
        previewImage.value = queued.dataUrl
        sourcePlatform.value = queued.source
        runSimulatedOcr(queued.suggestedTitle)
      }

      await nextTick()
      if (backdropRef.value) {
        animate(backdropRef.value, { opacity: [0, 1] }, { duration: 0.2 })
      }
      if (panelRef.value) {
        animate(
          panelRef.value,
          { opacity: [0, 1], y: [18, 0], scale: [0.96, 1] },
          { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
        )
      }
    } else {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeydown)
      window.removeEventListener('paste', handlePaste)
      stopRecording()
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('paste', handlePaste)
  stopRecording()
})

function loadImageFile(file: File) {
  const reader = new FileReader()
  reader.onload = () => {
    previewImage.value = String(reader.result || '')
    runSimulatedOcr(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '))
  }
  reader.readAsDataURL(file)
}

function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) loadImageFile(file)
  input.value = ''
}

function onDrop(event: DragEvent) {
  isDragging.value = false
  const file = event.dataTransfer?.files?.[0]
  if (file && file.type.startsWith('image/')) {
    loadImageFile(file)
  }
}

function runSimulatedOcr(suggestedTitle: string) {
  isScanningOcr.value = true
  ocrSummary.value = ''
  setTimeout(() => {
    isScanningOcr.value = false
    ocrSummary.value = 'OCR text indexed · Ready for recall search'
    if (!title.value.trim() && suggestedTitle) {
      title.value = suggestedTitle.charAt(0).toUpperCase() + suggestedTitle.slice(1)
    }
  }, 550)
}

async function handleLiveScreenSnip() {
  isCapturingScreen.value = true
  try {
    const dataUrl = await captureLiveScreenWindow()
    if (dataUrl) {
      mode.value = 'media'
      previewImage.value = dataUrl
      sourcePlatform.value = 'Screen Capture'
      runSimulatedOcr(`Desktop Capture ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`)
    }
  } finally {
    isCapturingScreen.value = false
  }
}

function clearImage() {
  previewImage.value = null
  ocrSummary.value = ''
}

function toggleRecording() {
  if (isRecording.value) {
    stopRecording()
    hasVoiceClip.value = true
    if (!title.value.trim()) title.value = 'Quick Voice Idea'
  } else {
    hasVoiceClip.value = false
    voiceSeconds.value = 0
    isRecording.value = true
    voiceTimer = setInterval(() => {
      voiceSeconds.value += 1
    }, 1000)
  }
}

function stopRecording() {
  isRecording.value = false
  if (voiceTimer) {
    clearInterval(voiceTimer)
    voiceTimer = null
  }
}

function formatSeconds(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s < 10 ? '0' : ''}${s}`
}

function handleSubmit() {
  if (!hasSpaces.value || !category.value.trim()) {
    firstSpaceError.value = 'Create a Vault Space first before saving a memory.'
    return
  }

  const resolvedTitle =
    title.value.trim() ||
    (mode.value === 'link' && linkUrl.value.trim()
      ? linkUrl.value.trim().replace(/^https?:\/\//, '').split('/')[0] || 'Saved Website'
      : mode.value === 'voice'
        ? 'Voice Memory'
        : previewImage.value
          ? 'Captured Screenshot'
          : '')

  if (!resolvedTitle) return

  const resolvedPlatform =
    sourcePlatform.value === 'other'
      ? customPlatform.value.trim() || 'Other Platform'
      : sourcePlatform.value

  const sourceMap: Record<CaptureMode, string> = {
    media: resolvedPlatform,
    link: resolvedPlatform,
    voice: `Voice Note (${formatSeconds(voiceSeconds.value)})`,
    text: resolvedPlatform === 'TikTok Screenshot' ? 'Quick Note' : resolvedPlatform,
  }

  const trimmedDetail = detailValue.value.trim()

  emit('save', {
    title: resolvedTitle,
    category: category.value.trim(),
    source: sourceMap[mode.value],
    price: detailKind.value !== 'location' && trimmedDetail ? trimmedDetail : undefined,
    detailKind: detailKind.value !== 'location' && trimmedDetail ? detailKind.value : undefined,
    location: detailKind.value === 'location' && trimmedDetail ? trimmedDetail : undefined,
    notes: notes.value.trim() || (mode.value === 'link' ? linkUrl.value.trim() : undefined),
    ocrText: ocrSummary.value || undefined,
    image: previewImage.value || undefined,
  })

  resetForm()
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-capture-title"
    >
      <div
        ref="backdropRef"
        class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        @click="emit('close')"
      />

      <div
        ref="panelRef"
        class="relative z-10 max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-slate-200/90 bg-white shadow-[0_28px_70px_-18px_rgba(15,23,42,0.45)]"
      >
        <!-- Subtle pale gray handle -->
        <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />

        <button
          type="button"
          aria-label="Close quick capture"
          class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          @click="emit('close')"
        >
          <X class="h-4.5 w-4.5" />
        </button>

        <div class="p-6 sm:p-8">
          <h2 id="quick-capture-title" class="font-display text-xl font-extrabold text-slate-950">
            Quick Capture
          </h2>
          <p class="mt-0.5 text-xs text-slate-500">
            Capture from gallery, camera, clipboard screenshot, link, or voice.
          </p>

          <!-- Required Gate: Create a Vault Space first when user has 0 Vault Spaces -->
          <div
            v-if="!hasSpaces"
            class="mt-6 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-6 text-center"
          >
            <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-deep to-brand-purple text-white shadow-sm">
              <Vault class="h-6 w-6" />
            </div>
            <h3 class="font-display mt-3.5 text-base font-extrabold text-slate-950">
              Create a Vault Space first
            </h3>
            <p class="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              You don't have any Vault Spaces yet. Create your first Vault (e.g. Personal, Receipts, Work, Recipes) before adding memories.
            </p>

            <div
              v-if="firstSpaceError"
              role="alert"
              class="mx-auto mt-3 max-w-sm rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
            >
              {{ firstSpaceError }}
            </div>

            <form
              class="mx-auto mt-5 flex max-w-md flex-col gap-3 sm:flex-row sm:items-end"
              @submit.prevent="handleCreateFirstSpace"
            >
              <div class="flex-1 text-left">
                <BaseInput
                  id="first-vault-space-name"
                  v-model="newFirstSpaceName"
                  label="Vault Space Name"
                  :icon="Plus"
                  required
                />
              </div>
              <BaseButton type="submit" variant="primary" size="md" sheen class="shrink-0">
                <Plus class="relative h-4 w-4" />
                <span class="relative">Create Vault</span>
              </BaseButton>
            </form>
          </div>

          <template v-else>
          <!-- 1. Universal Capture Source Switcher (FIRST!) -->
          <div class="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl bg-slate-100/90 p-1">
            <button
              v-for="tab in modeTabs"
              :key="tab.id"
              type="button"
              class="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all"
              :class="
                mode === tab.id
                  ? 'bg-white text-brand-deep shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              "
              @click="mode = tab.id"
            >
              <component :is="tab.icon" class="h-3.5 w-3.5 shrink-0" />
              <span class="truncate">{{ tab.label }}</span>
            </button>
          </div>

          <form class="mt-5 space-y-5" @submit.prevent="handleSubmit">
            <!-- 2. PRIMARY CAPTURE ZONE (Visual First!) -->
            <!-- A. Photo / Gallery / Camera / Paste Screenshot -->
            <div v-if="mode === 'media'">
              <input
                ref="galleryInputRef"
                type="file"
                accept="image/*"
                class="hidden"
                @change="onFileSelected"
              />
              <input
                ref="cameraInputRef"
                type="file"
                accept="image/*"
                capture="environment"
                class="hidden"
                @change="onFileSelected"
              />

              <!-- Image Preview State -->
              <div
                v-if="previewImage"
                class="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-slate-900"
              >
                <img
                  :src="previewImage"
                  alt="Captured preview"
                  class="max-h-52 w-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove image"
                  class="absolute top-2.5 right-2.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-950/75 text-white backdrop-blur-sm hover:bg-slate-950"
                  @click="clearImage"
                >
                  <X class="h-3.5 w-3.5" />
                </button>

                <div
                  class="flex items-center justify-between gap-2 bg-slate-950/85 px-3.5 py-2 text-xs text-white backdrop-blur-md"
                >
                  <span class="inline-flex items-center gap-1.5 font-semibold text-indigo-200">
                    <Scan class="h-3.5 w-3.5" :class="isScanningOcr ? 'animate-pulse' : ''" />
                    {{ isScanningOcr ? 'Extracting OCR text...' : ocrSummary }}
                  </span>
                  <CheckCircle2 v-if="!isScanningOcr" class="h-4 w-4 text-emerald-400" />
                </div>
              </div>

              <!-- Empty Drop / Gallery / Camera Picker -->
              <div
                v-else
                class="rounded-2xl border-2 border-dashed p-5 text-center transition-all"
                :class="
                  isDragging
                    ? 'border-brand-indigo bg-indigo-50/70'
                    : 'border-slate-200 bg-slate-50/70 hover:border-brand-indigo/45'
                "
                @dragover.prevent="isDragging = true"
                @dragleave="isDragging = false"
                @drop.prevent="onDrop"
              >
                <div
                  class="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-brand-indigo"
                >
                  <Upload class="h-5 w-5" />
                </div>
                <p class="mt-2.5 text-sm font-bold text-slate-800">
                  Drop a screenshot from TikTok, Facebook, Instagram, or pick from gallery
                </p>
                <p class="mt-0.5 text-[11px] text-slate-500">
                  You can also press <kbd class="rounded bg-white px-1 py-0.5 font-mono text-[10px] ring-1 ring-slate-200">Ctrl+V</kbd> to paste a screenshot
                </p>

                <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <BaseButton
                    v-if="isScreenCaptureSupported"
                    variant="secondary"
                    size="sm"
                    :loading="isCapturingScreen"
                    @click="handleLiveScreenSnip"
                  >
                    <Monitor class="h-3.5 w-3.5 text-brand-indigo" />
                    <span>{{ isCapturingScreen ? 'Capturing...' : 'Snip Screen / Window' }}</span>
                  </BaseButton>

                  <BaseButton
                    variant="secondary"
                    size="sm"
                    @click="galleryInputRef?.click()"
                  >
                    <ImagePlus class="h-3.5 w-3.5 text-brand-indigo" />
                    <span>Choose from Gallery</span>
                  </BaseButton>

                  <BaseButton
                    variant="secondary"
                    size="sm"
                    @click="cameraInputRef?.click()"
                  >
                    <Camera class="h-3.5 w-3.5 text-brand-indigo" />
                    <span>Take Photo</span>
                  </BaseButton>
                </div>
              </div>
            </div>

            <!-- B. Website Link Capture -->
            <div v-else-if="mode === 'link'" class="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
              <BaseInput
                id="cap-link-url"
                v-model="linkUrl"
                label="Paste URL (TikTok, Instagram, Web)"
                type="url"
                :icon="Link2"
              />
            </div>

            <!-- C. Voice Note Capture -->
            <div
              v-else-if="mode === 'voice'"
              class="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 text-center"
            >
              <button
                type="button"
                class="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full text-white shadow-md transition-all"
                :class="
                  isRecording
                    ? 'animate-pulse bg-rose-500 shadow-rose-500/40'
                    : 'bg-gradient-to-br from-brand-deep to-brand-purple hover:scale-105'
                "
                @click="toggleRecording"
              >
                <Square v-if="isRecording" class="h-5 w-5 fill-current" />
                <Mic v-else class="h-6 w-6" />
              </button>
              <p class="mt-3 text-sm font-bold text-slate-900">
                {{
                  isRecording
                    ? `Recording... ${formatSeconds(voiceSeconds)}`
                    : hasVoiceClip
                      ? `Voice note recorded (${formatSeconds(voiceSeconds)})`
                      : 'Tap to record a quick voice note'
                }}
              </p>
              <p class="mt-0.5 text-xs text-slate-500">
                Saved locally for offline playback & recall.
              </p>
            </div>

            <!-- 3. Details, Platform & Space Assignment -->
            <div class="grid gap-4 sm:grid-cols-2">
              <BaseInput
                id="cap-title"
                v-model="title"
                label="Title (auto-suggested or custom)"
                :icon="Scan"
              />
              <BaseSelect
                id="cap-vault-space"
                v-model="category"
                label="Vault Space"
                :icon="Hash"
                :options="spaceOptions"
              />
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <BaseSelect
                id="cap-source-platform"
                v-model="sourcePlatform"
                label="Captured From (Platform)"
                :icon="Globe"
                :options="platformOptions"
              />
              <BaseInput
                v-if="sourcePlatform === 'other'"
                id="cap-custom-platform"
                v-model="customPlatform"
                label="Platform name (e.g. X, Reddit, Shopee)"
                :icon="Globe"
              />
              <BaseInput
                v-else
                id="cap-notes"
                v-model="notes"
                label="Personal note (optional)"
                :icon="FileText"
              />
            </div>

            <div class="grid gap-4 sm:grid-cols-3">
              <BaseSelect
                id="cap-detail-kind"
                :model-value="detailKind"
                label="Detail Type"
                :icon="detailConfig.icon"
                :options="DETAIL_KIND_OPTIONS"
                @update:model-value="onDetailKindChange"
              />
              <div class="sm:col-span-2">
                <BaseInput
                  id="cap-detail-value"
                  v-model="detailValue"
                  :label="detailConfig.label"
                  :icon="detailConfig.icon"
                />
              </div>
            </div>

            <BaseInput
              v-if="sourcePlatform === 'other'"
              id="cap-notes-extra"
              v-model="notes"
              label="Personal note (optional)"
              :icon="FileText"
            />

            <!-- Offline-First Storage Destination & First-Time Setup Option -->
            <div
              v-if="isOfflineMode && !isLocalFolderConnected"
              class="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-start gap-2.5">
                  <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                    <HardDrive class="h-4 w-4" />
                  </span>
                  <div>
                    <p class="text-xs font-bold text-slate-900">
                      Saving Offline-First (Browser Vault Only)
                    </p>
                    <p class="mt-0.5 text-[11px] text-slate-600">
                      Photos stay strictly on your device and are not uploaded to the server until Cloud Sync is enabled.
                    </p>
                  </div>
                </div>
              </div>

              <div class="mt-3 flex flex-wrap items-center gap-2">
                <BaseButton
                  v-if="isLocalFolderSupported"
                  variant="secondary"
                  size="sm"
                  :loading="isConnectingFolder"
                  @click="handleQuickConnectFolder"
                >
                  <FolderSearch class="h-3.5 w-3.5 text-brand-indigo" />
                  <span>{{ isConnectingFolder ? 'Connecting...' : 'Connect PC Folder' }}</span>
                </BaseButton>
                <BaseButton
                  variant="secondary"
                  size="sm"
                  @click="toggleOfflineMode"
                >
                  <Cloud class="h-3.5 w-3.5 text-emerald-600" />
                  <span>Enable Cloud Sync</span>
                </BaseButton>
              </div>
            </div>

            <div
              v-else
              class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2 text-[11px] font-semibold text-slate-600"
            >
              <span class="inline-flex items-center gap-1.5">
                <Cloud v-if="!isOfflineMode" class="h-3.5 w-3.5 text-emerald-600" />
                <FolderSearch v-else class="h-3.5 w-3.5 text-brand-indigo" />
                <span v-if="!isOfflineMode && isLocalFolderConnected">
                  Saving locally to "{{ localFolderName }}" + Cloud Sync
                </span>
                <span v-else-if="!isOfflineMode">
                  Saving locally + syncing to Cloud Vault
                </span>
                <span v-else>
                  Offline-First · Saving directly to "{{ localFolderName }}" (Not uploaded to cloud)
                </span>
              </span>
              <span class="text-[10px] font-bold uppercase text-emerald-700">
                {{ isOfflineMode ? 'Local Only' : 'Synced' }}
              </span>
            </div>

            <BaseButton type="submit" variant="primary" size="lg" full-width sheen>
              <span class="relative">Save to Memory Vault</span>
            </BaseButton>
          </form>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>
