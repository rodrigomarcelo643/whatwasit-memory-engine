<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { animate } from 'framer-motion/dom'
import {
  Camera,
  CheckCircle2,
  FileText,
  Hash,
  ImagePlus,
  Link2,
  Mic,
  Scan,
  Square,
  Upload,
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
import sampleSneakers from '@/assets/samples/capture-sneakers.jpg'

type CaptureMode = 'media' | 'link' | 'voice' | 'text'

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
const category = ref(props.spaces[0] || 'Shopping')
const detailKind = ref<MemoryDetailKind>(inferDetailKindFromSpace(category.value))
const detailKindManual = ref(false)
const detailValue = ref('')
const notes = ref('')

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
  category.value = props.spaces[0] || 'Shopping'
  detailKindManual.value = false
  detailKind.value = inferDetailKindFromSpace(category.value)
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

function useSampleScreenshot() {
  previewImage.value = sampleSneakers
  runSimulatedOcr('Store Find — Cream Sneakers')
  if (!detailValue.value) {
    detailKind.value = 'price'
    detailValue.value = '₱8,495'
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

  const sourceMap: Record<CaptureMode, string> = {
    media: previewImage.value ? 'Gallery / Screenshot' : 'Photo Capture',
    link: linkUrl.value.trim() || 'Website Link',
    voice: `Voice Note (${formatSeconds(voiceSeconds.value)})`,
    text: 'Quick Note',
  }

  const trimmedDetail = detailValue.value.trim()

  emit('save', {
    title: resolvedTitle,
    category: category.value || 'Personal',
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
                  Drop a screenshot or pick from gallery
                </p>
                <p class="mt-0.5 text-[11px] text-slate-500">
                  You can also press <kbd class="rounded bg-white px-1 py-0.5 font-mono text-[10px] ring-1 ring-slate-200">Ctrl+V</kbd> to paste a screenshot
                </p>

                <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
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

                  <button
                    type="button"
                    class="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold text-brand-indigo transition-colors hover:bg-indigo-50"
                    @click="useSampleScreenshot"
                  >
                    Try sample
                  </button>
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

            <!-- 3. Details & Space Assignment -->
            <div class="grid gap-4 sm:grid-cols-3">
              <div class="sm:col-span-2">
                <BaseInput
                  id="cap-title"
                  v-model="title"
                  label="Title (auto-suggested or custom)"
                  :icon="Scan"
                />
              </div>
              <BaseSelect
                id="cap-vault-space"
                v-model="category"
                label="Vault Space"
                :icon="Hash"
                :options="spaceOptions"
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
              id="cap-notes"
              v-model="notes"
              label="Personal note (optional)"
              :icon="FileText"
            />

            <BaseButton type="submit" variant="primary" size="lg" full-width sheen>
              <span class="relative">Save to Memory Vault</span>
            </BaseButton>
          </form>
        </div>
      </div>
    </div>
  </Teleport>
</template>
