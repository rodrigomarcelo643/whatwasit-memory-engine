<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { animate, stagger } from 'framer-motion/dom'
import { Banknote, Download, FolderKanban, Layers, Menu, Scan, Search, X } from 'lucide-vue-next'
import BrandLogo from './BrandLogo.vue'
import NavbarAuthActions from './NavbarAuthActions.vue'
import NavbarLinks, { type NavLinkItem } from './NavbarLinks.vue'

const defaultLinks: NavLinkItem[] = [
  { label: 'Capture', href: '#capture', icon: Scan },
  { label: 'Recall', href: '#recall', icon: Search },
  { label: 'Collections', href: '#collections', icon: FolderKanban },
  { label: 'Pricing', href: '#pricing', icon: Banknote },
  { label: 'Offline Sync', href: '#offline', icon: Layers },
  { label: 'Download', href: '/download', icon: Download },
]

const props = withDefaults(
  defineProps<{
    links?: NavLinkItem[]
    activeHref?: string
    initialActiveHref?: string
    ready?: boolean
  }>(),
  {
    links: undefined,
    activeHref: undefined,
    initialActiveHref: '#capture',
    ready: true,
  },
)

const emit = defineEmits<{
  (e: 'sign-in'): void
  (e: 'sign-up'): void
  (e: 'navigate', href: string): void
}>()

const router = useRouter()
const navLinks = props.links ?? defaultLinks
const internalActiveHref = ref(props.initialActiveHref)
const resolvedActiveHref = computed(() => props.activeHref ?? internalActiveHref.value)
const isMobileMenuOpen = ref(false)

const headerRef = ref<HTMLElement | null>(null)
const mobileDrawerRef = ref<HTMLElement | null>(null)
const hasAnimatedIn = ref(false)
const runningAnimations: Array<{ stop?: () => void }> = []

function playEntrance() {
  if (hasAnimatedIn.value || !headerRef.value) return
  hasAnimatedIn.value = true

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const slots = headerRef.value.querySelectorAll<HTMLElement>('[data-nav-slot]')

  if (prefersReduced) {
    headerRef.value.style.opacity = '1'
    slots.forEach((el) => (el.style.opacity = '1'))
    return
  }

  runningAnimations.push(
    animate(
      headerRef.value,
      { opacity: [0, 1], y: [-18, 0] },
      { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
    ),
  )

  if (slots.length > 0) {
    runningAnimations.push(
      animate(
        slots,
        { opacity: [0, 1], y: [-10, 0] },
        {
          duration: 0.48,
          delay: stagger(0.08, { startDelay: 0.08 }),
          ease: [0.22, 1, 0.36, 1],
        },
      ),
    )
  }
}

watch(
  () => props.ready,
  (isReady) => {
    if (isReady) playEntrance()
  },
)

watch(isMobileMenuOpen, async (open) => {
  if (!open) return
  await nextTick()
  if (mobileDrawerRef.value) {
    runningAnimations.push(
      animate(
        mobileDrawerRef.value,
        { opacity: [0, 1], y: [-8, 0] },
        { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }
})

onMounted(() => {
  if (props.ready) {
    playEntrance()
  }
})

onBeforeUnmount(() => {
  for (const anim of runningAnimations) {
    anim.stop?.()
  }
  runningAnimations.length = 0
})

function handleNavigate(href: string) {
  internalActiveHref.value = href
  isMobileMenuOpen.value = false
  if (href.startsWith('/')) {
    router.push(href)
    return
  }
  emit('navigate', href)
}

function handleSignIn() {
  isMobileMenuOpen.value = false
  emit('sign-in')
}

function handleSignUp() {
  isMobileMenuOpen.value = false
  emit('sign-up')
}
</script>

<template>
  <header
    ref="headerRef"
    class="sticky top-0 z-50 w-full border-b border-slate-200/75 bg-white/80 opacity-0 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70"
  >
    <div
      class="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
    >
      <!-- Top-Left: Main Logo + Stylish WhatWasIT? Wordmark -->
      <div data-nav-slot class="flex shrink-0 items-center justify-start opacity-0">
        <BrandLogo />
      </div>

      <!-- Center: Primary Navigation Links (Desktop) -->
      <div data-nav-slot class="hidden items-center justify-center opacity-0 xl:flex">
        <NavbarLinks
          :links="navLinks"
          :active-href="resolvedActiveHref"
          orientation="horizontal"
          @navigate="handleNavigate"
        />
      </div>

      <!-- Top-Right: Sign In / Sign Up (Desktop) + Mobile Menu Toggle -->
      <div data-nav-slot class="flex shrink-0 items-center justify-end gap-2 opacity-0">
        <div class="hidden sm:block">
          <NavbarAuthActions @sign-in="handleSignIn" @sign-up="handleSignUp" />
        </div>

        <button
          type="button"
          class="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-indigo/50 xl:hidden"
          :aria-expanded="isMobileMenuOpen"
          aria-label="Toggle navigation menu"
          @click="isMobileMenuOpen = !isMobileMenuOpen"
        >
          <X v-if="isMobileMenuOpen" class="h-5 w-5" />
          <Menu v-else class="h-5 w-5" />
        </button>
      </div>
    </div>

    <!-- Mobile / Tablet Navigation Drawer -->
    <div
      v-if="isMobileMenuOpen"
      ref="mobileDrawerRef"
      class="border-t border-slate-200/80 bg-white/95 px-4 pt-3 pb-5 shadow-lg backdrop-blur-xl xl:hidden"
    >
      <NavbarLinks
        :links="navLinks"
        :active-href="resolvedActiveHref"
        orientation="vertical"
        @navigate="handleNavigate"
      />

      <div class="mt-4 border-t border-slate-100 pt-4 sm:hidden">
        <NavbarAuthActions
          full-width
          @sign-in="handleSignIn"
          @sign-up="handleSignUp"
          @dashboard="isMobileMenuOpen = false"
        />
      </div>
    </div>
  </header>
</template>
