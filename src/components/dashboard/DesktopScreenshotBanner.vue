<script setup lang="ts">
import { Scissors, ShieldCheck, Sparkles, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useDesktopCapture } from '@/composables/useDesktopCapture'
import { useVaultStore } from '@/composables/useVaultStore'

const {
  pendingDetectedCapture,
  pendingPermissionPrompt,
  enableClipboardWatch,
  queueDetectedForQuickCapture,
  dismissDetectedCapture,
} = useDesktopCapture()

const { openCaptureModal } = useVaultStore()

function handleSaveToVault() {
  if (!pendingDetectedCapture.value) return
  queueDetectedForQuickCapture(pendingDetectedCapture.value)
  openCaptureModal()
}

async function handleAuthorizeAndGrab() {
  const ok = await enableClipboardWatch()
  if (ok && pendingDetectedCapture.value) {
    handleSaveToVault()
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="translate-y-4 opacity-0 scale-95"
      enter-to-class="translate-y-0 opacity-100 scale-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="translate-y-0 opacity-100 scale-100"
      leave-to-class="translate-y-3 opacity-0 scale-95"
    >
      <!-- Case 1: Screenshot Image Ready -->
      <div
        v-if="pendingDetectedCapture"
        role="status"
        aria-live="polite"
        class="fixed right-4 bottom-24 z-[85] w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-indigo-200/90 bg-white/95 shadow-[0_24px_60px_-16px_rgba(37,99,235,0.35)] backdrop-blur-xl sm:right-6 lg:bottom-6"
      >
        <div class="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-indigo-50/90 via-white to-purple-50/70 px-4 py-2.5">
          <div class="flex items-center gap-2">
            <span class="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-indigo text-white">
              <Scissors class="h-3.5 w-3.5" />
            </span>
            <span class="text-xs font-extrabold tracking-tight text-slate-900">
              Desktop Screenshot Detected
            </span>
          </div>

          <button
            type="button"
            aria-label="Dismiss detected screenshot"
            class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            @click="dismissDetectedCapture"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        </div>

        <div class="p-3.5">
          <div class="flex items-start gap-3">
            <img
              :src="pendingDetectedCapture.dataUrl"
              alt="Detected desktop screenshot preview"
              class="h-16 w-20 shrink-0 rounded-xl border border-slate-200 object-cover shadow-2xs"
            />
            <div class="min-w-0 flex-1">
              <p class="truncate text-xs font-bold text-slate-900">
                {{ pendingDetectedCapture.fileName }}
              </p>
              <p class="mt-0.5 text-[11px] font-medium text-slate-500">
                {{ pendingDetectedCapture.source }} · {{ pendingDetectedCapture.sizeKb }} KB
              </p>
              <span
                class="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70"
              >
                <ShieldCheck class="h-3 w-3" />
                Authorized read-only capture
              </span>
            </div>
          </div>

          <div class="mt-3.5 flex items-center gap-2">
            <BaseButton
              variant="secondary"
              size="sm"
              class="flex-1"
              @click="dismissDetectedCapture"
            >
              Ignore
            </BaseButton>
            <BaseButton
              variant="primary"
              size="sm"
              sheen
              class="flex-1"
              @click="handleSaveToVault"
            >
              <Sparkles class="relative h-3.5 w-3.5" />
              <span class="relative">Save to Vault</span>
            </BaseButton>
          </div>
        </div>
      </div>

      <!-- Case 2: PrintScreen pressed before Clipboard Read permission was granted -->
      <div
        v-else-if="pendingPermissionPrompt"
        role="status"
        aria-live="polite"
        class="fixed right-4 bottom-24 z-[85] w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-indigo-200/90 bg-white/95 shadow-[0_24px_60px_-16px_rgba(37,99,235,0.35)] backdrop-blur-xl sm:right-6 lg:bottom-6"
      >
        <div class="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-indigo-50/90 via-white to-purple-50/70 px-4 py-2.5">
          <div class="flex items-center gap-2">
            <span class="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-indigo text-white">
              <Scissors class="h-3.5 w-3.5" />
            </span>
            <span class="text-xs font-extrabold tracking-tight text-slate-900">
              Print Screen Detected
            </span>
          </div>

          <button
            type="button"
            aria-label="Dismiss prompt"
            class="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            @click="dismissDetectedCapture"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        </div>

        <div class="p-3.5">
          <p class="text-xs leading-relaxed text-slate-600">
            Press <kbd class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-800">Ctrl+V</kbd> to save this screenshot now, or authorize read-only Clipboard Access so future snips pop up automatically.
          </p>

          <div class="mt-3.5 flex items-center gap-2">
            <BaseButton
              variant="secondary"
              size="sm"
              @click="dismissDetectedCapture"
            >
              Later
            </BaseButton>
            <BaseButton
              variant="primary"
              size="sm"
              sheen
              class="flex-1"
              @click="handleAuthorizeAndGrab"
            >
              <ShieldCheck class="relative h-3.5 w-3.5" />
              <span class="relative">Authorize &amp; Save</span>
            </BaseButton>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
