<script setup lang="ts">
import { computed, ref } from 'vue'
import { CloudUpload, HardDrive, Image as ImageIcon, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useVaultStore } from '@/composables/useVaultStore'

const {
  isSyncConfirmModalOpen,
  unsyncedLocalMemories,
  unsyncedLocalCount,
  userEmail,
  confirmSyncLocalFilesToCloud,
  retainLocalFilesOnly,
} = useVaultStore()

const isSyncingNow = ref(false)

const previewItems = computed(() => unsyncedLocalMemories.value.slice(0, 4))
const extraCount = computed(() => Math.max(0, unsyncedLocalCount.value - previewItems.value.length))

async function handleConfirmSync() {
  isSyncingNow.value = true
  try {
    await confirmSyncLocalFilesToCloud()
  } finally {
    isSyncingNow.value = false
  }
}

function handleRetainLocally() {
  if (isSyncingNow.value) return
  retainLocalFilesOnly()
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isSyncConfirmModalOpen"
      class="fixed inset-0 z-[105] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-confirm-modal-title"
    >
      <div
        class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        @click="handleRetainLocally"
      />

      <div class="relative z-10 w-full max-w-[460px] overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_28px_70px_-18px_rgba(15,23,42,0.45)]">
        <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />

        <button
          type="button"
          aria-label="Close sync dialog"
          class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          @click="handleRetainLocally"
        >
          <X class="h-4 w-4" />
        </button>

        <div class="p-6 sm:p-7">
          <div class="flex items-center gap-3">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-deep to-brand-purple text-white shadow-sm">
              <CloudUpload class="h-5 w-5" />
            </span>
            <div>
              <h2 id="sync-confirm-modal-title" class="font-display text-lg font-extrabold text-slate-950">
                Sync {{ unsyncedLocalCount }} Unsynced {{ unsyncedLocalCount === 1 ? 'File' : 'Files' }}?
              </h2>
              <p class="text-xs text-slate-500">
                Destination account: <strong class="text-slate-700">{{ userEmail }}</strong>
              </p>
            </div>
          </div>

          <p class="mt-4 text-xs leading-relaxed text-slate-600">
            You have <strong class="text-brand-deep">{{ unsyncedLocalCount }} locally saved {{ unsyncedLocalCount === 1 ? 'memory' : 'memories' }}</strong> that {{ unsyncedLocalCount === 1 ? 'has' : 'have' }} not been uploaded to your cloud account yet. Choose whether to sync them now or keep them strictly on this device.
          </p>

          <!-- Compact Unsynced Files Preview List -->
          <div class="mt-4 space-y-1.5 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-3">
            <div
              v-for="item in previewItems"
              :key="item.id"
              class="flex items-center gap-2.5 rounded-xl bg-white px-2.5 py-2 shadow-2xs"
            >
              <img
                v-if="item.image"
                :src="item.image"
                :alt="item.title"
                class="h-8 w-8 shrink-0 rounded-lg object-cover"
              />
              <span
                v-else
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-brand-indigo"
              >
                <ImageIcon class="h-4 w-4" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-xs font-bold text-slate-900">{{ item.title }}</p>
                <p class="text-[10px] font-medium text-slate-500">#{{ item.category }} · Local only</p>
              </div>
            </div>

            <p v-if="extraCount > 0" class="pt-1 text-center text-[11px] font-semibold text-slate-500">
              + {{ extraCount }} more unsynced {{ extraCount === 1 ? 'file' : 'files' }}
            </p>
          </div>

          <div class="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
            <BaseButton
              variant="secondary"
              size="md"
              :disabled="isSyncingNow"
              @click="handleRetainLocally"
            >
              <HardDrive class="h-4 w-4 text-slate-500" />
              <span>Retain Locally</span>
            </BaseButton>
            <BaseButton
              variant="primary"
              size="md"
              sheen
              :loading="isSyncingNow"
              @click="handleConfirmSync"
            >
              <CloudUpload v-if="!isSyncingNow" class="relative h-4 w-4" />
              <span class="relative">
                {{ isSyncingNow ? 'Syncing...' : `Sync ${unsyncedLocalCount} to Cloud` }}
              </span>
            </BaseButton>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
