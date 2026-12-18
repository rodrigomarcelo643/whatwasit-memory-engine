<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import ErrorBoundary from '@/components/ErrorBoundary.vue'
import SignInModal from '@/components/auth/SignInModal.vue'
import AppNavbar from '@/components/navbar/AppNavbar.vue'
import HeroSection from '@/components/sections/HeroSection.vue'
import CaptureSection from '@/components/sections/CaptureSection.vue'
import RecallSection from '@/components/sections/RecallSection.vue'
import CollectionsSection from '@/components/sections/CollectionsSection.vue'
import OfflineSyncSection from '@/components/sections/OfflineSyncSection.vue'
import { useVaultStore } from '@/composables/useVaultStore'

withDefaults(
  defineProps<{
    ready?: boolean
  }>(),
  {
    ready: true,
  },
)

const router = useRouter()
const { triggerVaultOpening } = useVaultStore()
const isSignInOpen = ref(false)
const activeSection = ref('#capture')
const authNotice = ref<string | null>(null)
let observer: IntersectionObserver | null = null

const sectionIds = ['capture', 'recall', 'collections', 'offline']

onMounted(() => {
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
})

onBeforeUnmount(() => {
  observer?.disconnect()
})

function handleNavigate(href: string) {
  activeSection.value = href
  if (!href.startsWith('#')) return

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
  const label = account === 'Google Account' ? 'Welcome back' : `Welcome back, ${account.split('@')[0]}`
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
  <div id="top" class="min-h-screen bg-slate-50 text-slate-900">
    <ErrorBoundary title="Navigation failed to load">
      <AppNavbar
        :active-href="activeSection"
        :ready="ready"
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
      <main>
        <HeroSection @sign-up="goToSignUp" />
        <CaptureSection />
        <RecallSection />
        <CollectionsSection />
        <OfflineSyncSection @sign-up="goToSignUp" />
      </main>
    </ErrorBoundary>
  </div>
</template>
