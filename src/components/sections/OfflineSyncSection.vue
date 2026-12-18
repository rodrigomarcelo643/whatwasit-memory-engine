<script setup lang="ts">
import { ref } from 'vue'
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Cloud,
  Database,
  Layers,
  Minus,
  WifiOff,
} from 'lucide-vue-next'
import BrandLogo from '@/components/navbar/BrandLogo.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'
import devLogo from '@/assets/logo/dev_logo.png'

const sectionRef = ref<HTMLElement | null>(null)
useScrollReveal(sectionRef, { staggerStep: 0.08 })

const emit = defineEmits<{
  (e: 'sign-up'): void
}>()

interface CapabilityRow {
  feature: string
  offline: 'yes' | 'limited' | 'no'
  online: 'yes'
}

const capabilities: CapabilityRow[] = [
  { feature: 'Save photos, screenshots & notes', offline: 'yes', online: 'yes' },
  { feature: 'Browse memories & collections', offline: 'yes', online: 'yes' },
  { feature: 'Keyword & OCR text search', offline: 'yes', online: 'yes' },
  { feature: 'Expandable categories & tags', offline: 'yes', online: 'yes' },
  { feature: 'Local resurfacing reminders', offline: 'yes', online: 'yes' },
  { feature: 'AI semantic search', offline: 'limited', online: 'yes' },
  { feature: 'Cloud backup', offline: 'no', online: 'yes' },
  { feature: 'Cross-device sync', offline: 'no', online: 'yes' },
]
</script>

<template>
  <section
    id="offline"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden border-t border-slate-200/70 bg-slate-50 pt-22 pb-12 sm:pt-28"
  >
    <!-- Parallax ambient glow -->
    <div
      data-parallax="medium"
      aria-hidden="true"
      class="pointer-events-none absolute top-12 left-1/2 -z-0 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-blue/12 via-brand-indigo/12 to-brand-purple/14 blur-3xl"
    />

    <div class="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Section Header + Local-to-Cloud Sync Visual Strip -->
      <div class="grid items-end gap-8 lg:grid-cols-12">
        <div data-reveal-left class="lg:col-span-7">
          <p class="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-brand-indigo uppercase">
            <Layers class="h-3.5 w-3.5" />
            Offline-First Storage & Cloud Sync
          </p>
          <h2 class="font-display mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Fast without signal. Seamlessly synced when online.
          </h2>
          <p class="mt-3 text-base leading-relaxed text-slate-600">
            Your device is always the primary source of truth. Capture in basements, subways, or on
            flights — then automatically back up and sync across devices once you reconnect.
          </p>
        </div>

        <!-- Mini Local ↔ Cloud Architecture Pill -->
        <div data-parallax="reverse-slow" class="lg:col-span-5">
          <div
            data-reveal-right
            class="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-white/95 p-4 shadow-xs"
          >
            <div class="flex items-center gap-2.5">
              <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-brand-deep">
                <Database class="h-5 w-5" />
              </span>
              <div>
                <p class="text-xs font-bold text-slate-900">Local SQLite</p>
                <p class="text-[11px] text-slate-500">Instant offline writes</p>
              </div>
            </div>

            <ArrowLeftRight class="h-4 w-4 shrink-0 text-brand-indigo" />

            <div class="flex items-center gap-2.5">
              <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-brand-purple">
                <Cloud class="h-5 w-5" />
              </span>
              <div>
                <p class="text-xs font-bold text-slate-900">Cloud Sync</p>
                <p class="text-[11px] text-slate-500">Outbox & delta pull</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Offline vs Online Matrix -->
      <div
        data-reveal-scale
        class="mt-10 overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_18px_45px_-24px_rgba(15,23,42,0.14)]"
      >
        <div class="overflow-x-auto">
          <table class="w-full min-w-[520px] border-collapse text-left">
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/80 text-xs font-bold tracking-wider text-slate-500 uppercase">
                <th class="px-6 py-4">Feature</th>
                <th class="px-6 py-4 text-center">
                  <span class="inline-flex items-center gap-1.5 text-slate-800">
                    <WifiOff class="h-3.5 w-3.5 text-brand-indigo" />
                    Offline
                  </span>
                </th>
                <th class="px-6 py-4 text-center">
                  <span class="inline-flex items-center gap-1.5 text-slate-800">
                    <Cloud class="h-3.5 w-3.5 text-brand-purple" />
                    Online
                  </span>
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm">
              <tr
                v-for="row in capabilities"
                :key="row.feature"
                class="transition-colors hover:bg-indigo-50/30"
              >
                <td class="px-6 py-3.5 font-medium text-slate-800">{{ row.feature }}</td>
                <td class="px-6 py-3.5 text-center">
                  <span
                    v-if="row.offline === 'yes'"
                    class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                  >
                    <Check class="h-3.5 w-3.5" />
                    Yes
                  </span>
                  <span
                    v-else-if="row.offline === 'limited'"
                    class="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700"
                  >
                    Limited
                  </span>
                  <span
                    v-else
                    class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500"
                  >
                    <Minus class="h-3.5 w-3.5" />
                    No
                  </span>
                </td>
                <td class="px-6 py-3.5 text-center">
                  <span
                    class="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-brand-deep"
                  >
                    <Check class="h-3.5 w-3.5" />
                    Yes
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Bottom CTA Banner -->
      <div
        data-reveal-scale
        class="relative mt-14 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-8 text-white shadow-xl sm:flex-row sm:items-center sm:p-10"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-brand-purple/25 blur-3xl"
        />

        <div class="relative">
          <h3 class="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Ready to build your personal memory engine?
          </h3>
          <p class="mt-2 max-w-xl text-sm text-indigo-100/80 sm:text-base">
            Save screenshots, links, places, and ideas offline — and find them whenever you need
            them.
          </p>
        </div>

        <BaseButton
          variant="inverse"
          size="lg"
          class="relative shrink-0"
          @click="emit('sign-up')"
        >
          <span>Get Started</span>
          <ArrowUpRight class="h-4 w-4 text-brand-indigo transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </BaseButton>
      </div>

      <!-- Compact Footer -->
      <footer
        class="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200/80 pt-8 md:flex-row"
      >
        <BrandLogo :show-tagline="false" />

        <p class="text-center text-xs font-medium text-slate-500">
          WhatWasIT? — Save now. Find it whenever you need it.
        </p>

        <div class="inline-flex items-center gap-2">
          <span class="text-xs font-medium text-slate-500">
            Powered by
          </span>
          <img
            :src="devLogo"
            alt="MarDev"
            class="h-6 w-auto object-contain"
          />
        </div>
      </footer>
    </div>
  </section>
</template>
