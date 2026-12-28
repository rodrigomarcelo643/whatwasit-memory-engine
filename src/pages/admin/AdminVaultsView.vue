<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from 'vue'
import type { AdminActiveVault } from '@/@types/admin'
import {
  AlertCircle,
  Cloud,
  CloudOff,
  FolderKanban,
  HardDrive,
  Image as ImageIcon,
} from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import { adminApi, AdminApiError } from '@/services/adminApi'

const refreshKey = inject<Ref<number>>('adminRefreshKey', ref(0))

const loading = ref(true)
const error = ref<string | null>(null)
const vaults = ref<AdminActiveVault[]>([])
const page = ref(1)
const PAGE_SIZE = 8

async function loadVaults() {
  loading.value = true
  error.value = null
  try {
    const res = await adminApi.getVaults()
    vaults.value = res.vaults
    page.value = 1
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Failed to load active vaults.'
  } finally {
    loading.value = false
  }
}

onMounted(loadVaults)
watch(refreshKey, loadVaults)

const totalCloudMb = computed(() =>
  vaults.value.reduce((sum, v) => sum + (v.cloudUsedMb || 0), 0),
)

const totalMemories = computed(() =>
  vaults.value.reduce((sum, v) => sum + (v.memoryCount || 0), 0),
)

const pagedVaults = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return vaults.value.slice(start, start + PAGE_SIZE)
})

function usagePercent(vault: AdminActiveVault) {
  if (!vault.cloudQuotaMb || vault.cloudQuotaMb <= 0) return 0
  return Math.min(100, Math.round((vault.cloudUsedMb / vault.cloudQuotaMb) * 100))
}

function formatLastActivity(iso: string | null) {
  if (!iso) return 'No captures yet'
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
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
      v-if="error"
      class="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
    >
      <AlertCircle class="h-4 w-4 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <AdminShimmerSkeleton v-if="loading" variant="table" :summary-cards="3" :rows="6" />

    <template v-else>
      <!-- Summary Strip -->
      <section class="grid gap-4 sm:grid-cols-3">
        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Active Vaults</span>
            <HardDrive class="h-4 w-4 text-brand-indigo" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ vaults.length.toLocaleString() }}
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Memories Monitored</span>
            <ImageIcon class="h-4 w-4 text-violet-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ totalMemories.toLocaleString() }}
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Total Cloud Used</span>
            <Cloud class="h-4 w-4 text-sky-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ totalCloudMb.toFixed(1) }} MB
          </p>
        </div>
      </section>

      <!-- Vaults List -->
      <section class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div class="border-b border-slate-100 px-5 py-4">
          <h2 class="font-display text-sm font-bold text-slate-900">Active Vaults Overview</h2>
          <p class="text-xs text-slate-500">
            Real-time view of member vaults, spaces, sync health, and cloud quota usage.
          </p>
        </div>

        <!-- Mobile Cards -->
        <div class="divide-y divide-slate-100 md:hidden">
          <div v-for="v in pagedVaults" :key="v.userId" class="space-y-3 p-4 text-xs">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="truncate font-bold text-slate-900">{{ v.ownerName }}</p>
                <p class="truncate text-[11px] text-slate-500">{{ v.ownerEmail }}</p>
              </div>
              <span
                class="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                :class="{
                  'bg-slate-100 text-slate-700': v.planId === 'free',
                  'bg-indigo-50 text-brand-deep': v.planId === 'plus',
                  'bg-violet-50 text-violet-700': v.planId === 'max',
                }"
              >
                {{ v.planId }}
              </span>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <span>{{ v.spaceCount }} spaces &middot; {{ v.memoryCount }} memories ({{ v.syncedCount }} synced)</span>
              <span class="inline-flex items-center gap-1">
                <Cloud v-if="v.isSyncEnabled" class="h-3.5 w-3.5 text-emerald-600" />
                <CloudOff v-else class="h-3.5 w-3.5 text-slate-400" />
                {{ v.isSyncEnabled ? 'Sync Active' : 'Local Only' }}
              </span>
            </div>

            <div>
              <div class="flex items-center justify-between text-[11px] font-semibold">
                <span class="text-slate-700">{{ v.cloudUsedMb.toFixed(1) }} / {{ v.cloudQuotaMb }} MB</span>
                <span :class="usagePercent(v) >= 80 ? 'text-rose-600 font-bold' : 'text-slate-500'">
                  {{ usagePercent(v) }}%
                </span>
              </div>
              <div class="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  class="h-full rounded-full transition-all"
                  :class="usagePercent(v) >= 80 ? 'bg-rose-500' : 'bg-brand-indigo'"
                  :style="{ width: `${usagePercent(v)}%` }"
                />
              </div>
            </div>

            <p class="text-[11px] text-slate-400">
              Last activity: {{ formatLastActivity(v.lastActivityAt) }}
            </p>
          </div>
          <div v-if="pagedVaults.length === 0" class="p-8 text-center text-xs text-slate-400">
            No active vaults recorded yet.
          </div>
        </div>

        <!-- Desktop Table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-left text-xs">
            <thead
              class="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase"
            >
              <tr>
                <th class="px-5 py-3">Vault Owner</th>
                <th class="px-5 py-3">Plan &amp; Sync</th>
                <th class="px-5 py-3">Spaces &amp; Memories</th>
                <th class="px-5 py-3">Cloud Quota</th>
                <th class="px-5 py-3">Last Activity</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-if="pagedVaults.length === 0">
                <td colspan="5" class="px-5 py-8 text-center text-slate-400">
                  No active vaults recorded yet.
                </td>
              </tr>
              <tr v-for="v in pagedVaults" :key="v.userId" class="hover:bg-slate-50/60">
                <td class="px-5 py-3.5">
                  <p class="font-bold text-slate-900">{{ v.ownerName }}</p>
                  <p class="text-[11px] text-slate-500">{{ v.ownerEmail }}</p>
                </td>

                <td class="px-5 py-3.5 space-y-1">
                  <span
                    class="inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                    :class="{
                      'bg-slate-100 text-slate-700': v.planId === 'free',
                      'bg-indigo-50 text-brand-deep': v.planId === 'plus',
                      'bg-violet-50 text-violet-700': v.planId === 'max',
                    }"
                  >
                    {{ v.planId }}
                  </span>
                  <div class="flex items-center gap-1 text-[11px] text-slate-500">
                    <Cloud v-if="v.isSyncEnabled" class="h-3.5 w-3.5 text-emerald-600" />
                    <CloudOff v-else class="h-3.5 w-3.5 text-slate-400" />
                    <span>{{ v.isSyncEnabled ? 'Sync Active' : 'Local Only' }}</span>
                  </div>
                </td>

                <td class="px-5 py-3.5">
                  <div class="flex items-center gap-1.5 font-semibold text-slate-800">
                    <FolderKanban class="h-3.5 w-3.5 text-slate-400" />
                    <span>{{ v.spaceCount }} spaces</span>
                  </div>
                  <p class="mt-0.5 text-[11px] text-slate-500">
                    {{ v.memoryCount }} total &middot; {{ v.syncedCount }} synced
                  </p>
                </td>

                <td class="px-5 py-3.5 min-w-[180px]">
                  <div class="flex items-center justify-between text-[11px] font-semibold">
                    <span class="text-slate-700">
                      {{ v.cloudUsedMb.toFixed(1) }} / {{ v.cloudQuotaMb }} MB
                    </span>
                    <span
                      :class="usagePercent(v) >= 80 ? 'text-rose-600 font-bold' : 'text-slate-500'"
                    >
                      {{ usagePercent(v) }}%
                    </span>
                  </div>
                  <div class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      class="h-full rounded-full transition-all"
                      :class="usagePercent(v) >= 80 ? 'bg-rose-500' : 'bg-brand-indigo'"
                      :style="{ width: `${usagePercent(v)}%` }"
                    />
                  </div>
                </td>

                <td class="px-5 py-3.5 text-slate-500">{{ formatLastActivity(v.lastActivityAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPagination
          v-model:page="page"
          :page-size="PAGE_SIZE"
          :total="vaults.length"
          item-label="vaults"
        />
      </section>
    </template>
  </div>
</template>
