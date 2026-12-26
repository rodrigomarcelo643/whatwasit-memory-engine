<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { animate, stagger } from 'framer-motion/dom'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Download,
  FolderSync,
  Globe,
  HardDrive,
  Laptop,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UserRound,
  WifiOff,
} from 'lucide-vue-next'
import BrandLogo from '@/components/navbar/BrandLogo.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import SignInModal from '@/components/auth/SignInModal.vue'
import { usePwaInstall } from '@/composables/usePwaInstall'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { useToast } from '@/composables/useToast'
import { useVaultStore } from '@/composables/useVaultStore'
import devLogo from '@/assets/logo/dev_logo.png'

const router = useRouter()
const { canInstall, triggerInstall } = usePwaInstall()
const toast = useToast()
const { isAuthenticated, userName, triggerVaultOpening } = useVaultStore()

const isSignInOpen = ref(false)
const pageRef = ref<HTMLElement | null>(null)
const headerRef = ref<HTMLElement | null>(null)
const heroRef = ref<HTMLElement | null>(null)
const runningAnimations: Array<{ stop?: () => void }> = []

useScrollReveal(pageRef, { staggerStep: 0.09 })

function handleVisibilityChange() {
  if (!document.hidden && pageRef.value) {
    pageRef.value
      .querySelectorAll<HTMLElement>('[data-dl-hero]')
      .forEach((el) => {
        el.style.opacity = '1'
        el.style.transform = 'none'
      })
  }
}

onMounted(async () => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
  await nextTick()

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const heroItems = heroRef.value?.querySelectorAll<HTMLElement>('[data-dl-hero]') ?? []

  if (prefersReduced) {
    if (headerRef.value) headerRef.value.style.opacity = '1'
    heroItems.forEach((el) => (el.style.opacity = '1'))
    return
  }

  if (headerRef.value) {
    runningAnimations.push(
      animate(
        headerRef.value,
        { opacity: [0, 1], y: [-14, 0] },
        { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  if (heroItems.length > 0) {
    runningAnimations.push(
      animate(
        heroItems,
        { opacity: [0, 1], y: [18, 0] },
        {
          duration: 0.48,
          delay: stagger(0.08, { startDelay: 0.08 }),
          ease: [0.22, 1, 0.36, 1],
        },
      ),
    )
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  for (const anim of runningAnimations) {
    anim.stop?.()
  }
  runningAnimations.length = 0
})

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

function handleSignedIn(account: string) {
  const name = userName.value.trim() || (account.includes('@') ? account.split('@')[0] : account)
  const label = !name || name === 'Google Account' ? 'Welcome back' : `Welcome back, ${name}`
  triggerVaultOpening(label)
  router.push('/dashboard')
}

const desktopHighlights = [
  'Direct Downloads folder auto-organizer (PDFs, PNGs, JPGs, Docs)',
  'Strictly-local My Computer visual file explorer without OS File Manager',
  'Native PrintScreen & Ctrl+V screenshot capture into your Vault',
  'Automatic background updates from official releases',
  '100% offline-first with optional encrypted Cloud Sync',
]

const mobileHighlights = [
  'Native-style mobile bottom navigation & quick All Apps launcher',
  'Instant offline recall for receipts, screenshots, places & notes',
  'Local-First AI Assistant right from your phone',
  'Seamless cross-device sync with your Windows Desktop Vault',
  'Installable right now via Android Chrome while Play Store review completes',
]

const platformRows = [
  { feature: 'Offline Memory Vault & Recall Search', desktop: true, mobile: true, web: true },
  { feature: 'Local-First AI Assistant (Ctrl+V & Summaries)', desktop: true, mobile: true, web: true },
  { feature: 'Direct Downloads Auto-Organizer (No Folder Restrictions)', desktop: true, mobile: false, web: 'Folder pick' },
  { feature: 'My Computer Full Local Folder Explorer', desktop: true, mobile: false, web: 'Browser API' },
  { feature: 'Automatic Background App Updates', desktop: true, mobile: true, web: true },
  { feature: 'Optional Cloud Sync across Devices', desktop: true, mobile: true, web: true },
]
</script>

<template>
  <div ref="pageRef" class="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900">
    <!-- Subtle Ambient Glow -->
    <div
      data-parallax="medium"
      aria-hidden="true"
      class="pointer-events-none fixed -top-32 right-0 -z-0 h-96 w-96 rounded-full bg-gradient-to-br from-brand-blue/14 via-brand-indigo/12 to-brand-purple/16 blur-3xl"
    />

    <!-- Top Navigation Header -->
    <header
      ref="headerRef"
      class="sticky top-0 z-30 border-b border-slate-200/75 bg-white/85 opacity-0 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75"
    >
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:h-18 sm:px-6">
        <div class="flex shrink-0 items-center justify-start">
          <BaseButton variant="ghost" size="sm" class="shrink-0 whitespace-nowrap !px-2 sm:!px-3" @click="router.push('/')">
            <ArrowLeft class="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span class="hidden sm:inline">Back to Home</span>
          </BaseButton>
        </div>

        <div class="flex min-w-0 items-center justify-center">
          <div class="origin-center scale-90 sm:scale-100">
            <BrandLogo href="/" :show-tagline="false" />
          </div>
        </div>

        <div class="flex shrink-0 items-center justify-end gap-2">
          <BaseButton
            v-if="isAuthenticated"
            variant="primary"
            size="sm"
            class="shrink-0 whitespace-nowrap"
            @click="router.push('/dashboard')"
          >
            <span>Open Vault</span>
          </BaseButton>
          <template v-else>
            <BaseButton variant="secondary" size="sm" class="shrink-0 whitespace-nowrap" @click="isSignInOpen = true">
              <UserRound class="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>Sign In</span>
            </BaseButton>
            <BaseButton
              variant="primary"
              size="sm"
              class="hidden shrink-0 whitespace-nowrap sm:inline-flex"
              @click="router.push('/signup')"
            >
              <span>Get Started</span>
            </BaseButton>
          </template>
        </div>
      </div>
    </header>

    <!-- Main Download Content -->
    <main class="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <!-- Hero Heading -->
      <div ref="heroRef" class="mx-auto max-w-2xl text-center">
        <span
          data-dl-hero
          class="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white px-3.5 py-1 text-xs font-bold tracking-wider text-brand-deep uppercase opacity-0 shadow-2xs"
        >
          <Download class="h-3.5 w-3.5 text-brand-indigo" />
          Download WhatWasIT?
        </span>
        <h1
          data-dl-hero
          class="font-display mt-4 text-3xl font-extrabold tracking-tight text-slate-950 opacity-0 sm:text-5xl"
        >
          Take your Memory Vault <span class="brand-gradient-text">everywhere</span>
        </h1>
        <p
          data-dl-hero
          class="mt-3 text-sm leading-relaxed text-slate-600 opacity-0 sm:text-base"
        >
          Install WhatWasIT? on Windows Desktop for native Downloads organizing &amp; local file
          exploration, or get it on Android for instant mobile recall.
        </p>

        <div
          data-dl-hero
          class="mt-5 flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-slate-500 opacity-0"
        >
          <span class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 ring-1 ring-slate-200/80">
            <WifiOff class="h-3.5 w-3.5 text-brand-indigo" />
            100% Offline-First
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 ring-1 ring-slate-200/80">
            <ShieldCheck class="h-3.5 w-3.5 text-emerald-600" />
            Private Local Storage
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 ring-1 ring-slate-200/80">
            <RefreshCw class="h-3.5 w-3.5 text-brand-purple" />
            Auto-Updating Desktop Build
          </span>
        </div>
      </div>

      <!-- Two Primary Download Cards: Desktop & Google Play -->
      <div class="mt-12 grid gap-6 lg:grid-cols-2">
        <!-- Windows Desktop Card -->
        <article
          data-reveal-left
          class="flex flex-col justify-between rounded-3xl border border-indigo-200/80 bg-white p-7 shadow-[0_18px_45px_-24px_rgba(37,99,235,0.2)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-24px_rgba(37,99,235,0.28)] sm:p-8"
        >
          <div>
            <div class="flex items-center justify-between gap-3">
              <span
                class="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-brand-deep"
              >
                <Laptop class="h-6 w-6" />
              </span>
              <span
                class="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70"
              >
                Available Now · Windows 10 / 11
              </span>
            </div>

            <h2 class="font-display mt-5 text-2xl font-extrabold tracking-tight text-slate-950">
              WhatWasIT? for Desktop
            </h2>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
              The full local-first desktop companion. Automatically organize your Windows Downloads
              folder, browse local folders visually, and capture screenshots seamlessly.
            </p>

            <ul class="mt-6 space-y-2.5 text-sm text-slate-700">
              <li
                v-for="item in desktopHighlights"
                :key="item"
                class="flex items-start gap-2.5"
              >
                <Check class="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{{ item }}</span>
              </li>
            </ul>
          </div>

          <div class="mt-8 border-t border-slate-100 pt-6">
            <div class="flex flex-wrap items-center gap-3">
              <a
                :href="DESKTOP_DOWNLOAD_URL"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-w-[205px] items-center justify-center gap-3 rounded-xl border border-slate-400/70 bg-black px-5 py-3 text-left text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-neutral-900 hover:shadow-md"
              >
                <svg class="h-7 w-7 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="2" y="2" width="9.2" height="9.2" fill="#F25022" />
                  <rect x="12.8" y="2" width="9.2" height="9.2" fill="#7FBA00" />
                  <rect x="2" y="12.8" width="9.2" height="9.2" fill="#00A4EF" />
                  <rect x="12.8" y="12.8" width="9.2" height="9.2" fill="#FFB900" />
                </svg>
                <div class="leading-none">
                  <span class="block text-[9px] font-semibold tracking-wider text-neutral-200 uppercase">
                    Download for
                  </span>
                  <span class="mt-0.5 block text-[17px] font-semibold tracking-tight text-white">
                    Desktop
                  </span>
                </div>
                <ArrowUpRight class="ml-auto h-4 w-4 text-neutral-300" />
              </a>
            </div>
            <p class="mt-3 text-xs text-slate-500">
              64-bit Windows installer (.exe) with automatic updates. macOS &amp; Linux builds are not
              available yet.
            </p>
          </div>
        </article>

        <!-- Android / Google Play Card -->
        <article
          data-reveal-right
          class="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-7 shadow-[0_18px_45px_-24px_rgba(15,23,42,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-24px_rgba(15,23,42,0.18)] sm:p-8"
        >
          <div>
            <div class="flex items-center justify-between gap-3">
              <span
                class="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-brand-purple"
              >
                <Smartphone class="h-6 w-6" />
              </span>
              <span
                class="rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/70"
              >
                Android · Play Store Coming Soon
              </span>
            </div>

            <h2 class="font-display mt-5 text-2xl font-extrabold tracking-tight text-slate-950">
              WhatWasIT? for Mobile
            </h2>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
              Capture prices, menus, receipts, and quick ideas on the go — with a dedicated mobile
              app layout and full offline support.
            </p>

            <ul class="mt-6 space-y-2.5 text-sm text-slate-700">
              <li
                v-for="item in mobileHighlights"
                :key="item"
                class="flex items-start gap-2.5"
              >
                <Check class="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{{ item }}</span>
              </li>
            </ul>
          </div>

          <div class="mt-8 border-t border-slate-100 pt-6">
            <div class="flex flex-wrap items-center gap-3">
              <button
                type="button"
                class="inline-flex min-w-[205px] cursor-pointer items-center justify-center gap-3 rounded-xl border border-slate-400/70 bg-black px-5 py-3 text-left text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-neutral-900 hover:shadow-md"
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
                  <path
                    fill="#FF3A44"
                    d="M15.9 15.5 12.8 12.4 3.6 21.6c.3.4.9.4 1.6 0l10.7-6.1Z"
                  />
                  <path
                    fill="#FFC900"
                    d="M15.9 9.3 5.2 3.2c-.7-.4-1.3-.4-1.6 0l9.2 9.2 3.1-3.1Z"
                  />
                </svg>
                <div class="leading-none">
                  <span class="block text-[9px] font-semibold tracking-wider text-neutral-200 uppercase">
                    Get it on
                  </span>
                  <span class="mt-0.5 block text-[17px] font-semibold tracking-tight text-white">
                    Google Play
                  </span>
                </div>
              </button>

              <BaseButton
                v-if="canInstall"
                variant="secondary"
                size="md"
                @click="handlePlayStoreClick"
              >
                <Download class="h-4 w-4 text-brand-indigo" />
                <span>Install Web App Now</span>
              </BaseButton>
            </div>
            <p class="mt-3 text-xs text-slate-500">
              While Google Play Store publishing is finalized, you can install WhatWasIT? directly
              on Android Chrome via <strong>Menu → Install app</strong>.
            </p>
          </div>
        </article>
      </div>

      <!-- Platform Comparison Matrix -->
      <section data-reveal-scale class="mt-14">
        <div class="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p class="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-brand-indigo uppercase">
              <FolderSync class="h-3.5 w-3.5" />
              Platform Comparison
            </p>
            <h2 class="font-display mt-1 text-2xl font-extrabold tracking-tight text-slate-950">
              Choose the best way to run your Vault
            </h2>
          </div>
          <BaseButton variant="secondary" size="sm" @click="router.push('/signup')">
            <Globe class="h-3.5 w-3.5 text-brand-indigo" />
            <span>Or use Web App Free</span>
          </BaseButton>
        </div>

        <div class="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
          <div class="overflow-x-auto">
            <table class="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr class="border-b border-slate-200 bg-slate-50/80 text-xs font-bold tracking-wider text-slate-500 uppercase">
                  <th class="px-6 py-4">Capability</th>
                  <th class="px-5 py-4 text-center text-slate-800">
                    <span class="inline-flex items-center gap-1.5">
                      <HardDrive class="h-3.5 w-3.5 text-brand-deep" />
                      Desktop
                    </span>
                  </th>
                  <th class="px-5 py-4 text-center text-slate-800">
                    <span class="inline-flex items-center gap-1.5">
                      <Smartphone class="h-3.5 w-3.5 text-brand-purple" />
                      Android
                    </span>
                  </th>
                  <th class="px-5 py-4 text-center text-slate-800">
                    <span class="inline-flex items-center gap-1.5">
                      <Globe class="h-3.5 w-3.5 text-slate-500" />
                      Web
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr
                  v-for="row in platformRows"
                  :key="row.feature"
                  class="transition-colors hover:bg-indigo-50/25"
                >
                  <td class="px-6 py-3.5 font-medium text-slate-800">{{ row.feature }}</td>
                  <td class="px-5 py-3.5 text-center">
                    <span
                      v-if="row.desktop === true"
                      class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                    >
                      <Check class="h-3.5 w-3.5" />
                      Included
                    </span>
                  </td>
                  <td class="px-5 py-3.5 text-center">
                    <span
                      v-if="row.mobile === true"
                      class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                    >
                      <Check class="h-3.5 w-3.5" />
                      Included
                    </span>
                    <span v-else class="text-xs font-medium text-slate-400">Desktop only</span>
                  </td>
                  <td class="px-5 py-3.5 text-center">
                    <span
                      v-if="row.web === true"
                      class="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-brand-deep"
                    >
                      <Check class="h-3.5 w-3.5" />
                      Included
                    </span>
                    <span
                      v-else
                      class="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600"
                    >
                      {{ row.web }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- Compact Footer -->
      <footer class="mt-14 border-t border-slate-200/80 pt-8">
        <div class="flex flex-col items-center justify-between gap-4 md:flex-row">
          <BrandLogo :show-tagline="false" />

          <p class="text-center text-xs font-medium text-slate-500">
            WhatWasIT? — Save now. Find it whenever you need it.
          </p>

          <div class="inline-flex items-center gap-2">
            <span class="text-xs font-medium text-slate-500">Powered by</span>
            <img :src="devLogo" alt="MarDev" class="h-6 w-auto object-contain" />
          </div>
        </div>
      </footer>
    </main>

    <SignInModal
      :open="isSignInOpen"
      @close="isSignInOpen = false"
      @signed-in="handleSignedIn"
      @switch-to-signup="() => { isSignInOpen = false; router.push('/signup') }"
    />
  </div>
</template>
