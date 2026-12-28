<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from 'vue'
import type { AdminSecurityLogsResponse } from '@/@types/admin'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  LogOut,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import { adminApi, AdminApiError } from '@/services/adminApi'

const refreshKey = inject<Ref<number>>('adminRefreshKey', ref(0))

const loading = ref(true)
const revoking = ref(false)
const error = ref<string | null>(null)
const statusMessage = ref<string | null>(null)
const data = ref<AdminSecurityLogsResponse | null>(null)

const severityFilter = ref<'all' | 'info' | 'warning' | 'critical'>('all')
const searchQuery = ref('')
const page = ref(1)
const PAGE_SIZE = 10

async function loadLogs() {
  loading.value = true
  error.value = null
  try {
    data.value = await adminApi.getSecurityLogs({
      severity: severityFilter.value === 'all' ? undefined : severityFilter.value,
      q: searchQuery.value.trim() || undefined,
    })
    page.value = 1
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Failed to load security logs.'
  } finally {
    loading.value = false
  }
}

onMounted(loadLogs)
watch(refreshKey, loadLogs)
watch(severityFilter, loadLogs)

const pagedLogs = computed(() => {
  const list = data.value?.logs ?? []
  const start = (page.value - 1) * PAGE_SIZE
  return list.slice(start, start + PAGE_SIZE)
})

async function handleRevokeOtherSessions() {
  revoking.value = true
  error.value = null
  statusMessage.value = null
  try {
    const res = await adminApi.revokeOtherSessions()
    statusMessage.value = res.message
    await loadLogs()
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Could not revoke sessions.'
  } finally {
    revoking.value = false
  }
}

function formatAction(action: string) {
  return action
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function formatTimestamp(iso: string) {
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
    <!-- Alerts -->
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

    <AdminShimmerSkeleton v-if="loading" variant="table" :summary-cards="4" :rows="7" />

    <template v-else-if="data">
      <!-- Security Summary KPIs -->
      <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Active Sessions</span>
            <KeyRound class="h-4 w-4 text-brand-indigo" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.summary.activeAdminSessions }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Signed-in admin devices</p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Total Audit Events</span>
            <Activity class="h-4 w-4 text-emerald-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.summary.totalEvents.toLocaleString() }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Recorded system activity</p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Warnings (24h)</span>
            <AlertTriangle class="h-4 w-4 text-amber-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.summary.warnings24h }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Security alerts in last 24h</p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Failed Sign-Ins (24h)</span>
            <ShieldAlert class="h-4 w-4 text-rose-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.summary.failedLogins24h }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Blocked login attempts</p>
        </div>
      </section>

      <!-- Filter & Session Control Bar -->
      <div
        class="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 pt-4 pb-0 shadow-xs lg:flex-row lg:items-end lg:justify-between"
      >
        <div class="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
          <form class="relative mb-3 flex-1 sm:max-w-xs" @submit.prevent="loadLogs">
            <Search
              class="pointer-events-none absolute top-1/2 left-1 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Filter actor, action, or details..."
              class="w-full border-0 border-b border-slate-200 bg-transparent py-2 pr-2 pl-7 text-xs font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-indigo focus:outline-none"
            />
          </form>

          <div class="flex flex-wrap items-center gap-5 border-t border-slate-100 pt-1 sm:border-t-0 sm:pt-0">
            <button
              v-for="sev in (['all', 'info', 'warning', 'critical'] as const)"
              :key="sev"
              type="button"
              class="-mb-px cursor-pointer border-b-2 px-1 pb-3 text-xs capitalize transition-colors"
              :class="
                severityFilter === sev
                  ? 'border-brand-indigo font-bold text-brand-deep'
                  : 'border-transparent font-semibold text-slate-500 hover:border-slate-300 hover:text-slate-900'
              "
              @click="severityFilter = sev"
            >
              {{ sev }}
            </button>
          </div>
        </div>

        <button
          type="button"
          :disabled="revoking"
          class="mb-3 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
          @click="handleRevokeOtherSessions"
        >
          <LogOut class="h-3.5 w-3.5" />
          <span>{{ revoking ? 'Revoking...' : 'Revoke Other Sessions' }}</span>
        </button>
      </div>

      <!-- Audit Logs List -->
      <section class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 class="font-display text-sm font-bold text-slate-900">System &amp; Security Logs</h2>
            <p class="text-xs text-slate-500">
              Chronological audit trail of sign-ins, plan updates, policy edits, and security actions.
            </p>
          </div>
          <ShieldCheck class="hidden h-5 w-5 text-emerald-500 sm:block" />
        </div>

        <!-- Mobile Cards -->
        <div class="divide-y divide-slate-100 md:hidden">
          <div v-for="log in pagedLogs" :key="log.id" class="space-y-2 p-4 text-xs">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold text-slate-900">{{ formatAction(log.action) }}</p>
                <p class="text-[11px] text-slate-500">{{ log.actorLabel }}</p>
              </div>
              <span
                class="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                :class="{
                  'bg-slate-100 text-slate-700': log.severity === 'info',
                  'bg-amber-50 text-amber-700': log.severity === 'warning',
                  'bg-rose-50 text-rose-700': log.severity === 'critical',
                }"
              >
                {{ log.severity }}
              </span>
            </div>
            <p v-if="log.details" class="text-[11px] text-slate-600">{{ log.details }}</p>
            <div class="flex items-center justify-between text-[11px] text-slate-400">
              <span>{{ log.ipAddress || 'Local' }}</span>
              <span>{{ formatTimestamp(log.createdAt) }}</span>
            </div>
          </div>
          <div v-if="pagedLogs.length === 0" class="p-8 text-center text-xs text-slate-400">
            No security events match this filter.
          </div>
        </div>

        <!-- Desktop Table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-left text-xs">
            <thead
              class="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase"
            >
              <tr>
                <th class="px-5 py-3">Event</th>
                <th class="px-5 py-3">Actor</th>
                <th class="px-5 py-3">Severity</th>
                <th class="px-5 py-3">Details</th>
                <th class="px-5 py-3">Time</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-if="pagedLogs.length === 0">
                <td colspan="5" class="px-5 py-8 text-center text-slate-400">
                  No security events match this filter.
                </td>
              </tr>
              <tr v-for="log in pagedLogs" :key="log.id" class="hover:bg-slate-50/60">
                <td class="px-5 py-3.5">
                  <p class="font-bold text-slate-900">{{ formatAction(log.action) }}</p>
                  <p v-if="log.targetLabel" class="text-[11px] text-slate-500">
                    {{ log.targetLabel }}
                  </p>
                </td>
                <td class="px-5 py-3.5">
                  <p class="font-semibold text-slate-800">{{ log.actorLabel }}</p>
                  <p class="text-[10px] text-slate-400">{{ log.ipAddress || 'Local' }}</p>
                </td>
                <td class="px-5 py-3.5">
                  <span
                    class="inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                    :class="{
                      'bg-slate-100 text-slate-700': log.severity === 'info',
                      'bg-amber-50 text-amber-700': log.severity === 'warning',
                      'bg-rose-50 text-rose-700': log.severity === 'critical',
                    }"
                  >
                    {{ log.severity }}
                  </span>
                </td>
                <td class="max-w-xs px-5 py-3.5 text-slate-600">
                  {{ log.details || '—' }}
                </td>
                <td class="px-5 py-3.5 whitespace-nowrap text-slate-500">
                  {{ formatTimestamp(log.createdAt) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPagination
          v-model:page="page"
          :page-size="PAGE_SIZE"
          :total="data.logs.length"
          item-label="events"
        />
      </section>
    </template>
  </div>
</template>
