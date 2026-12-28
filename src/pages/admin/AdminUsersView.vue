<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import type { AdminManagedUser } from '@/@types/admin'
import { AlertCircle, CheckCircle2, Cloud, CloudOff, Search } from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import { adminApi, AdminApiError } from '@/services/adminApi'

const route = useRoute()
const refreshKey = inject<Ref<number>>('adminRefreshKey', ref(0))

const loading = ref(true)
const error = ref<string | null>(null)
const statusMessage = ref<string | null>(null)
const users = ref<AdminManagedUser[]>([])
const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const planFilter = ref<'all' | 'free' | 'plus' | 'max'>('all')
const updatingUserId = ref<number | null>(null)
const page = ref(1)
const PAGE_SIZE = 10

async function loadUsers() {
  loading.value = true
  error.value = null
  try {
    const res = await adminApi.getUsers({
      q: searchQuery.value.trim() || undefined,
      plan: planFilter.value === 'all' ? undefined : planFilter.value,
    })
    users.value = res.users
    page.value = 1
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Failed to load users.'
  } finally {
    loading.value = false
  }
}

onMounted(loadUsers)
watch(refreshKey, loadUsers)
watch(planFilter, loadUsers)
watch(
  () => route.query.q,
  (nextQ) => {
    const val = typeof nextQ === 'string' ? nextQ : ''
    if (val !== searchQuery.value) {
      searchQuery.value = val
      loadUsers()
    }
  },
)

const pagedUsers = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return users.value.slice(start, start + PAGE_SIZE)
})

async function handlePlanChange(user: AdminManagedUser, nextPlan: 'free' | 'plus' | 'max') {
  if (user.planId === nextPlan) return
  updatingUserId.value = user.id
  error.value = null
  statusMessage.value = null
  try {
    const res = await adminApi.updateUserPlan(user.id, nextPlan)
    user.planId = nextPlan
    user.cloudQuotaMb = res.cloudQuotaMb
    statusMessage.value = `Updated ${user.displayName} to ${nextPlan.toUpperCase()} (${res.cloudQuotaMb} MB quota).`
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Could not update user plan.'
  } finally {
    updatingUserId.value = null
  }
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
  <div class="space-y-5">
    <!-- Filter Bar -->
    <div
      class="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 pt-4 pb-0 shadow-xs sm:flex-row sm:items-end sm:justify-between"
    >
      <form class="relative mb-3 flex-1 sm:max-w-md" @submit.prevent="loadUsers">
        <Search
          class="pointer-events-none absolute top-1/2 left-1 h-4 w-4 -translate-y-1/2 text-slate-400"
        />
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search users by name or email..."
          class="w-full border-0 border-b border-slate-200 bg-transparent py-2 pr-2 pl-7 text-xs font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-indigo focus:outline-none"
        />
      </form>

      <div class="flex flex-wrap items-center gap-5 border-t border-slate-100 pt-1 sm:border-t-0 sm:pt-0">
        <button
          v-for="tier in (['all', 'free', 'plus', 'max'] as const)"
          :key="tier"
          type="button"
          class="-mb-px cursor-pointer border-b-2 px-1 pb-3 text-xs capitalize transition-colors"
          :class="
            planFilter === tier
              ? 'border-brand-indigo font-bold text-brand-deep'
              : 'border-transparent font-semibold text-slate-500 hover:border-slate-300 hover:text-slate-900'
          "
          @click="planFilter = tier"
        >
          {{ tier === 'all' ? 'All Plans' : tier }}
        </button>
      </div>
    </div>

    <!-- Status / Error Banners -->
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

    <AdminShimmerSkeleton v-if="loading" variant="table" :rows="7" />

    <!-- Users List -->
    <section v-else class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 class="font-display text-sm font-bold text-slate-900">Registered Members</h2>
          <p class="text-xs text-slate-500">
            {{ users.length.toLocaleString() }} account{{ users.length === 1 ? '' : 's' }} found
          </p>
        </div>
      </div>

      <!-- Mobile Cards -->
      <div class="divide-y divide-slate-100 md:hidden">
        <div v-for="u in pagedUsers" :key="u.id" class="space-y-3 p-4 text-xs">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate font-bold text-slate-900">{{ u.displayName }}</p>
              <p class="truncate text-[11px] text-slate-500">{{ u.email }}</p>
            </div>
            <select
              :value="u.planId"
              :disabled="updatingUserId === u.id"
              class="shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 focus:border-brand-indigo focus:outline-none disabled:opacity-50"
              @change="
                handlePlanChange(
                  u,
                  ($event.target as HTMLSelectElement).value as 'free' | 'plus' | 'max',
                )
              "
            >
              <option value="free">Free</option>
              <option value="plus">Vault Plus</option>
              <option value="max">Vault Max</option>
            </select>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              v-if="u.verified"
              class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
            >
              <CheckCircle2 class="h-3 w-3" />
              Verified
            </span>
            <span
              v-else
              class="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700"
            >
              Unverified
            </span>
            <span class="inline-flex items-center gap-1 text-slate-500">
              <Cloud v-if="u.isSyncEnabled" class="h-3.5 w-3.5 text-brand-indigo" />
              <CloudOff v-else class="h-3.5 w-3.5 text-slate-400" />
              {{ u.isSyncEnabled ? 'Cloud Sync On' : 'Local Only' }}
            </span>
          </div>

          <div class="flex items-center justify-between text-[11px] text-slate-500">
            <span>{{ u.memoryCount }} memories &middot; {{ u.cloudUsedMb.toFixed(1) }}/{{ u.cloudQuotaMb }} MB</span>
            <span>{{ formatDate(u.createdAt) }}</span>
          </div>
        </div>

        <div v-if="pagedUsers.length === 0" class="p-8 text-center text-xs text-slate-400">
          No users match the current filter.
        </div>
      </div>

      <!-- Desktop Table -->
      <div class="hidden overflow-x-auto md:block">
        <table class="w-full text-left text-xs">
          <thead
            class="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase"
          >
            <tr>
              <th class="px-5 py-3">Account</th>
              <th class="px-5 py-3">Verification &amp; Sync</th>
              <th class="px-5 py-3">Vault Usage</th>
              <th class="px-5 py-3">Plan</th>
              <th class="px-5 py-3">Joined</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="pagedUsers.length === 0">
              <td colspan="5" class="px-5 py-8 text-center text-slate-400">
                No users match the current filter.
              </td>
            </tr>
            <tr v-for="u in pagedUsers" :key="u.id" class="hover:bg-slate-50/60">
              <td class="px-5 py-3.5">
                <p class="font-bold text-slate-900">{{ u.displayName }}</p>
                <p class="text-[11px] text-slate-500">{{ u.email }}</p>
                <p class="mt-0.5 text-[10px] text-slate-400">
                  Device: {{ u.primaryDevice || 'Web' }}
                </p>
              </td>

              <td class="px-5 py-3.5 space-y-1">
                <div>
                  <span
                    v-if="u.verified"
                    class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                  >
                    <CheckCircle2 class="h-3 w-3" />
                    Verified
                  </span>
                  <span
                    v-else
                    class="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700"
                  >
                    Unverified
                  </span>
                </div>
                <div class="flex items-center gap-1 text-[11px] text-slate-500">
                  <Cloud v-if="u.isSyncEnabled" class="h-3.5 w-3.5 text-brand-indigo" />
                  <CloudOff v-else class="h-3.5 w-3.5 text-slate-400" />
                  <span>{{ u.isSyncEnabled ? 'Cloud Sync On' : 'Local Only' }}</span>
                </div>
              </td>

              <td class="px-5 py-3.5">
                <p class="font-semibold text-slate-800">
                  {{ u.memoryCount }} memories &middot; {{ u.spaceCount }} spaces
                </p>
                <p class="mt-0.5 text-[11px] text-slate-500">
                  {{ u.cloudUsedMb.toFixed(1) }} / {{ u.cloudQuotaMb }} MB
                </p>
              </td>

              <td class="px-5 py-3.5">
                <select
                  :value="u.planId"
                  :disabled="updatingUserId === u.id"
                  class="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:border-brand-indigo focus:outline-none disabled:opacity-50"
                  @change="
                    handlePlanChange(
                      u,
                      ($event.target as HTMLSelectElement).value as 'free' | 'plus' | 'max',
                    )
                  "
                >
                  <option value="free">Free</option>
                  <option value="plus">Vault Plus</option>
                  <option value="max">Vault Max</option>
                </select>
              </td>

              <td class="px-5 py-3.5 text-slate-500">{{ formatDate(u.createdAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <AdminPagination
        v-model:page="page"
        :page-size="PAGE_SIZE"
        :total="users.length"
        item-label="members"
      />
    </section>
  </div>
</template>
