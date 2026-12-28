<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from 'vue'
import type { AdminLegalDocument } from '@/@types/admin'
import { AlertCircle, CheckCircle2, Eye, FileText, Pencil, Save } from 'lucide-vue-next'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { adminApi, AdminApiError } from '@/services/adminApi'

const refreshKey = inject<Ref<number>>('adminRefreshKey', ref(0))

const loading = ref(true)
const saving = ref(false)
const error = ref<string | null>(null)
const statusMessage = ref<string | null>(null)
const documents = ref<AdminLegalDocument[]>([])
const activeKey = ref<'terms' | 'privacy'>('terms')
const previewMode = ref(false)

async function loadPolicies() {
  loading.value = true
  error.value = null
  try {
    const res = await adminApi.getPolicies()
    documents.value = res.documents
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Failed to load policy documents.'
  } finally {
    loading.value = false
  }
}

onMounted(loadPolicies)
watch(refreshKey, loadPolicies)

const currentDoc = computed(() =>
  documents.value.find((d) => d.docKey === activeKey.value) ?? null,
)

async function handleSave() {
  if (!currentDoc.value) return
  saving.value = true
  error.value = null
  statusMessage.value = null
  try {
    const res = await adminApi.updatePolicy(currentDoc.value.docKey, {
      title: currentDoc.value.title.trim(),
      versionLabel: currentDoc.value.versionLabel.trim() || 'v1.0',
      content: currentDoc.value.content.trim(),
    })
    currentDoc.value.updatedAt = res.updatedAt
    currentDoc.value.updatedByName = res.updatedByName
    statusMessage.value = res.message
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Could not save policy changes.'
  } finally {
    saving.value = false
  }
}

function formatUpdated(iso: string) {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}
</script>

<template>
  <div class="space-y-6">
    <div
      v-if="statusMessage"
      class="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700"
    >
      <CheckCircle2 class="h-4 w-4 shrink-0" />
      <span>{{ statusMessage }}</span>
    </div>

    <div
      v-if="error"
      class="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
    >
      <AlertCircle class="h-4 w-4 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <AdminShimmerSkeleton v-if="loading" variant="policy" />

    <template v-else-if="currentDoc">
      <!-- Document Tabs (Border-Bottom Active State) & Preview Toggle -->
      <div
        class="flex flex-col gap-3 border-b border-slate-200/90 sm:flex-row sm:items-end sm:justify-between"
      >
        <div class="flex flex-wrap items-center gap-6">
          <button
            type="button"
            class="-mb-px inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-1 pb-3 text-xs transition-colors"
            :class="
              activeKey === 'terms'
                ? 'border-brand-indigo font-bold text-brand-deep'
                : 'border-transparent font-semibold text-slate-500 hover:border-slate-300 hover:text-slate-900'
            "
            @click="activeKey = 'terms'"
          >
            <FileText class="h-3.5 w-3.5" />
            Terms of Service
          </button>
          <button
            type="button"
            class="-mb-px inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-1 pb-3 text-xs transition-colors"
            :class="
              activeKey === 'privacy'
                ? 'border-brand-indigo font-bold text-brand-deep'
                : 'border-transparent font-semibold text-slate-500 hover:border-slate-300 hover:text-slate-900'
            "
            @click="activeKey = 'privacy'"
          >
            <FileText class="h-3.5 w-3.5" />
            Privacy Policy
          </button>
        </div>

        <button
          type="button"
          class="mb-2 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50"
          @click="previewMode = !previewMode"
        >
          <Pencil v-if="previewMode" class="h-3.5 w-3.5" />
          <Eye v-else class="h-3.5 w-3.5" />
          <span>{{ previewMode ? 'Back to Editor' : 'Preview Document' }}</span>
        </button>
      </div>

      <!-- Editor / Preview Card -->
      <form
        class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6"
        @submit.prevent="handleSave"
      >
        <div class="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 class="font-display text-base font-bold text-slate-900">
              {{ currentDoc.title }}
            </h2>
            <p class="mt-0.5 text-xs text-slate-500">
              Last updated {{ formatUpdated(currentDoc.updatedAt) }} by
              <span class="font-semibold text-slate-700">{{ currentDoc.updatedByName }}</span>
            </p>
          </div>
          <span
            class="inline-flex w-fit rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-brand-deep"
          >
            {{ currentDoc.versionLabel }}
          </span>
        </div>

        <div v-if="!previewMode" class="mt-5 space-y-4">
          <div class="grid gap-4 sm:grid-cols-3">
            <div class="sm:col-span-2">
              <label class="block text-[11px] font-bold text-slate-500 uppercase">
                Document Title
              </label>
              <input
                v-model="currentDoc.title"
                type="text"
                required
                class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-500 uppercase">Version</label>
              <input
                v-model="currentDoc.versionLabel"
                type="text"
                required
                placeholder="e.g. v1.1"
                class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-500 uppercase">
              Policy Content
            </label>
            <textarea
              v-model="currentDoc.content"
              rows="14"
              required
              class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-800 focus:border-brand-indigo focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <!-- Clean Document Preview -->
        <div
          v-else
          class="mt-5 rounded-xl border border-slate-100 bg-slate-50/60 p-5 sm:p-6"
        >
          <h3 class="font-display text-lg font-extrabold text-slate-900">
            {{ currentDoc.title }}
          </h3>
          <p class="mt-1 text-xs font-medium text-slate-400">
            Version {{ currentDoc.versionLabel }} &middot; Updated
            {{ formatUpdated(currentDoc.updatedAt) }}
          </p>
          <div class="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {{ currentDoc.content }}
          </div>
        </div>

        <div class="mt-6 flex flex-col-reverse items-stretch justify-end gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
          <BaseButton type="submit" variant="primary" size="md" :disabled="saving">
            <Save class="h-3.5 w-3.5" />
            <span>{{ saving ? 'Saving...' : `Save ${currentDoc.title}` }}</span>
          </BaseButton>
        </div>
      </form>
    </template>
  </div>
</template>
