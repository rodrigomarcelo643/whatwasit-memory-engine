<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { animate } from 'framer-motion/dom'
import { DoorOpen, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import sadPetImg from '@/assets/mascots/sad-pet.jpg'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm'): void
}>()

const backdropRef = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const petRef = ref<HTMLElement | null>(null)

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) {
    emit('close')
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeydown)

      await nextTick()
      if (backdropRef.value) {
        animate(backdropRef.value, { opacity: [0, 1] }, { duration: 0.2, ease: 'easeOut' })
      }
      if (panelRef.value) {
        animate(
          panelRef.value,
          { opacity: [0, 1], y: [18, 0], scale: [0.94, 1] },
          { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
        )
      }
      if (petRef.value) {
        animate(
          petRef.value,
          { scale: [0.88, 1.03, 1], rotate: [-3, 2, 0] },
          { duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] },
        )
      }
    } else {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeydown)
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[95] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-modal-title"
    >
      <!-- Backdrop -->
      <div
        ref="backdropRef"
        class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        @click="emit('close')"
      />

      <!-- Modal Panel -->
      <div
        ref="panelRef"
        class="relative z-10 w-full max-w-[420px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_28px_70px_-18px_rgba(15,23,42,0.45)]"
      >
        <!-- Subtle pale gray short center handle -->
        <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />

        <button
          type="button"
          aria-label="Close logout confirmation"
          class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          @click="emit('close')"
        >
          <X class="h-4.5 w-4.5" />
        </button>

        <div class="p-6 text-center sm:p-7">
          <!-- Cute Sad Pet Mascot -->
          <div
            ref="petRef"
            class="mx-auto flex h-36 w-36 items-center justify-center overflow-hidden rounded-3xl bg-white ring-1 ring-indigo-100"
          >
            <img
              :src="sadPetImg"
              alt="Sad cute puppy mascot"
              class="h-full w-full object-cover"
            />
          </div>

          <h2
            id="logout-modal-title"
            class="font-display mt-5 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl"
          >
            Leaving so soon?
          </h2>
          <p class="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500 sm:text-sm">
            Don't worry — your locally saved memories will stay safe in your Vault while you're
            away.
          </p>

          <!-- Actions -->
          <div class="mt-6 grid grid-cols-2 gap-2.5">
            <BaseButton variant="primary" size="md" full-width sheen @click="emit('close')">
              <span class="relative">Stay in Vault</span>
            </BaseButton>

            <BaseButton
              variant="secondary"
              size="md"
              full-width
              class="hover:!border-rose-200 hover:!bg-rose-50/70 hover:!text-rose-700"
              @click="emit('confirm')"
            >
              <DoorOpen class="h-4 w-4" />
              <span>Log Out</span>
            </BaseButton>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
