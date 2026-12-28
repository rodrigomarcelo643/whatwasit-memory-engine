<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from 'vue'
import type { AdminFeedSharingResponse } from '@/@types/admin'
import {
  AlertCircle,
  ArrowRight,
  Clapperboard,
  Cloud,
  HardDrive,
  Share2,
  Users,
} from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import { adminApi, AdminApiError } from '@/services/adminApi'

const refreshKey = inject<Ref<number>>('adminRefreshKey', ref(0))

const loading = ref(true)
const error = ref<string | null>(null)
const data = ref<AdminFeedSharingResponse | null>(null)
const activeTab = ref<'feed' | 'shares'>('feed')
const syncFilter = ref<'all' | 'local' | 'cloud'>('all')

const feedPage = ref(1)
const sharesPage = ref(1)
const PAGE_SIZE = 8

async function loadData() {
  loading.value = true
  error.value = null
  try {
    data.value = await adminApi.getFeedSharing()
    feedPage.value = 1
    sharesPage.value = 1
  } catch (err) {
    error.value =
      err instanceof AdminApiError ? err.message : 'Failed to load feed & sharing activity.'
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
watch(refreshKey, loadData)
watch(syncFilter, () => {
  feedPage.value = 1
})

const filteredFeed = computed(() => {
  if (!data.value) return []
  if (syncFilter.value === 'local') return data.value.recentFeed.filter((m) => !m.isSynced)
  if (syncFilter.value === 'cloud') return data.value.recentFeed.filter((m) => m.isSynced)
  return data.value.recentFeed
})

const pagedFeed = computed(() => {
  const start = (feedPage.value - 1) * PAGE_SIZE
  return filteredFeed.value.slice(start, start + PAGE_SIZE)
})

const pagedShares = computed(() => {
  const list = data.value?.recentShares ?? []
  const start = (sharesPage.value - 1) * PAGE_SIZE
  return list.slice(start, start + PAGE_SIZE)
})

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
    <div
      v-if="error"
      class="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
    >
      <AlertCircle class="h-4 w-4 shrink-0" />
      <span>{{ error }}</span>
    </div>

    <AdminShimmerSkeleton v-if="loading" variant="table" :summary-cards="4" :rows="6" />

    <template v-else-if="data">
      <!-- Summary KPI Strip -->
      <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Memory Feed Items</span>
            <Clapperboard class="h-4 w-4 text-brand-indigo" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.summary.totalMemories.toLocaleString() }}
          </p>
          <p class="mt-1 text-xs text-slate-500">
            {{ data.summary.localMemories }} local &middot; {{ data.summary.syncedMemories }} cloud
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Cloud Synced</span>
            <Cloud class="h-4 w-4 text-emerald-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.summary.syncedMemories.toLocaleString() }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Eligible for private sharing</p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Private Shares</span>
            <Share2 class="h-4 w-4 text-violet-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.summary.totalShares.toLocaleString() }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Member-to-member cloud shares</p>
        </div>

        <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div class="flex items-center justify-between text-slate-400">
            <span class="text-xs font-semibold text-slate-500">Active Sharing Network</span>
            <Users class="h-4 w-4 text-sky-600" />
          </div>
          <p class="font-display mt-2 text-2xl font-extrabold text-slate-950">
            {{ data.summary.uniqueSharers }} / {{ data.summary.uniqueRecipients }}
          </p>
          <p class="mt-1 text-xs text-slate-500">Sharers &middot; Recipients</p>
        </div>
      </section>

      <!-- Switch Tabs (Border-Bottom Active State) -->
      <div
        class="flex flex-col gap-3 border-b border-slate-200/90 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex flex-wrap items-center gap-6">
          <button
            type="button"
            class="-mb-px cursor-pointer border-b-2 px-1 pb-3 text-xs transition-colors"
            :class="
              activeTab === 'feed'
                ? 'border-brand-indigo font-bold text-brand-deep'
                : 'border-transparent font-semibold text-slate-500 hover:border-slate-300 hover:text-slate-900'
            "
            @click="activeTab = 'feed'"
          >
            Memory Feed
            <span class="ml-1 text-[11px] text-slate-400">({{ data.recentFeed.length }})</span>
          </button>
          <button
            type="button"
            class="-mb-px cursor-pointer border-b-2 px-1 pb-3 text-xs transition-colors"
            :class="
              activeTab === 'shares'
                ? 'border-brand-indigo font-bold text-brand-deep'
                : 'border-transparent font-semibold text-slate-500 hover:border-slate-300 hover:text-slate-900'
            "
            @click="activeTab = 'shares'"
          >
            Private Shares
            <span class="ml-1 text-[11px] text-slate-400">({{ data.recentShares.length }})</span>
          </button>
        </div>

        <!-- Sequence matches user feed: All -> Local -> Cloud -->
        <div v-if="activeTab === 'feed'" class="flex items-center gap-5">
          <button
            v-for="mode in (['all', 'local', 'cloud'] as const)"
            :key="mode"
            type="button"
            class="-mb-px cursor-pointer border-b-2 px-1 pb-3 text-xs capitalize transition-colors"
            :class="
              syncFilter === mode
                ? 'border-slate-900 font-bold text-slate-950'
                : 'border-transparent font-semibold text-slate-500 hover:border-slate-300 hover:text-slate-900'
            "
            @click="syncFilter = mode"
          >
            {{ mode }}
          </button>
        </div>
      </div>

      <!-- Memory Feed Section -->
      <section
        v-if="activeTab === 'feed'"
        class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div class="border-b border-slate-100 px-5 py-4">
          <h2 class="font-display text-sm font-bold text-slate-900">Recent Memory Feed Captures</h2>
          <p class="text-xs text-slate-500">
            Latest saved memories across vaults, showing local vs. cloud sync status and share count.
          </p>
        </div>

        <!-- Mobile Cards -->
        <div class="divide-y divide-slate-100 md:hidden">
          <div v-for="item in pagedFeed" :key="item.id" class="space-y-2 p-4 text-xs">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="truncate font-bold text-slate-900">{{ item.title }}</p>
                <p class="text-[11px] text-slate-500">
                  {{ item.category }} &middot; {{ item.sizeKb }} KB
                </p>
              </div>
              <span
                v-if="item.isSynced"
                class="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700"
              >
                <Cloud class="h-3 w-3" />
                Cloud
              </span>
              <span
                v-else
                class="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600"
              >
                <HardDrive class="h-3 w-3" />
                Local
              </span>
            </div>
            <div class="flex items-center justify-between text-[11px] text-slate-500">
              <span class="truncate">{{ item.ownerName }}</span>
              <span>{{ item.shareCount }} shares &middot; {{ formatTimestamp(item.createdAt) }}</span>
            </div>
          </div>
          <div v-if="pagedFeed.length === 0" class="p-8 text-center text-xs text-slate-400">
            No memories match this filter.
          </div>
        </div>

        <!-- Desktop Table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-left text-xs">
            <thead
              class="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase"
            >
              <tr>
                <th class="px-5 py-3">Memory</th>
                <th class="px-5 py-3">Owner</th>
                <th class="px-5 py-3">Storage Status</th>
                <th class="px-5 py-3">Shares</th>
                <th class="px-5 py-3">Captured</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-if="pagedFeed.length === 0">
                <td colspan="5" class="px-5 py-8 text-center text-slate-400">
                  No memories match this filter.
                </td>
              </tr>
              <tr v-for="item in pagedFeed" :key="item.id" class="hover:bg-slate-50/60">
                <td class="px-5 py-3.5">
                  <p class="font-bold text-slate-900">{{ item.title }}</p>
                  <p class="mt-0.5 text-[11px] text-slate-500">
                    {{ item.category }} &middot; {{ item.sizeKb }} KB
                  </p>
                </td>
                <td class="px-5 py-3.5">
                  <p class="font-semibold text-slate-800">{{ item.ownerName }}</p>
                  <p class="text-[11px] text-slate-500">{{ item.ownerEmail }}</p>
                </td>
                <td class="px-5 py-3.5">
                  <span
                    v-if="item.isSynced"
                    class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700"
                  >
                    <Cloud class="h-3 w-3" />
                    Cloud Synced
                  </span>
                  <span
                    v-else
                    class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600"
                  >
                    <HardDrive class="h-3 w-3" />
                    Local
                  </span>
                </td>
                <td class="px-5 py-3.5 font-semibold text-slate-700">
                  {{ item.shareCount }}
                </td>
                <td class="px-5 py-3.5 text-slate-500">{{ formatTimestamp(item.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPagination
          v-model:page="feedPage"
          :page-size="PAGE_SIZE"
          :total="filteredFeed.length"
          item-label="memories"
        />
      </section>

      <!-- Private Shares Section -->
      <section
        v-else
        class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div class="border-b border-slate-100 px-5 py-4">
          <h2 class="font-display text-sm font-bold text-slate-900">
            Private Member-to-Member Shares
          </h2>
          <p class="text-xs text-slate-500">
            Direct cloud memories shared between verified WhatWasIT? members.
          </p>
        </div>

        <!-- Mobile Cards -->
        <div class="divide-y divide-slate-100 md:hidden">
          <div v-for="share in pagedShares" :key="share.shareId" class="space-y-2 p-4 text-xs">
            <p class="font-bold text-slate-900">{{ share.memoryTitle }}</p>
            <p class="text-[11px] text-slate-500">{{ share.category }}</p>
            <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span class="font-semibold text-slate-800">{{ share.ownerName }}</span>
              <ArrowRight class="h-3 w-3 text-slate-400" />
              <span class="font-semibold text-brand-deep">{{ share.recipientName }}</span>
            </div>
            <p v-if="share.note" class="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
              “{{ share.note }}”
            </p>
            <p class="text-[11px] text-slate-400">{{ formatTimestamp(share.sharedAt) }}</p>
          </div>
          <div v-if="pagedShares.length === 0" class="p-8 text-center text-xs text-slate-400">
            No private memory shares recorded yet.
          </div>
        </div>

        <!-- Desktop Table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-left text-xs">
            <thead
              class="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase"
            >
              <tr>
                <th class="px-5 py-3">Memory</th>
                <th class="px-5 py-3">Shared By &rarr; Shared With</th>
                <th class="px-5 py-3">Note</th>
                <th class="px-5 py-3">Shared At</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-if="pagedShares.length === 0">
                <td colspan="4" class="px-5 py-8 text-center text-slate-400">
                  No private memory shares recorded yet.
                </td>
              </tr>
              <tr v-for="share in pagedShares" :key="share.shareId" class="hover:bg-slate-50/60">
                <td class="px-5 py-3.5">
                  <p class="font-bold text-slate-900">{{ share.memoryTitle }}</p>
                  <p class="text-[11px] text-slate-500">{{ share.category }}</p>
                </td>
                <td class="px-5 py-3.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <div>
                      <p class="font-semibold text-slate-800">{{ share.ownerName }}</p>
                      <p class="text-[10px] text-slate-400">{{ share.ownerEmail }}</p>
                    </div>
                    <ArrowRight class="h-3.5 w-3.5 text-slate-400" />
                    <div>
                      <p class="font-semibold text-brand-deep">{{ share.recipientName }}</p>
                      <p class="text-[10px] text-slate-400">{{ share.recipientEmail }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-5 py-3.5 text-slate-600">
                  {{ share.note || '—' }}
                </td>
                <td class="px-5 py-3.5 text-slate-500">{{ formatTimestamp(share.sharedAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPagination
          v-model:page="sharesPage"
          :page-size="PAGE_SIZE"
          :total="data.recentShares.length"
          item-label="shares"
        />
      </section>
    </template>
  </div>
</template>
