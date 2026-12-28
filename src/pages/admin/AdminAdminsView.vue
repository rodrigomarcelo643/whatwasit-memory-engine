<script setup lang="ts">
import { computed, inject, onMounted, ref, watch, type Ref } from 'vue'
import type { AdminUser } from '@/@types/admin'
import { AlertCircle, CheckCircle2, ShieldCheck, Trash2, UserPlus } from 'lucide-vue-next'
import AdminPagination from '@/components/admin/AdminPagination.vue'
import AdminShimmerSkeleton from '@/components/admin/AdminShimmerSkeleton.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { adminApi, AdminApiError } from '@/services/adminApi'

const currentAdmin = inject<Ref<AdminUser | null>>('adminUser', ref(null))
const refreshKey = inject<Ref<number>>('adminRefreshKey', ref(0))

const loading = ref(true)
const submitting = ref(false)
const deletingId = ref<number | null>(null)
const error = ref<string | null>(null)
const statusMessage = ref<string | null>(null)
const admins = ref<AdminUser[]>([])
const page = ref(1)
const PAGE_SIZE = 8

const form = ref({
  displayName: '',
  username: '',
  email: '',
  password: '',
  role: 'admin' as 'super_admin' | 'admin' | 'analyst',
})

async function loadAdmins() {
  loading.value = true
  error.value = null
  try {
    const res = await adminApi.getAdmins()
    admins.value = res.admins
    page.value = 1
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Failed to load administrators.'
  } finally {
    loading.value = false
  }
}

onMounted(loadAdmins)
watch(refreshKey, loadAdmins)

const pagedAdmins = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return admins.value.slice(start, start + PAGE_SIZE)
})

async function handleCreateAdmin() {
  error.value = null
  statusMessage.value = null
  submitting.value = true
  try {
    const res = await adminApi.createAdmin({
      displayName: form.value.displayName.trim(),
      username: form.value.username.trim().toLowerCase(),
      email: form.value.email.trim().toLowerCase(),
      password: form.value.password,
      role: form.value.role,
    })
    admins.value.push(res.admin)
    statusMessage.value = `Added administrator ${res.admin.displayName} (@${res.admin.username} · ${res.admin.email}).`
    form.value = {
      displayName: '',
      username: '',
      email: '',
      password: '',
      role: 'admin',
    }
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Could not create administrator.'
  } finally {
    submitting.value = false
  }
}

async function handleDeleteAdmin(target: AdminUser) {
  error.value = null
  statusMessage.value = null
  deletingId.value = target.id
  try {
    await adminApi.deleteAdmin(target.id)
    admins.value = admins.value.filter((a) => a.id !== target.id)
    statusMessage.value = `Removed administrator ${target.displayName}.`
  } catch (err) {
    error.value = err instanceof AdminApiError ? err.message : 'Could not remove administrator.'
  } finally {
    deletingId.value = null
  }
}

function formatRoleLabel(role: string) {
  if (role === 'super_admin') return 'Super Admin'
  if (role === 'analyst') return 'Analyst'
  return 'Admin'
}

function formatDate(iso: string | null) {
  if (!iso) return 'Never'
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
    <!-- Status & Error Banners -->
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

    <AdminShimmerSkeleton v-if="loading" variant="admins" :rows="4" />

    <template v-else>
      <!-- Add Administrator Form -->
      <section class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div class="flex items-center gap-2">
          <UserPlus class="h-4.5 w-4.5 text-brand-indigo" />
          <h2 class="font-display text-sm font-bold text-slate-900">Add Administrator</h2>
        </div>
        <p class="mt-1 text-xs text-slate-500">
          Create a dedicated administrator with a username (for password login) and email address
          (for Google sign-in and account recovery).
        </p>

        <form
          class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          @submit.prevent="handleCreateAdmin"
        >
          <div>
            <label class="block text-[11px] font-bold text-slate-500 uppercase">
              Display Name *
            </label>
            <input
              v-model="form.displayName"
              type="text"
              required
              placeholder="e.g. Jane Santos"
              class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-500 uppercase">Username *</label>
            <input
              v-model="form.username"
              type="text"
              required
              placeholder="e.g. whatwasit@admin_jane"
              class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-500 uppercase">
              Email Address *
            </label>
            <input
              v-model="form.email"
              type="email"
              required
              placeholder="jane@whatwasit.app"
              class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-500 uppercase">Password *</label>
            <input
              v-model="form.password"
              type="password"
              required
              minlength="8"
              placeholder="Minimum 8 characters"
              class="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-[11px] font-bold text-slate-500 uppercase">Role</label>
            <select
              v-model="form.role"
              class="mt-1 w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-brand-indigo focus:bg-white focus:outline-none"
            >
              <option value="super_admin">Super Admin</option>
              <option value="admin">Admin</option>
              <option value="analyst">Analyst</option>
            </select>
          </div>

          <div class="flex items-end">
            <BaseButton type="submit" variant="primary" size="md" full-width :disabled="submitting">
              <UserPlus class="h-3.5 w-3.5" />
              <span>{{ submitting ? 'Adding...' : 'Add Administrator' }}</span>
            </BaseButton>
          </div>
        </form>
      </section>

      <!-- Administrators List -->
      <section class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div class="border-b border-slate-100 px-5 py-4">
          <h3 class="font-display text-sm font-bold text-slate-900">Administrator Accounts</h3>
          <p class="text-xs text-slate-500">
            {{ admins.length }} authorized administrator{{ admins.length === 1 ? '' : 's' }}
          </p>
        </div>

        <!-- Mobile Cards -->
        <div class="divide-y divide-slate-100 md:hidden">
          <div v-for="a in pagedAdmins" :key="a.id" class="space-y-2.5 p-4 text-xs">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="truncate font-bold text-slate-900">{{ a.displayName }}</p>
                <p class="truncate text-[11px] text-slate-500">{{ a.email }}</p>
                <p class="mt-0.5 truncate font-mono text-[11px] text-slate-600">
                  {{ a.username || '—' }}
                </p>
              </div>
              <span
                class="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-deep"
              >
                <ShieldCheck class="h-3 w-3" />
                {{ formatRoleLabel(a.role) }}
              </span>
            </div>

            <div class="flex items-center justify-between text-[11px]">
              <span class="text-slate-400">Last login: {{ formatDate(a.lastLoginAt) }}</span>
              <button
                v-if="currentAdmin?.id !== a.id"
                type="button"
                :disabled="deletingId === a.id"
                class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                @click="handleDeleteAdmin(a)"
              >
                <Trash2 class="h-3.5 w-3.5" />
                Remove
              </button>
              <span v-else class="font-semibold text-slate-400">Current session</span>
            </div>
          </div>
        </div>

        <!-- Desktop Table -->
        <div class="hidden overflow-x-auto md:block">
          <table class="w-full text-left text-xs">
            <thead
              class="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase"
            >
              <tr>
                <th class="px-5 py-3">Administrator</th>
                <th class="px-5 py-3">Username</th>
                <th class="px-5 py-3">Role</th>
                <th class="px-5 py-3">Last Login</th>
                <th class="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="a in pagedAdmins" :key="a.id" class="hover:bg-slate-50/60">
                <td class="px-5 py-3.5">
                  <p class="font-bold text-slate-900">{{ a.displayName }}</p>
                  <p class="text-[11px] text-slate-500">{{ a.email }}</p>
                </td>
                <td class="px-5 py-3.5 font-mono text-[11px] font-semibold text-slate-700">
                  {{ a.username || '—' }}
                </td>
                <td class="px-5 py-3.5">
                  <span
                    class="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-deep"
                  >
                    <ShieldCheck class="h-3 w-3" />
                    {{ formatRoleLabel(a.role) }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-slate-500">{{ formatDate(a.lastLoginAt) }}</td>
                <td class="px-5 py-3.5 text-right">
                  <button
                    v-if="currentAdmin?.id !== a.id"
                    type="button"
                    :disabled="deletingId === a.id"
                    class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                    @click="handleDeleteAdmin(a)"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                    Remove
                  </button>
                  <span v-else class="text-[11px] font-semibold text-slate-400">
                    Current session
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <AdminPagination
          v-model:page="page"
          :page-size="PAGE_SIZE"
          :total="admins.length"
          item-label="administrators"
        />
      </section>
    </template>
  </div>
</template>
