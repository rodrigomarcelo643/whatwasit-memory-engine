<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { animate } from 'framer-motion/dom'
import { Camera, Hash, ImagePlus, MapPin, Scan, Upload, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import type { DemoMemory } from '@/composables/useVaultStore'
import {
  EDIT_DETAIL_KIND_OPTIONS,
  getDetailFieldConfig,
  inferDetailKindFromSpace,
  inferDetailKindFromValue,
  type MemoryDetailKind,
} from '@/utils/memoryDetails'

const props = defineProps<{
  open: boolean
  memory: DemoMemory | null
  spaces: string[]
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (
    e: 'save',
    payload: {
      id: string
      title: string
      category: string
      price?: string
      detailKind?: MemoryDetailKind
      location?: string
      notes: string
      tags: string[]
      image?: string
    },
  ): void
}>()

const backdropRef = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const galleryInputRef = ref<HTMLInputElement | null>(null)
const cameraInputRef = ref<HTMLInputElement | null>(null)

const image = ref<string | undefined>(undefined)
const isDragging = ref(false)
const title = ref('')
const category = ref('')
const detailKind = ref<MemoryDetailKind>('price')
const price = ref('')
const location = ref('')
const notes = ref('')
const tagsText = ref('')

const spaceOptions = computed(() => props.spaces.map((s) => ({ value: s, label: s })))
const detailConfig = computed(() => getDetailFieldConfig(detailKind.value))

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close')
}

function loadImageFile(file: File) {
  const reader = new FileReader()
  reader.onload = () => {
    image.value = String(reader.result || '')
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

function handlePaste(event: ClipboardEvent) {
  if (!props.open) return
  const items = event.clipboardData?.items
  if (!items) return
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) loadImageFile(file)
      break
    }
  }
}

watch(
  () => [props.open, props.memory] as const,
  async ([isOpen, mem]) => {
    if (isOpen && mem) {
      image.value = mem.image
      title.value = mem.title
      category.value = mem.category
      price.value = mem.price ?? ''
      const inferred = mem.price
        ? inferDetailKindFromValue(mem.price, mem.detailKind)
        : inferDetailKindFromSpace(mem.category)
      detailKind.value = inferred === 'location' ? 'custom' : inferred
      location.value = mem.location ?? ''
      notes.value = mem.notes
      tagsText.value = mem.tags.join(', ')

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
          { opacity: [0, 1], y: [16, 0], scale: [0.96, 1] },
          { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
        )
      }
    } else {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeydown)
      window.removeEventListener('paste', handlePaste)
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('paste', handlePaste)
})

function handleSubmit() {
  if (!props.memory || !title.value.trim()) return
  const parsedTags = tagsText.value
    .split(',')
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean)

  emit('save', {
    id: props.memory.id,
    title: title.value.trim(),
    category: category.value || 'Personal',
    price: price.value.trim() || undefined,
    detailKind: price.value.trim() ? detailKind.value : undefined,
    location: location.value.trim() || undefined,
    notes: notes.value.trim(),
    tags: parsedTags,
    image: image.value || undefined,
  })
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open && memory"
      class="fixed inset-0 z-[92] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-memory-title"
    >
      <div
        ref="backdropRef"
        class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        @click="emit('close')"
      />

      <div
        ref="panelRef"
        class="relative z-10 max-h-[90vh] w-full max-w-[640px] overflow-y-auto rounded-3xl border border-slate-200/90 bg-white shadow-2xl"
      >
        <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />

        <button
          type="button"
          aria-label="Close edit dialog"
          class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          @click="emit('close')"
        >
          <X class="h-4.5 w-4.5" />
        </button>

        <div class="p-6 sm:p-8">
          <h2 id="edit-memory-title" class="font-display text-xl font-extrabold text-slate-950">
            Edit Memory
          </h2>

          <form class="mt-5 space-y-5" @submit.prevent="handleSubmit">
            <!-- Editable Image Preview / Replace / Remove -->
            <div>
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

              <div
                v-if="image"
                class="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100"
                @dragover.prevent="isDragging = true"
                @dragleave="isDragging = false"
                @drop.prevent="onDrop"
              >
                <img
                  :src="image"
                  :alt="title"
                  class="max-h-52 w-full object-cover"
                />
                <div class="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-slate-950"
                    @click="galleryInputRef?.click()"
                  >
                    <ImagePlus class="h-3.5 w-3.5" />
                    <span>Replace</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Take new photo"
                    class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-slate-950/80 text-white backdrop-blur-md hover:bg-slate-950"
                    @click="cameraInputRef?.click()"
                  >
                    <Camera class="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove image"
                    class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-rose-600/90 text-white backdrop-blur-md hover:bg-rose-600"
                    @click="image = undefined"
                  >
                    <X class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div
                v-else
                class="rounded-2xl border-2 border-dashed p-5 text-center transition-all"
                :class="
                  isDragging
                    ? 'border-brand-indigo bg-indigo-50/70'
                    : 'border-slate-200 bg-slate-50/70 hover:border-brand-indigo/40'
                "
                @dragover.prevent="isDragging = true"
                @dragleave="isDragging = false"
                @drop.prevent="onDrop"
              >
                <Upload class="mx-auto h-5 w-5 text-brand-indigo" />
                <p class="mt-1.5 text-xs font-semibold text-slate-700">
                  Add a photo from gallery, camera, or paste (Ctrl+V)
                </p>
                <div class="mt-3 flex items-center justify-center gap-2">
                  <BaseButton variant="secondary" size="sm" @click="galleryInputRef?.click()">
                    <ImagePlus class="h-3.5 w-3.5 text-brand-indigo" />
                    <span>Gallery</span>
                  </BaseButton>
                  <BaseButton variant="secondary" size="sm" @click="cameraInputRef?.click()">
                    <Camera class="h-3.5 w-3.5 text-brand-indigo" />
                    <span>Camera</span>
                  </BaseButton>
                </div>
              </div>
            </div>

            <BaseInput
              id="edit-title"
              v-model="title"
              label="Title"
              :icon="Scan"
              required
            />

            <div class="grid gap-5 sm:grid-cols-2">
              <BaseSelect
                id="edit-space"
                v-model="category"
                :options="spaceOptions"
                label="Vault Space"
                :icon="Hash"
              />
              <BaseSelect
                id="edit-detail-kind"
                :model-value="detailKind"
                :options="EDIT_DETAIL_KIND_OPTIONS"
                label="Detail Type"
                :icon="detailConfig.icon"
                @update:model-value="(val) => (detailKind = val as MemoryDetailKind)"
              />
            </div>

            <BaseInput
              id="edit-price"
              v-model="price"
              :label="detailConfig.label"
              :icon="detailConfig.icon"
            />

            <div class="grid gap-5 sm:grid-cols-2">
              <BaseInput
                id="edit-location"
                v-model="location"
                label="Location (optional)"
                :icon="MapPin"
              />
              <BaseInput
                id="edit-tags"
                v-model="tagsText"
                label="Tags (comma-separated)"
              />
            </div>

            <BaseInput
              id="edit-notes"
              v-model="notes"
              label="Personal Note"
            />

            <div class="flex items-center justify-end gap-2.5 pt-2">
              <BaseButton variant="secondary" size="md" @click="emit('close')">
                Cancel
              </BaseButton>
              <BaseButton type="submit" variant="primary" size="md" sheen>
                <span class="relative">Save Changes</span>
              </BaseButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  </Teleport>
</template>
