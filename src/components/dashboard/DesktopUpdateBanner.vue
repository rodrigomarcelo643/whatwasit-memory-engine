<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Download, RefreshCw, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'

const visible = ref(false)
const state = ref<'downloading' | 'downloaded' | 'available'>('available')
const version = ref('')
const percent = ref(0)

let unsub: (() => void) | null = null

onMounted(() => {
  const electron = window.whatwasitElectron
  if (!electron?.isElectron || !electron.onUpdaterStatus) return

  unsub = electron.onUpdaterStatus((status) => {
    if (status.state === 'available') {
      state.value = 'available'
      version.value = status.version || 'latest'
      visible.value = true
    } else if (status.state === 'downloading') {
      state.value = 'downloading'
      percent.value = status.percent ?? 0
      visible.value = true
    } else if (status.state === 'downloaded') {
      state.value = 'downloaded'
      version.value = status.version || version.value || 'latest'
      percent.value = 100
      visible.value = true
    }
  })
})

onBeforeUnmount(() => {
  unsub?.()
})

function installUpdateNow() {
  void window.whatwasitElectron?.updaterInstallNow?.()
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-250 ease-out"
      enter-from-class="-translate-y-3 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="-translate-y-3 opacity-0"
    >
      <div
        v-if="visible"
        role="status"
        class="fixed top-20 right-4 z-[82] w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-indigo-200/90 bg-white/95 p-4 shadow-[0_20px_50px_-14px_rgba(15,23,42,0.3)] backdrop-blur-md sm:right-6"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-deep to-brand-purple text-white">
              <RefreshCw v-if="state === 'downloaded'" class="h-4 w-4" />
              <Download v-else class="h-4 w-4 animate-bounce" />
            </span>
            <div>
              <p class="text-xs font-extrabold text-slate-950">
                {{
                  state === 'downloaded'
                    ? `Update Ready (v${version})`
                    : state === 'downloading'
                      ? `Downloading Update (${percent}%)`
                      : `New Update Available (v${version})`
                }}
              </p>
              <p class="text-[11px] text-slate-500">
                {{
                  state === 'downloaded'
                    ? 'Restart WhatWasIT? to apply the latest desktop installer.'
                    : 'Fetching the latest release from GitHub in the background.'
                }}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Dismiss update notice"
            class="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            @click="visible = false"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        </div>

        <div v-if="state === 'downloading'" class="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            class="h-full rounded-full bg-gradient-to-r from-brand-deep to-brand-purple transition-all duration-300"
            :style="{ width: `${percent}%` }"
          />
        </div>

        <div v-if="state === 'downloaded'" class="mt-3 flex items-center justify-end gap-2">
          <BaseButton variant="ghost" size="sm" @click="visible = false">
            Later
          </BaseButton>
          <BaseButton variant="primary" size="sm" sheen @click="installUpdateNow">
            <RefreshCw class="relative h-3.5 w-3.5" />
            <span class="relative">Restart &amp; Update</span>
          </BaseButton>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
