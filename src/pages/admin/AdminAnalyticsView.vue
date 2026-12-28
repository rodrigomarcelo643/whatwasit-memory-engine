<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from 'vue'
import type { AdminAnalyticsResponse } from '@/@types/admin'
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  HardDrive,
  Image as ImageIcon,
  Share2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import { adminApi, AdminApiError } from '@/services/adminApi'

const refreshKey = inject<Ref<number>>('adminRefreshKey', ref(0))

const loading = ref(true)
const error = ref<string | null>(null)
const data = ref<AdminAnalyticsResponse | null>(null)
const recentPage = ref(1)
const RECENT_PAGE_SIZE = 5

async function loadAnalytics() {
  loading.value = true
  error.value = null
  try {
    data.value = await adminApi.getAnalytics()
    recentPage.value = 1
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Failed to load analytics.'
  } finally {
    loading.value = false
  }
}

onMounted(loadAnalytics)
watch(refreshKey, loadAnalytics)

const verifiedPercent = computed(() => {
  if (!data.value || data.value.kpis.totalUsers === 0) return 0
  return Math.round((data.value.kpis.verifiedUsers / data.value.kpis.totalUsers) * 100)
})

const syncPercent = computed(() => {
  if (!data.value || data.value.kpis.totalMemories === 0) return 0
  return Math.round((data.value.kpis.syncedMemories / data.value.kpis.totalMemories) * 100)
})

const planRows = computed(() => {
  if (!data.value) return []
  const total = Math.max(1, data.value.kpis.totalUsers)
  return [
    {
      id: 'free',
      label: 'Free Vault',
      count: data.value.planBreakdown.free,
      pct: Math.round((data.value.planBreakdown.free / total) * 100),
      barClass: 'bg-slate-400',
    },
    {
      id: 'plus',
      label: 'Vault Plus',
      count: data.value.planBreakdown.plus,
      pct: Math.round((data.value.planBreakdown.plus / total) * 100),
      barClass: 'bg-brand-indigo',
    },
    {
      id: 'max',
      label: 'Vault Max',
      count: data.value.planBreakdown.max,
      pct: Math.round((data.value.planBreakdown.max / total) * 100),
      barClass: 'bg-violet-600',
    },
  ]
})

const maxTrendValue = computed(() => {
  if (!data.value) return 1
  return Math.max(1, ...data.value.trend.map((t) => Math.max(t.signups, t.memories)))
})

const pagedRecentUsers = computed(() => {
  const list = data.value?.recentUsers ?? []
  const start = (recentPage.value - 1) * RECENT_PAGE_SIZE
  return list.slice(start, start + RECENT_PAGE_SIZE)
})

function formatPhp(amount: number) {
  return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Error Alert -->
    <div
      v-if="error"
      class="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
    >
      <AlertCircle class="h-4.5 w-4.5 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <!-- Shimmering Skeleton -->
    <AdminShimmerSkeleton v-if="loading" variant="analytics" />

    <template v-else-if="data">
      <!-- KPI Cards -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Total Users</span>
            <Users class="h-4 w-4 text-brand-indigo" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.kpis.totalUsers.toLocaleString() }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ data.kpis.verifiedUsers }} verified ({{ verifiedPercent }}%)
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Active Vaults</span>
            <HardDrive class="h-4 w-4 text-emerald-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.kpis.activeVaults.toLocaleString() }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ data.kpis.totalSpaces.toLocaleString() }} total spaces
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Total Memories</span>
            <ImageIcon class="h-4 w-4 text-violet-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.kpis.totalMemories.toLocaleString() }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ data.kpis.syncedMemories.toLocaleString() }} synced ({{ syncPercent }}%)
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Estimated MRR</span>
            <Wallet class="h-4 w-4 text-amber-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ formatPhp(data.kpis.estimatedMrrPhp) }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Active Plus &amp; Max plans</p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Cloud Storage</span>
            <Cloud class="h-4 w-4 text-sky-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.kpis.totalCloudMb.toFixed(1) }} MB
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ data.kpis.cloudSyncEnabledUsers }} sync enabled
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Private Shares</span>
            <Share2 class="h-4 w-4 text-brand-indigo" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.kpis.totalShares.toLocaleString() }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Shared memories</p>
        </div>
      </section>

      <!-- Trend + Plan Distribution -->
      <section class="grid gap-6 lg:grid-cols-3">
        <!-- 7-Day Activity Trend -->
        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-display text-sm font-bold text-slate-900">
                7-Day Platform Activity
              </h3>
              <p class="text-xs text-slate-500">Daily new signups and captured memories</p>
            </div>
            <div class="flex items-center gap-4 text-[11px] font-semibold">
              <span class="inline-flex items-center gap-1.5 text-slate-600">
                <span class="h-2.5 w-2.5 rounded-xs bg-brand-indigo" />
                Memories
              </span>
              <span class="inline-flex items-center gap-1.5 text-slate-600">
                <span class="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                Signups
              </span>
            </div>
          </div>

          <div class="mt-6 overflow-x-auto pb-1">
            <div class="grid min-w-[360px] grid-cols-7 gap-2 sm:gap-3">
              <div
                v-for="point in data.trend"
                :key="point.date"
                class="flex flex-col items-center gap-2"
              >
                <div
                  class="flex h-36 w-full items-end justify-center gap-1.5 rounded-xl bg-slate-50/80 p-2"
                >
                  <div
                    class="w-3 rounded-t-md bg-brand-indigo transition-all"
                    :style="{
                      height: `${Math.max(6, Math.round((point.memories / maxTrendValue) * 100))}%`,
                    }"
                    :title="`${point.memories} memories`"
                  />
                  <div
                    class="w-3 rounded-t-md bg-emerald-500 transition-all"
                    :style="{
                      height: `${Math.max(6, Math.round((point.signups / maxTrendValue) * 100))}%`,
                    }"
                    :title="`${point.signups} signups`"
                  />
                </div>
                <div class="text-center">
                  <p class="text-[11px] font-bold text-slate-700">{{ point.label }}</p>
                  <p class="text-[10px] text-slate-400">
                    {{ point.memories }}m / {{ point.signups }}u
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Plan Distribution -->
        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center gap-2">
            <TrendingUp class="h-4 w-4 text-brand-indigo" />
            <h3 class="font-display text-sm font-bold text-slate-900">Plan Distribution</h3>
          </div>
          <p class="mt-0.5 text-xs text-slate-500">Active accounts across subscription tiers</p>

          <div class="mt-5 space-y-4">
            <div v-for="plan in planRows" :key="plan.id">
              <div class="flex items-center justify-between text-xs font-semibold">
                <span class="text-slate-700">{{ plan.label }}</span>
                <span class="text-slate-500">{{ plan.count }} ({{ plan.pct }}%)</span>
              </div>
              <div class="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  class="h-full rounded-full transition-all"
                  :class="plan.barClass"
                  :style="{ width: `${plan.pct}%` }"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Recent Signups (Responsive + Paginated) -->
      <section class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div class="border-b border-slate-100 px-5 py-4">
          <h3 class="font-display text-sm font-bold text-slate-900">Recent Signups</h3>
          <p class="text-xs text-slate-500">Latest registered accounts on WhatWasIT?</p>
        </div>

        <!-- Mobile Cards -->
        <div class="divide-y divide-slate-100 md:hidden">
          <div v-for="u in pagedRecentUsers" :key="u.id" class="space-y-2 p-4 text-xs">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="truncate font-bold text-slate-900">{{ u.displayName }}</p>
                <p class="truncate text-[11px] text-slate-500">{{ u.email }}</p>
              </div>
              <span
                class="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                :class="{
                  'bg-slate-100 text-slate-700': u.planId === 'free',
                  'bg-indigo-50 text-brand-deep': u.planId === 'plus',
                  'bg-violet-50 text-violet-700': u.planId === 'max',
                }"
              >
                {{ u.planId }}
              </span>
            </div>
            <div class="flex items-center justify-between text-[11px]">
              <span
                v-if="u.verified"
                class="inline-flex items-center gap-1 font-semibold text-emerald-700"
              >
                <CheckCircle2 class="h-3.5 w-3.5" />
                Verified
              </span>
              <span v-else class="font-semibold text-amber-600">Pending</span>
              <span class="text-slate-400">{{ formatDate(u.createdAt) }}</span>
            </div>
          </div>
          <div v-if="pagedRecentUsers.length === 0" class="p-8 text-center text-xs text-slate-400">
            No user signups yet.
          </div>
        </div>

        <!-- Desktop Table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-left text-xs">
            <thead
              class="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase"
            >
              <tr>
                <th class="px-5 py-3">User</th>
                <th class="px-5 py-3">Plan</th>
                <th class="px-5 py-3">Status</th>
                <th class="px-5 py-3">Joined</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="u in pagedRecentUsers" :key="u.id" class="hover:bg-slate-50/60">
                <td class="px-5 py-3">
                  <p class="font-bold text-slate-900">{{ u.displayName }}</p>
                  <p class="text-[11px] text-slate-500">{{ u.email }}</p>
                </td>
                <td class="px-5 py-3">
                  <span
                    class="rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase"
                    :class="{
                      'bg-slate-100 text-slate-700': u.planId === 'free',
                      'bg-indigo-50 text-brand-deep': u.planId === 'plus',
                      'bg-violet-50 text-violet-700': u.planId === 'max',
                    }"
                  >
                    {{ u.planId }}
                  </span>
                </td>
                <td class="px-5 py-3">
                  <span
                    v-if="u.verified"
                    class="inline-flex items-center gap-1 font-semibold text-emerald-700"
                  >
                    <CheckCircle2 class="h-3.5 w-3.5" />
                    Verified
                  </span>
                  <span v-else class="font-semibold text-amber-600">Pending</span>
                </td>
                <td class="px-5 py-3 text-slate-500">{{ formatDate(u.createdAt) }}</td>
              </tr>
              <tr v-if="pagedRecentUsers.length === 0">
                <td colspan="4" class="px-5 py-8 text-center text-slate-400">
                  No user signups yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPagination
          v-model:page="recentPage"
          :page-size="RECENT_PAGE_SIZE"
          :total="data.recentUsers.length"
          item-label="signups"
        />
      </section>
    </template>
  </div>
</template>
