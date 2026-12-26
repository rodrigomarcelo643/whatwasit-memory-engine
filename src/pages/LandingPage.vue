<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import ErrorBoundary from '@/components/ErrorBoundary.vue'
import SignInModal from '@/components/auth/SignInModal.vue'
import AppNavbar from '@/components/navbar/AppNavbar.vue'
import HeroSection from '@/components/sections/HeroSection.vue'
import CaptureSection from '@/components/sections/CaptureSection.vue'
import RecallSection from '@/components/sections/RecallSection.vue'
import CollectionsSection from '@/components/sections/CollectionsSection.vue'
import PricingSection from '@/components/sections/PricingSection.vue'
import OfflineSyncSection from '@/components/sections/OfflineSyncSection.vue'
import LandingSkeleton from '@/components/ui/LandingSkeleton.vue'
import SectionSkeletonGate from '@/components/ui/SectionSkeletonGate.vue'
import { useVaultStore } from '@/composables/useVaultStore'

const props = withDefaults(
  defineProps<{
    ready?: boolean
  }>(),
  {
    ready: true,
  },
)

const router = useRouter()
const { userName, triggerVaultOpening } = useVaultStore()
const isSignInOpen = ref(false)
const activeSection = ref('#capture')
const authNotice = ref<string | null>(null)
const isLandingSkeleton = ref(true)
const landingMainRef = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null
let skeletonTimer: ReturnType<typeof setTimeout> | null = null

const sectionIds = ['capture', 'recall', 'collections', 'pricing', 'offline']

function bindSectionObserver() {
  observer?.disconnect()
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          activeSection.value = `#${entry.target.id}`
        }
      }
    },
    { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 },
  )

  for (const id of sectionIds) {
    const el = document.getElementById(id)
    if (el) observer.observe(el)
  }
}

function handleVisibilityChange() {
  if (!document.hidden && landingMainRef.value) {
    landingMainRef.value.style.opacity = '1'
    landingMainRef.value.style.transform = 'none'
  }
}

function finishLandingSkeleton() {
  if (skeletonTimer) clearTimeout(skeletonTimer)
  skeletonTimer = setTimeout(async () => {
    isLandingSkeleton.value = false
    await nextTick()
    bindSectionObserver()
    if (landingMainRef.value && !document.hidden) {
      animate(
        landingMainRef.value,
        { opacity: [0, 1], y: [12, 0] },
        { duration: 0.44, ease: [0.22, 1, 0.36, 1] },
      )
    }
  }, 520)
}

watch(
  () => props.ready,
  (isReady) => {
    if (isReady && isLandingSkeleton.value) {
      finishLandingSkeleton()
    }
  },
)

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
  if (props.ready) {
    finishLandingSkeleton()
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  observer?.disconnect()
  if (skeletonTimer) clearTimeout(skeletonTimer)
})

function handleNavigate(href: string) {
  if (!href.startsWith('#')) {
    router.push(href)
    return
  }

  activeSection.value = href
  const target = document.querySelector<HTMLElement>(href)
  if (!target) return

  const navbarOffset = 72
  const top = target.getBoundingClientRect().top + window.scrollY - navbarOffset
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  history.replaceState(null, '', href)
}

function goToSignUp() {
  isSignInOpen.value = false
  router.push('/signup')
}

function handleSignedIn(account: string) {
  const name = userName.value.trim() || (account.includes('@') ? account.split('@')[0] : account)
  const label = !name || name === 'Google Account' ? 'Welcome back' : `Welcome back, ${name}`
  triggerVaultOpening(label)
  router.push('/dashboard')
}

function showAuthNotice(message: string) {
  authNotice.value = message
  setTimeout(() => {
    if (authNotice.value === message) {
      authNotice.value = null
    }
  }, 3000)
}
</script>

<template>
  <LandingSkeleton v-if="isLandingSkeleton" />

  <div v-else id="top" class="min-h-screen bg-slate-50 text-slate-900">
    <ErrorBoundary title="Navigation failed to load">
      <AppNavbar
        :active-href="activeSection"
        :ready="ready && !isLandingSkeleton"
        @navigate="handleNavigate"
        @sign-in="isSignInOpen = true"
        @sign-up="goToSignUp"
      />
    </ErrorBoundary>

    <SignInModal
      :open="isSignInOpen"
      @close="isSignInOpen = false"
      @signed-in="handleSignedIn"
      @switch-to-signup="goToSignUp"
    />

    <div
      v-if="authNotice"
      role="status"
      class="fixed right-4 bottom-4 z-50 rounded-xl border border-indigo-200/80 bg-white/95 px-4 py-2.5 text-xs font-semibold text-brand-deep shadow-lg backdrop-blur-md"
    >
      {{ authNotice }}
    </div>

    <ErrorBoundary>
      <main ref="landingMainRef">
        <HeroSection @sign-up="goToSignUp" />

        <SectionSkeletonGate section-id="capture" variant="capture">
          <CaptureSection />
        </SectionSkeletonGate>

        <SectionSkeletonGate section-id="recall" variant="recall">
          <RecallSection />
        </SectionSkeletonGate>

        <SectionSkeletonGate section-id="collections" variant="collections">
          <CollectionsSection />
        </SectionSkeletonGate>

        <SectionSkeletonGate section-id="pricing" variant="pricing">
          <PricingSection @sign-up="goToSignUp" />
        </SectionSkeletonGate>

        <SectionSkeletonGate section-id="offline" variant="offline">
          <OfflineSyncSection @sign-up="goToSignUp" />
        </SectionSkeletonGate>
      </main>
    </ErrorBoundary>
  </div>
</template>
