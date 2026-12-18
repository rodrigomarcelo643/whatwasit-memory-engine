<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { ShieldCheck, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'

const props = defineProps<{
  open: boolean
  mode: 'terms' | 'privacy'
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) emit('close')
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeydown)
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
    >
      <div
        class="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
        @click="emit('close')"
      />

      <div
        class="relative z-10 w-full max-w-[540px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl"
      >
        <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />

        <button
          type="button"
          aria-label="Close legal dialog"
          class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          @click="emit('close')"
        >
          <X class="h-4.5 w-4.5" />
        </button>

        <div class="p-6 sm:p-8">
          <div class="flex items-center gap-2.5 text-brand-indigo">
            <ShieldCheck class="h-5 w-5" />
            <span class="text-xs font-bold tracking-wider uppercase">
              {{ mode === 'terms' ? 'Terms of Service' : 'Privacy Policy' }}
            </span>
          </div>

          <h2 class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{
              mode === 'terms'
                ? 'Simple, fair terms for your Memory Vault'
                : 'Your memories belong to you — offline first'
            }}
          </h2>

          <div class="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1 text-sm leading-relaxed text-slate-600">
            <template v-if="mode === 'terms'">
              <p>
                <strong class="text-slate-900">1. Ownership:</strong> You retain full ownership of
                every screenshot, photo, link, note, and collection you save in WhatWasIT?.
              </p>
              <p>
                <strong class="text-slate-900">2. Offline-First Usage:</strong> Core capture,
                browsing, expandable categories, and keyword search work locally on your device
                even without an internet connection.
              </p>
              <p>
                <strong class="text-slate-900">3. Optional Cloud Sync:</strong> Cloud backup and
                cross-device sync are opt-in features you can enable or pause at any time.
              </p>
            </template>

            <template v-else>
              <p>
                <strong class="text-slate-900">1. Local-First Privacy:</strong> Your saved memories
                are stored directly on your device first. We never sell your personal notes,
                screenshots, or browsing discoveries.
              </p>
              <p>
                <strong class="text-slate-900">2. Platform Permissions:</strong> On iOS, capture
                relies on the Share Sheet and authorized Photos import. On Android, screenshot
                monitoring is strictly opt-in with explicit permission.
              </p>
              <p>
                <strong class="text-slate-900">3. Data Control:</strong> You can export or delete
                your synced account data and local vault whenever you choose.
              </p>
            </template>
          </div>

          <div class="mt-6 flex justify-end">
            <BaseButton variant="primary" size="md" @click="emit('close')">
              Got it
            </BaseButton>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
