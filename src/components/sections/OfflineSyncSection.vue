<script setup lang="ts">
import { ref } from 'vue'
import type { CapabilityRow } from '@/@types/landing'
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
import { usePwaInstall } from '@/composables/usePwaInstall'
import { useToast } from '@/composables/useToast'
import devLogo from '@/assets/logo/dev_logo.png'

const sectionRef = ref<HTMLElement | null>(null)
useScrollReveal(sectionRef, { staggerStep: 0.08 })

const { canInstall, triggerInstall } = usePwaInstall()
const toast = useToast()

const DESKTOP_DOWNLOAD_URL =
  'https://github.com/rodrigomarcelo643/whatwasit-memory-vault/releases/tag/desktop-latest'

async function handlePlayStoreClick() {
  if (canInstall.value) {
    const outcome = await triggerInstall()
    if (outcome === 'accepted') {
      toast.success('WhatWasIT? installed on your device!')
      return
    }
  }
  toast.info(
    'Google Play Store release is coming soon! On Android Chrome, tap Menu → Install app to get the offline app now.',
    'Google Play · Coming Soon',
  )
}

const emit = defineEmits<{
  (e: 'sign-up'): void
}>()

const capabilities: CapabilityRow[] = [
  {
    feature: 'Save photos, screenshots & notes (Guest or Signed-in)',
    offline: 'yes',
    online: 'yes',
  },
  {
    feature: 'Local-First AI Assistant (Ctrl+V logging, search & summaries)',
    offline: 'yes',
    online: 'yes',
  },
  { feature: 'Local Vault auto-organizer (PDFs, PNGs, JPGs)', offline: 'yes', online: 'yes' },
  { feature: 'My Computer strictly-local visual file explorer', offline: 'yes', online: 'yes' },
  { feature: '4-digit Vault MPIN Lock & Memory Book compiler', offline: 'yes', online: 'yes' },
  { feature: 'Cloud Smart AI Boost (Vault Plus & Max)', offline: 'no', online: 'yes' },
  { feature: 'Optional Cloud backup & cross-device sync', offline: 'no', online: 'yes' },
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
          <p
            class="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-brand-indigo uppercase"
          >
            <Layers class="h-3.5 w-3.5" />
            Offline-First Storage & Cloud Sync
          </p>
          <h2
            class="font-display mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl"
          >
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
              <span
                class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-brand-deep"
              >
                <Database class="h-5 w-5" />
              </span>
              <div>
                <p class="text-xs font-bold text-slate-900">Local Device Vault</p>
                <p class="text-[11px] text-slate-500">100% offline-first storage</p>
              </div>
            </div>

            <ArrowLeftRight class="h-4 w-4 shrink-0 text-brand-indigo" />

            <div class="flex items-center gap-2.5">
              <span
                class="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-brand-purple"
              >
                <Cloud class="h-5 w-5" />
              </span>
              <div>
                <p class="text-xs font-bold text-slate-900">Optional Cloud Sync</p>
                <p class="text-[11px] text-slate-500">Sync across devices anytime</p>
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
              <tr
                class="border-b border-slate-200 bg-slate-50/80 text-xs font-bold tracking-wider text-slate-500 uppercase"
              >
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

        <BaseButton variant="inverse" size="lg" class="relative shrink-0" @click="emit('sign-up')">
          <span>Get Started</span>
          <ArrowUpRight
            class="h-4 w-4 text-brand-indigo transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </BaseButton>
      </div>

      <!-- Compact Footer with App Download Badges -->
      <footer class="mt-12 border-t border-slate-200/80 pt-8">
        <!-- App Download Row (Microsoft Windows + Google Play — classic store badges) -->
        <div
          id="download"
          class="mb-7 flex scroll-mt-24 flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-2xs sm:flex-row"
        >
          <div class="text-center sm:text-left">
            <p class="font-display text-sm font-extrabold text-slate-950">
              Take WhatWasIT? Everywhere
            </p>
            <p class="mt-0.5 text-xs text-slate-500">
              Download for Windows Desktop for native screenshot &amp; Downloads organizing, or get
              it on Android.
            </p>
          </div>

          <div class="flex flex-wrap items-center justify-center gap-3">
            <!-- Microsoft / Windows Store-Style Badge -->
            <a
              :href="DESKTOP_DOWNLOAD_URL"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-w-[178px] items-center gap-3 rounded-lg border border-slate-400/70 bg-black px-4 py-2 text-left text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-neutral-900 hover:shadow-md"
            >
              <svg class="h-7 w-7 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="2" width="9.2" height="9.2" fill="#F25022" />
                <rect x="12.8" y="2" width="9.2" height="9.2" fill="#7FBA00" />
                <rect x="2" y="12.8" width="9.2" height="9.2" fill="#00A4EF" />
                <rect x="12.8" y="12.8" width="9.2" height="9.2" fill="#FFB900" />
              </svg>
              <div class="leading-none">
                <span
                  class="block text-[9px] font-semibold tracking-wider text-neutral-200 uppercase"
                >
                  Download for
                </span>
                <span class="mt-0.5 block text-[17px] font-semibold tracking-tight text-white">
                  Desktop
                </span>
              </div>
            </a>

            <!-- Google Play Store-Style Badge -->
            <button
              type="button"
              class="inline-flex min-w-[178px] cursor-pointer items-center gap-3 rounded-lg border border-slate-400/70 bg-black px-4 py-2 text-left text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-neutral-900 hover:shadow-md"
              @click="handlePlayStoreClick"
            >
              <svg class="h-7 w-7 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#00D2FF"
                  d="M3.6 2.4c-.3.3-.6.8-.6 1.5v16.2c0 .7.3 1.2.6 1.5l.1.1 9.1-9.1v-.2L3.7 2.3l-.1.1Z"
                />
                <path
                  fill="#00F076"
                  d="m15.8 15.6-3-3v-.2l3-3 .1.1 3.6 2c1 .6 1 1.5 0 2.1l-3.6 2-.1 0Z"
                />
                <path fill="#FF3A44" d="M15.9 15.5 12.8 12.4 3.6 21.6c.3.4.9.4 1.6 0l10.7-6.1Z" />
                <path fill="#FFC900" d="M15.9 9.3 5.2 3.2c-.7-.4-1.3-.4-1.6 0l9.2 9.2 3.1-3.1Z" />
              </svg>
              <div class="leading-none">
                <span
                  class="block text-[9px] font-semibold tracking-wider text-neutral-200 uppercase"
                >
                  Get it on
                </span>
                <span class="mt-0.5 block text-[17px] font-semibold tracking-tight text-white">
                  Google Play
                </span>
              </div>
            </button>
          </div>
        </div>

        <div class="flex flex-col items-center justify-between gap-4 md:flex-row">
          <BrandLogo :show-tagline="false" />

          <p class="text-center text-xs font-medium text-slate-500">
            WhatWasIT? — Save now. Find it whenever you need it.
          </p>

          <div class="inline-flex items-center gap-2">
            <span class="text-xs font-medium text-slate-500"> Powered by </span>
            <img :src="devLogo" alt="MarDev" class="h-6 w-auto object-contain" />
          </div>
        </div>
      </footer>
    </div>
  </section>
</template>
