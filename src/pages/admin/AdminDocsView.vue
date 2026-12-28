<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Database,
  HardDrive,
  Lock,
  Server,
  ShieldCheck,
  Tags,
  UserCog,
  Users,
} from 'lucide-vue-next'

const router = useRouter()

const modules = [
  {
    title: 'Analytics & Telemetry',
    description:
      'Track total users, verification rates, active vaults, cloud storage consumption, private sharing activity, 7-day capture trends, and estimated MRR.',
    to: '/admin/v1/analytics',
    icon: BarChart3,
    badge: 'Monitoring',
  },
  {
    title: 'Active Vaults Monitor',
    description:
      'Inspect every active user vault in real time — spaces created, total vs. cloud-synced memories, storage quota usage, and last capture activity.',
    to: '/admin/v1/vaults',
    icon: HardDrive,
    badge: 'Experience',
  },
  {
    title: 'Users Management',
    description:
      'Search accounts by name or email, filter by subscription tier, check email verification and sync health, and upgrade or downgrade plans.',
    to: '/admin/v1/users',
    icon: Users,
    badge: 'Accounts',
  },
  {
    title: 'Pricing & Plans',
    description:
      'Manage Free Vault, Vault Plus, and Vault Max pricing (monthly/yearly PHP), cloud storage quotas (MB), and device limits.',
    to: '/admin/v1/pricing',
    icon: Tags,
    badge: 'Billing',
  },
  {
    title: 'Feed & Private Sharing',
    description:
      'Monitor recent Memory Feed captures (Local vs. Cloud synced) and direct user-to-user private memory shares across verified accounts.',
    to: '/admin/v1/feed-sharing',
    icon: Clapperboard,
    badge: 'Feed & Share',
  },
  {
    title: 'Administrators',
    description:
      'Add or manage administrator accounts with both username and email credentials for password and Google sign-in access.',
    to: '/admin/v1/admins',
    icon: UserCog,
    badge: 'Access',
  },
]

const endpoints = [
  { method: 'GET', path: '/admin/api/v1/health', auth: 'Public', purpose: 'Admin API health check & version info' },
  { method: 'POST', path: '/admin/api/v1/auth/login', auth: 'Public', purpose: 'Authenticate admin account and issue 7-day Bearer token' },
  { method: 'GET', path: '/admin/api/v1/auth/me', auth: 'Bearer', purpose: 'Fetch authenticated administrator profile' },
  { method: 'POST', path: '/admin/api/v1/auth/logout', auth: 'Bearer', purpose: 'Revoke current admin session token' },
  { method: 'GET', path: '/admin/api/v1/analytics', auth: 'Bearer', purpose: 'Platform KPIs, plan distribution, 7-day trend, recent signups' },
  { method: 'GET', path: '/admin/api/v1/users', auth: 'Bearer', purpose: 'List & filter users (?q=search&plan=free|plus|max)' },
  { method: 'PUT', path: '/admin/api/v1/users/:id/plan', auth: 'Bearer', purpose: 'Update user subscription plan and sync cloud quota MB' },
  { method: 'GET', path: '/admin/api/v1/vaults', auth: 'Bearer', purpose: 'Monitor active vaults, spaces, synced counts, and storage' },
  { method: 'GET', path: '/admin/api/v1/feed-sharing', auth: 'Bearer', purpose: 'Monitor Memory Feed captures (Local/Cloud) & private user shares' },
  { method: 'GET', path: '/admin/api/v1/admins', auth: 'Bearer', purpose: 'List administrator accounts (username, email, role)' },
  { method: 'POST', path: '/admin/api/v1/admins', auth: 'Bearer', purpose: 'Create administrator with displayName, username, email & password' },
  { method: 'GET', path: '/admin/api/v1/pricing', auth: 'Bearer', purpose: 'List configurable Free / Plus / Max plan definitions' },
  { method: 'PUT', path: '/admin/api/v1/pricing/:planId', auth: 'Bearer', purpose: 'Update plan pricing, quota MB, tagline, and device limits' },
]

const checklists = [
  {
    title: 'User Experience & Sync Health',
    items: [
      'Check Verified Users vs. Total Users in Analytics to spot email delivery friction.',
      'Compare Synced Memories vs. Total Memories in Active Vaults to detect sync bottlenecks.',
      'Watch accounts approaching 80%+ cloud quota in Active Vaults before captures fail.',
    ],
  },
  {
    title: 'Pricing & Plan Operations',
    items: [
      'Use Pricing & Plans to adjust PHP monthly/yearly rates or storage quotas centrally.',
      'Updating a user plan in Users Management automatically syncs their cloud_quota_mb.',
      'Review Estimated MRR in Analytics after tier adjustments.',
    ],
  },
]
</script>

<template>
  <div class="space-y-6">
    <!-- Hero Intro Banner -->
    <section class="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7">
      <div class="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div class="max-w-2xl">
          <span
            class="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-[11px] font-bold tracking-wide text-brand-deep"
          >
            <BookOpen class="h-3.5 w-3.5 text-brand-indigo" />
            Admin Console Documentation
          </span>
          <h2 class="font-display mt-3 text-2xl font-extrabold tracking-[-0.02em] text-slate-950">
            WhatWasIT? Operations &amp; Platform Guide
          </h2>
          <p class="mt-2 text-sm leading-relaxed text-slate-600">
            This console runs on a dedicated, isolated PHP backend (<code
              class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800"
              >/backend/admin/api/v1</code
            >) with separate administrator authentication and sessions. Use the modules below to
            monitor user experience, active vaults, pricing tiers, and platform analytics.
          </p>
        </div>

        <button
          type="button"
          class="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-brand-indigo px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-deep"
          @click="router.push('/admin/v1/analytics')"
        >
          Open Live Analytics
          <ArrowRight class="h-4 w-4" />
        </button>
      </div>
    </section>

    <!-- Core Admin Functionalities Grid -->
    <section>
      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-xs font-bold tracking-[0.14em] text-slate-400 uppercase">
          Core Admin Modules
        </h3>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <button
          v-for="mod in modules"
          :key="mod.to"
          type="button"
          class="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-xs transition-all hover:border-brand-indigo/40 hover:shadow-md"
          @click="router.push(mod.to)"
        >
          <div>
            <div class="flex items-center justify-between gap-3">
              <div
                class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-brand-indigo"
              >
                <component :is="mod.icon" class="h-5 w-5" />
              </div>
              <span
                class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600"
              >
                {{ mod.badge }}
              </span>
            </div>

            <h4 class="font-display mt-4 text-base font-bold text-slate-900">
              {{ mod.title }}
            </h4>
            <p class="mt-1.5 text-xs leading-relaxed text-slate-500">
              {{ mod.description }}
            </p>
          </div>

          <div
            class="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-indigo transition-transform group-hover:translate-x-0.5"
          >
            Open module
            <ArrowRight class="h-3.5 w-3.5" />
          </div>
        </button>
      </div>
    </section>

    <!-- Architecture & Isolation Summary -->
    <section class="grid gap-4 md:grid-cols-3">
      <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div class="flex items-center gap-2.5 text-slate-900">
          <Server class="h-4.5 w-4.5 text-brand-indigo" />
          <h4 class="text-sm font-bold">Separate Admin Backend</h4>
        </div>
        <p class="mt-2 text-xs leading-relaxed text-slate-500">
          All admin endpoints live under
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">backend/admin/</code>
          and are proxied at
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">/admin-api/v1</code>,
          decoupled from the regular user API.
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div class="flex items-center gap-2.5 text-slate-900">
          <Lock class="h-4.5 w-4.5 text-brand-indigo" />
          <h4 class="text-sm font-bold">Isolated Auth &amp; Tokens</h4>
        </div>
        <p class="mt-2 text-xs leading-relaxed text-slate-500">
          Administrators authenticate against dedicated
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">admins</code> and
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">admin_sessions</code>
          tables with separate browser storage (<code class="font-mono text-[11px]"
            >whatwasit_admin_token</code
          >).
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div class="flex items-center gap-2.5 text-slate-900">
          <Database class="h-4.5 w-4.5 text-brand-indigo" />
          <h4 class="text-sm font-bold">Live Vault Telemetry</h4>
        </div>
        <p class="mt-2 text-xs leading-relaxed text-slate-500">
          Reads live metrics directly from
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">users</code>,
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">memories</code>,
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">spaces</code>,
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">memory_shares</code>,
          and
          <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">pricing_plans</code>.
        </p>
      </div>
    </section>

    <!-- Operational Checklists -->
    <section class="grid gap-4 md:grid-cols-2">
      <div
        v-for="list in checklists"
        :key="list.title"
        class="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
      >
        <div class="flex items-center gap-2 text-slate-900">
          <ShieldCheck class="h-4.5 w-4.5 text-emerald-600" />
          <h4 class="text-sm font-bold">{{ list.title }}</h4>
        </div>
        <ul class="mt-3 space-y-2.5">
          <li
            v-for="item in list.items"
            :key="item"
            class="flex items-start gap-2 text-xs leading-relaxed text-slate-600"
          >
            <CheckCircle2 class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span>{{ item }}</span>
          </li>
        </ul>
      </div>
    </section>

    <!-- API Endpoint Reference Table -->
    <section class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <div class="border-b border-slate-100 px-5 py-4">
        <h3 class="font-display text-sm font-bold text-slate-900">
          Admin API v1 Endpoint Reference
        </h3>
        <p class="mt-0.5 text-xs text-slate-500">
          All protected endpoints require
          <code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]"
            >Authorization: Bearer &lt;admin_token&gt;</code
          >.
        </p>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase">
            <tr>
              <th class="px-5 py-3">Method</th>
              <th class="px-5 py-3">Endpoint</th>
              <th class="px-5 py-3">Auth</th>
              <th class="px-5 py-3">Description</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="ep in endpoints" :key="`${ep.method}-${ep.path}`" class="hover:bg-slate-50/60">
              <td class="px-5 py-3">
                <span
                  class="inline-flex rounded-md px-2 py-0.5 font-mono text-[11px] font-bold"
                  :class="{
                    'bg-emerald-50 text-emerald-700': ep.method === 'GET',
                    'bg-indigo-50 text-brand-deep': ep.method === 'POST',
                    'bg-amber-50 text-amber-700': ep.method === 'PUT',
                  }"
                >
                  {{ ep.method }}
                </span>
              </td>
              <td class="px-5 py-3 font-mono text-[11px] font-semibold text-slate-800">
                {{ ep.path }}
              </td>
              <td class="px-5 py-3">
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="
                    ep.auth === 'Public'
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-indigo-50 text-brand-indigo'
                  "
                >
                  {{ ep.auth }}
                </span>
              </td>
              <td class="px-5 py-3 text-slate-600">{{ ep.purpose }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
