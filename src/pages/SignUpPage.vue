<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  BookOpen,
  Check,
  CheckCircle2,
  Cloud,
  Crown,
  Dumbbell,
  Film,
  FolderCheck,
  FolderSync,
  Gift,
  Hammer,
  HardDrive,
  Heart,
  Info,
  KeyRound,
  Laptop,
  Lightbulb,
  Lock,
  Mail,
  MapPin,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  UserRound,
  Utensils,
  WifiOff,
  X,
  Zap,
} from 'lucide-vue-next'
import BrandLogo from '@/components/navbar/BrandLogo.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import SignInModal from '@/components/auth/SignInModal.vue'
import LegalModal from '@/components/auth/LegalModal.vue'
import AuthPageSkeleton from '@/components/ui/AuthPageSkeleton.vue'
import { useFileOrganizer } from '@/composables/useFileOrganizer'
import { useVaultStore, VAULT_PLANS, type VaultPlanId } from '@/composables/useVaultStore'
import { api, ApiError, USE_BACKEND } from '@/services/api'
import { requestGoogleAccessToken } from '@/utils/googleAuth'

const props = withDefaults(
  defineProps<{
    ready?: boolean
  }>(),
  {
    ready: true,
  },
)

const router = useRouter()
const {
  pendingGoogleSignup,
  isOfflineMode,
  triggerVaultOpening,
  registerWithBackend,
  verifyEmailWithBackend,
  loginWithGoogleBackend,
  completeGoogleSignupWithBackend,
  clearPendingGoogleSignup,
  upgradePlan,
  saveVaultLockSetting,
} = useVaultStore()
const {
  isElectronApp,
  isBrowserFsSupported,
  isConnected: isLocalFolderConnected,
  sourceFolderLabel: localFolderLabel,
  organizerError,
  connectDefaultDownloads,
  pickFolderToOrganize,
} = useFileOrganizer()
const isRegistering = ref(false)
const isGoogleLoading = ref(false)
const isGoogleOnboarding = computed(() => Boolean(pendingGoogleSignup.value))
const isEmailVerified = ref(!USE_BACKEND)
const verificationCode = ref('')
const isVerifyingEmail = ref(false)
const verificationError = ref<string | null>(null)
const resendInfo = ref<string | null>(null)

const isPageSkeleton = ref(true)
const pageShellRef = ref<HTMLElement | null>(null)
let skeletonTimer: ReturnType<typeof setTimeout> | null = null

function finishPageSkeleton() {
  if (skeletonTimer) clearTimeout(skeletonTimer)
  skeletonTimer = setTimeout(async () => {
    isPageSkeleton.value = false
    await nextTick()
    if (pageShellRef.value) {
      animate(
        pageShellRef.value,
        { opacity: [0, 1], y: [10, 0] },
        { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
      )
    }
  }, 420)
}

watch(
  () => props.ready,
  (isReady) => {
    if (isReady && isPageSkeleton.value) finishPageSkeleton()
  },
)

onMounted(() => {
  if (pendingGoogleSignup.value) {
    email.value = pendingGoogleSignup.value.email
    displayName.value = pendingGoogleSignup.value.displayName
  }
  if (props.ready) finishPageSkeleton()
})

onBeforeUnmount(() => {
  if (skeletonTimer) clearTimeout(skeletonTimer)
})

type OnboardingStep = 1 | 2 | 3 | 4 | 5

const currentStep = ref<OnboardingStep>(1)
const stepContainerRef = ref<HTMLElement | null>(null)
const isSignInOpen = ref(false)
const legalModalOpen = ref(false)
const legalModalMode = ref<'terms' | 'privacy'>('terms')

// Step 1: Account + Terms/Privacy
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const agreedToTerms = ref(false)
const stepError = ref<string | null>(null)

const passwordChecks = computed(() => [
  { id: 'length', label: 'At least 8 characters', passed: password.value.length >= 8 },
  { id: 'upper', label: '1 uppercase letter (A-Z)', passed: /[A-Z]/.test(password.value) },
  { id: 'lower', label: '1 lowercase letter (a-z)', passed: /[a-z]/.test(password.value) },
  { id: 'special', label: '1 special character (!@#$...)', passed: /[^A-Za-z0-9]/.test(password.value) },
])

const passedCheckCount = computed(
  () => passwordChecks.value.filter((c) => c.passed).length,
)

const isPasswordValid = computed(() => passedCheckCount.value === passwordChecks.value.length)

const confirmPasswordError = computed(() =>
  confirmPassword.value.length > 0 && confirmPassword.value !== password.value
    ? 'Passwords do not match.'
    : null,
)

const passwordsMatch = computed(
  () => confirmPassword.value.length > 0 && confirmPassword.value === password.value,
)

const passwordStrength = computed(() => {
  if (!password.value) return { label: '', barClass: 'bg-slate-200', textClass: 'text-slate-400' }
  if (passedCheckCount.value <= 1) return { label: 'Weak', barClass: 'bg-rose-500', textClass: 'text-rose-600' }
  if (passedCheckCount.value === 2) return { label: 'Fair', barClass: 'bg-amber-500', textClass: 'text-amber-600' }
  if (passedCheckCount.value === 3) return { label: 'Good', barClass: 'bg-blue-500', textClass: 'text-brand-blue' }
  return { label: 'Strong', barClass: 'bg-emerald-500', textClass: 'text-emerald-600' }
})

// Step 2: Simple Details
const displayName = ref('')

watch(pendingGoogleSignup, (profile) => {
  if (profile) {
    email.value = profile.email
    if (!displayName.value.trim()) {
      displayName.value = profile.displayName
    }
  }
})
const primaryDevice = ref<'android' | 'ios' | 'web'>('android')
const resurfacingFrequency = ref<'daily' | 'weekly' | 'biweekly' | 'off'>('weekly')

// Step 3: Expandable Best Picks Categories for Dashboard
interface CategoryPick {
  id: string
  name: string
  hint: string
  icon: Component
  iconBg: string
  custom?: boolean
}

const availableCategories = ref<CategoryPick[]>([
  { id: 'shopping', name: 'Shopping', hint: 'Shoes, gear & prices', icon: ShoppingBag, iconBg: 'bg-blue-50 text-brand-deep' },
  { id: 'places', name: 'Places', hint: 'Spots to visit', icon: MapPin, iconBg: 'bg-amber-50 text-amber-700' },
  { id: 'learning', name: 'Learning', hint: 'Tutorials & guides', icon: BookOpen, iconBg: 'bg-violet-50 text-violet-700' },
  { id: 'food', name: 'Food', hint: 'Restaurants & cafes', icon: Utensils, iconBg: 'bg-orange-50 text-orange-700' },
  { id: 'ideas', name: 'Ideas', hint: 'Quick thoughts', icon: Lightbulb, iconBg: 'bg-yellow-50 text-amber-600' },
  { id: 'entertainment', name: 'Entertainment', hint: 'Movies & shows', icon: Film, iconBg: 'bg-rose-50 text-rose-600' },
  { id: 'important', name: 'Important Info', hint: 'Docs & numbers', icon: Info, iconBg: 'bg-sky-50 text-sky-700' },
  { id: 'personal', name: 'Personal', hint: 'Private notes', icon: Heart, iconBg: 'bg-pink-50 text-pink-600' },
  { id: 'fitness', name: 'Fitness', hint: 'Workouts & routines', icon: Dumbbell, iconBg: 'bg-emerald-50 text-emerald-700' },
  { id: 'diy', name: 'Home DIY', hint: 'Room & desk inspo', icon: Hammer, iconBg: 'bg-slate-100 text-slate-700' },
  { id: 'gifts', name: 'Gift Ideas', hint: 'For friends & family', icon: Gift, iconBg: 'bg-purple-50 text-purple-700' },
])

const displayInitial = computed(() => {
  const name = displayName.value.trim()
  return name ? name.charAt(0).toUpperCase() : '?'
})

const selectedCategoryIds = ref<string[]>(['shopping', 'places', 'learning', 'food'])
const customCategoryInput = ref('')

const selectedCategories = computed(() =>
  availableCategories.value.filter((c) => selectedCategoryIds.value.includes(c.id)),
)

const stepLabels = [
  { num: 1, label: 'Account' },
  { num: 2, label: 'Details' },
  { num: 3, label: 'Best Picks' },
  { num: 4, label: 'Storage & Plan' },
]

// Step 4: Storage, Vault PIN & Plan Setup
const localBrowserStorageConfirmed = ref(false)
const enableCloudSync = ref(false)
const enableVaultPin = ref(false)
const vaultPin = ref('')
const confirmVaultPin = ref('')
const selectedPlanId = ref<VaultPlanId>('free')
const isConnectingLocalFolder = ref(false)

watch(vaultPin, (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 4)
  if (digits !== val) vaultPin.value = digits
})

watch(confirmVaultPin, (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 4)
  if (digits !== val) confirmVaultPin.value = digits
})

const vaultPinError = computed(() => {
  if (!enableVaultPin.value) return null
  if (confirmVaultPin.value.length > 0 && confirmVaultPin.value !== vaultPin.value) {
    return 'PINs do not match.'
  }
  return null
})

const isVaultPinValid = computed(
  () => !enableVaultPin.value || (/^\d{4}$/.test(vaultPin.value) && vaultPin.value === confirmVaultPin.value),
)

const canPickLocalFolder = computed(() => isElectronApp.value || isBrowserFsSupported.value)
const isLocalStorageReady = computed(() =>
  canPickLocalFolder.value ? isLocalFolderConnected.value : localBrowserStorageConfirmed.value,
)

const planCards = [
  {
    id: 'free' as VaultPlanId,
    badge: 'Starter',
    icon: Zap,
    highlights: ['Local-First AI Engine', '250 MB Cloud Sync', 'Up to 2 devices'],
  },
  {
    id: 'plus' as VaultPlanId,
    badge: 'Popular',
    icon: Sparkles,
    highlights: ['Cloud Smart AI Boost', '5 GB Cloud Sync', 'Unlimited devices'],
  },
  {
    id: 'max' as VaultPlanId,
    badge: 'Power',
    icon: Crown,
    highlights: ['Cloud Smart AI + Vision', '20 GB Cloud Sync', '30-day version history'],
  },
]

async function handleConnectLocalDownloads() {
  stepError.value = null
  isConnectingLocalFolder.value = true
  try {
    await connectDefaultDownloads()
  } finally {
    isConnectingLocalFolder.value = false
  }
}

async function handlePickLocalFolder() {
  stepError.value = null
  isConnectingLocalFolder.value = true
  try {
    await pickFolderToOrganize()
  } finally {
    isConnectingLocalFolder.value = false
  }
}

function proceedToStorageStep() {
  stepError.value = null
  if (selectedCategoryIds.value.length === 0) {
    stepError.value = 'Pick at least 1 category for your starter dashboard.'
    return
  }
  currentStep.value = 4
}

watch(currentStep, async () => {
  stepError.value = null
  await nextTick()
  if (stepContainerRef.value) {
    animate(
      stepContainerRef.value,
      { opacity: [0, 1], y: [14, 0] },
      { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
    )
  }
})

function openLegal(mode: 'terms' | 'privacy') {
  legalModalMode.value = mode
  legalModalOpen.value = true
}

function submitAccountStep() {
  stepError.value = null
  const trimmed = email.value.trim()
  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    stepError.value = 'Please enter a valid email address.'
    return
  }

  if (!isPasswordValid.value) {
    stepError.value =
      'Password must be at least 8 characters and include uppercase, lowercase, and a special character.'
    return
  }
  if (password.value !== confirmPassword.value) {
    stepError.value = 'Passwords do not match.'
    return
  }

  if (!agreedToTerms.value) {
    stepError.value = 'Please agree to the Terms of Service and Privacy Policy to continue.'
    return
  }

  if (!displayName.value.trim()) {
    const prefix = trimmed.split('@')[0] || ''
    displayName.value = prefix.charAt(0).toUpperCase() + prefix.slice(1)
  }

  currentStep.value = 2
}

async function handleGoogleSignUpStart() {
  stepError.value = null
  isGoogleLoading.value = true
  try {
    const accessToken = await requestGoogleAccessToken()
    const result = await loginWithGoogleBackend({ accessToken })
    isGoogleLoading.value = false

    if (result.needsSignup) {
      email.value = result.googleProfile.email
      displayName.value = result.googleProfile.displayName
      return
    }

    // Returning user: already registered, open dashboard directly
    triggerVaultOpening(`Welcome back, ${result.user.displayName}`)
    router.push('/dashboard')
  } catch (err) {
    isGoogleLoading.value = false
    stepError.value =
      err instanceof Error ? err.message : 'Google sign-in failed. Please try again.'
  }
}

function disconnectGoogleSignup() {
  clearPendingGoogleSignup()
  email.value = ''
  displayName.value = ''
}

function submitDetailsStep() {
  stepError.value = null
  if (!displayName.value.trim()) {
    stepError.value = 'Please enter your name or nickname.'
    return
  }
  currentStep.value = 3
}

function toggleCategory(id: string) {
  if (selectedCategoryIds.value.includes(id)) {
    selectedCategoryIds.value = selectedCategoryIds.value.filter((c) => c !== id)
  } else {
    selectedCategoryIds.value = [...selectedCategoryIds.value, id]
  }
}

function addCustomCategory() {
  const name = customCategoryInput.value.trim()
  if (!name) return

  const existing = availableCategories.value.find(
    (c) => c.name.toLowerCase() === name.toLowerCase(),
  )
  if (existing) {
    if (!selectedCategoryIds.value.includes(existing.id)) {
      selectedCategoryIds.value.push(existing.id)
    }
    customCategoryInput.value = ''
    return
  }

  const newId = `custom-${Date.now()}`
  availableCategories.value.push({
    id: newId,
    name,
    hint: 'Custom category',
    icon: Plus,
    iconBg: 'bg-indigo-50 text-brand-indigo',
    custom: true,
  })
  selectedCategoryIds.value.push(newId)
  customCategoryInput.value = ''
}

async function finishOnboarding() {
  stepError.value = null
  if (selectedCategoryIds.value.length === 0) {
    stepError.value = 'Pick at least 1 category for your starter dashboard.'
    return
  }
  if (!isLocalStorageReady.value) {
    stepError.value = canPickLocalFolder.value
      ? 'Please connect your Local Files folder to continue — local-first storage is required.'
      : 'Please confirm on-device local storage to continue.'
    return
  }
  if (enableVaultPin.value && !isVaultPinValid.value) {
    stepError.value = 'Enter and confirm a matching 4-digit numeric Vault PIN, or turn Vault PIN off.'
    return
  }

  const deviceLabelMap: Record<typeof primaryDevice.value, string> = {
    android: 'Android',
    ios: 'iOS',
    web: 'Web / Desktop',
  }
  const cadenceLabelMap: Record<typeof resurfacingFrequency.value, string> = {
    daily: 'Daily',
    weekly: 'Weekly',
    biweekly: 'Monthly',
    off: 'Manual only',
  }

  const bestPicks = selectedCategories.value.map((c) => c.name)

  if (USE_BACKEND) {
    isRegistering.value = true
    try {
      if (isGoogleOnboarding.value) {
        await completeGoogleSignupWithBackend({
          displayName: displayName.value.trim(),
          password: password.value,
          primaryDevice: deviceLabelMap[primaryDevice.value],
          resurfacingFrequency: cadenceLabelMap[resurfacingFrequency.value],
          bestPicks,
        })
        isEmailVerified.value = true
      } else {
        const res = await registerWithBackend({
          displayName: displayName.value.trim(),
          email: email.value.trim(),
          password: password.value,
          primaryDevice: deviceLabelMap[primaryDevice.value],
          resurfacingFrequency: cadenceLabelMap[resurfacingFrequency.value],
          bestPicks,
        })
        isEmailVerified.value = !res.requiresVerification
        if (res.devVerificationCode) {
          console.info(
            `[WhatWasIT? Local Dev Verification Code for ${email.value.trim()}]: ${res.devVerificationCode}`,
          )
        }
      }
    } catch (err) {
      isRegistering.value = false
      stepError.value =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Cloud service is currently unavailable. Please try again later or continue as Guest.'
      return
    }
    isRegistering.value = false
  }

  // Apply user's Cloud Sync preference (optional), Vault PIN (optional), and chosen Plan
  isOfflineMode.value = !enableCloudSync.value
  if (isEmailVerified.value) {
    if (selectedPlanId.value !== 'free') {
      upgradePlan(selectedPlanId.value)
    }
    if (enableVaultPin.value && /^\d{4}$/.test(vaultPin.value)) {
      try {
        await saveVaultLockSetting(true, vaultPin.value)
      } catch {
        // User can also update PIN anytime in Settings
      }
    }
  }

  const profile = {
    email: email.value.trim(),
    displayName: displayName.value.trim(),
    primaryDevice: deviceLabelMap[primaryDevice.value],
    resurfacingFrequency: cadenceLabelMap[resurfacingFrequency.value],
    bestPicks,
    localFolder: localFolderLabel.value || 'Browser Local Vault',
    cloudSyncEnabled: enableCloudSync.value,
    vaultPinEnabled: enableVaultPin.value,
    planId: selectedPlanId.value,
    completedAt: new Date().toISOString(),
  }

  try {
    localStorage.setItem('whatwasit_onboarding_demo', JSON.stringify(profile))
  } catch {
    // Ignore storage errors
  }

  currentStep.value = 5
}

async function handleVerifyEmailCode() {
  verificationError.value = null
  const code = verificationCode.value.replace(/\D/g, '').slice(0, 6)
  if (code.length !== 6) {
    verificationError.value = 'Enter the 6-digit verification code sent to your email.'
    return
  }

  isVerifyingEmail.value = true
  try {
    await verifyEmailWithBackend(email.value.trim(), code)
    isEmailVerified.value = true
    resendInfo.value = null
    // Persist chosen plan & optional Vault PIN now that the account is verified & authenticated
    if (selectedPlanId.value !== 'free') {
      upgradePlan(selectedPlanId.value)
    }
    if (enableVaultPin.value && /^\d{4}$/.test(vaultPin.value)) {
      try {
        await saveVaultLockSetting(true, vaultPin.value)
      } catch {
        // Ignore non-fatal PIN error after verification
      }
    }
  } catch (err) {
    verificationError.value =
      err instanceof ApiError ? err.message : 'Invalid or expired verification code.'
  } finally {
    isVerifyingEmail.value = false
  }
}

async function handleResendVerificationCode() {
  verificationError.value = null
  resendInfo.value = null
  try {
    const res = await api.resendVerification(email.value.trim())
    resendInfo.value = res.message
    if (res.devVerificationCode) {
      console.info(
        `[WhatWasIT? Local Dev Verification Code for ${email.value.trim()}]: ${res.devVerificationCode}`,
      )
    }
  } catch (err) {
    verificationError.value =
      err instanceof ApiError ? err.message : 'Unable to resend verification code.'
  }
}

function enterDashboardWithVault() {
  if (USE_BACKEND && !isEmailVerified.value) {
    verificationError.value = 'Please verify your real email address first before opening your vault.'
    return
  }
  triggerVaultOpening(`Welcome, ${displayName.value.trim() || 'Explorer'}`)
  router.push('/dashboard')
}

function handleModalSignIn(account: string) {
  const label = account === 'Google Account' ? 'Welcome back' : `Welcome back, ${account.split('@')[0]}`
  triggerVaultOpening(label)
  router.push('/dashboard')
}
</script>

<template>
  <AuthPageSkeleton v-if="isPageSkeleton" variant="signup" />

  <div v-else ref="pageShellRef" class="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900">
    <!-- Ambient background glow -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed -top-32 right-0 -z-0 h-96 w-96 rounded-full bg-gradient-to-br from-brand-blue/14 via-brand-indigo/12 to-brand-purple/16 blur-3xl"
    />

    <!-- Balanced 3-Column Onboarding Header -->
    <header class="sticky top-0 z-30 border-b border-slate-200/75 bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70">
      <div class="mx-auto grid h-18 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6">
        <!-- Left: Back to Home -->
        <div class="flex items-center justify-start">
          <BaseButton variant="ghost" size="sm" @click="router.push('/')">
            <ArrowLeft class="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            <span class="hidden sm:inline">Back to Home</span>
          </BaseButton>
        </div>

        <!-- Center: Brand Logo -->
        <div class="flex items-center justify-center">
          <BrandLogo href="/" :show-tagline="false" />
        </div>

        <!-- Right: Sign In Prompt -->
        <div class="flex items-center justify-end gap-3">
          <span class="hidden text-xs font-medium text-slate-500 md:inline">
            Already have an account?
          </span>
          <BaseButton variant="secondary" size="sm" @click="isSignInOpen = true">
            <UserRound class="h-3.5 w-3.5 text-slate-400 transition-colors group-hover:text-brand-indigo" />
            <span>Sign In</span>
          </BaseButton>
        </div>
      </div>
    </header>

    <!-- Main Centered Onboarding Flow (Wider, borderless) -->
    <main class="relative z-10 mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div>
        <div class="py-2 sm:py-4">
          <!-- Stepper (Steps 1-4) -->
          <div v-if="currentStep < 5" class="mb-7 flex items-center gap-2 sm:gap-3">
            <template v-for="(step, idx) in stepLabels" :key="step.num">
              <div class="flex items-center gap-2">
                <span
                  class="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-all"
                  :class="
                    currentStep > step.num
                      ? 'bg-emerald-500 text-white'
                      : currentStep === step.num
                        ? 'bg-gradient-to-r from-brand-deep to-brand-purple text-white shadow-sm'
                        : 'border border-slate-200 bg-slate-50 text-slate-400'
                  "
                >
                  <Check v-if="currentStep > step.num" class="h-3.5 w-3.5" />
                  <span v-else>{{ step.num }}</span>
                </span>
                <span
                  class="text-xs font-semibold"
                  :class="currentStep >= step.num ? 'text-slate-900' : 'text-slate-400'"
                >
                  {{ step.label }}
                </span>
              </div>

              <span
                v-if="idx < stepLabels.length - 1"
                class="h-[2px] flex-1 rounded-full"
                :class="currentStep > step.num ? 'bg-brand-indigo/60' : 'bg-slate-200'"
              />
            </template>
          </div>

          <div ref="stepContainerRef">
            <!-- Inline Error Alert -->
            <div
              v-if="stepError"
              role="alert"
              class="mb-5 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-2.5 text-xs font-semibold text-rose-700"
            >
              {{ stepError }}
            </div>

            <!-- ==================== STEP 1: CREATE ACCOUNT ==================== -->
            <div v-if="currentStep === 1">
              <h1 class="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                {{ isGoogleOnboarding ? 'Complete your Google sign up' : 'Create your account' }}
              </h1>
              <p class="mt-1 text-sm text-slate-500">
                {{
                  isGoogleOnboarding
                    ? 'Your Google email is verified and auto-filled. Set a vault password below to finish setting up your account.'
                    : 'Sign up to continue to your WhatWasIT? vault.'
                }}
              </p>

              <!-- First-Time Google Verified Banner -->
              <div
                v-if="isGoogleOnboarding && pendingGoogleSignup"
                class="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3.5"
              >
                <div class="flex items-center gap-3">
                  <img
                    v-if="pendingGoogleSignup.avatar"
                    :src="pendingGoogleSignup.avatar"
                    :alt="pendingGoogleSignup.displayName"
                    class="h-10 w-10 rounded-full object-cover ring-2 ring-white"
                  />
                  <div
                    v-else
                    class="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white"
                  >
                    {{ pendingGoogleSignup.displayName.charAt(0).toUpperCase() }}
                  </div>
                  <div>
                    <div class="flex items-center gap-1.5">
                      <p class="text-sm font-bold text-slate-900">
                        {{ pendingGoogleSignup.displayName }}
                      </p>
                      <span
                        class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                      >
                        <Check class="h-3 w-3" />
                        Verified by Google
                      </span>
                    </div>
                    <p class="text-xs font-medium text-slate-600">{{ pendingGoogleSignup.email }}</p>
                  </div>
                </div>

                <button
                  type="button"
                  class="cursor-pointer text-xs font-semibold text-slate-500 transition-colors hover:text-slate-900"
                  @click="disconnectGoogleSignup"
                >
                  Use another email
                </button>
              </div>

              <!-- Quick Google Sign-Up Option (when not yet connected) -->
              <div v-else-if="USE_BACKEND" class="mt-6">
                <BaseButton
                  variant="secondary"
                  size="lg"
                  full-width
                  :loading="isGoogleLoading"
                  @click="handleGoogleSignUpStart"
                >
                  <svg class="h-4.5 w-4.5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.09A12 12 0 0 0 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.39 14.32a7.2 7.2 0 0 1 0-4.64V6.59H1.4a12 12 0 0 0 0 10.82l3.99-3.09Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.59l3.99 3.09A7.16 7.16 0 0 1 12 4.75Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </BaseButton>

                <div class="mt-5 flex items-center gap-3">
                  <span class="h-px flex-1 bg-slate-200/80" />
                  <span class="text-[11px] font-semibold text-slate-400">or sign up with email</span>
                  <span class="h-px flex-1 bg-slate-200/80" />
                </div>
              </div>

              <form class="mt-6 space-y-6" novalidate @submit.prevent="submitAccountStep">
                <BaseInput
                  id="signup-email"
                  v-model="email"
                  label="Email Address"
                  type="email"
                  autocomplete="email"
                  :icon="Mail"
                  :disabled="isGoogleOnboarding"
                  required
                />

                <div>
                  <BaseInput
                    id="signup-password"
                    v-model="password"
                    :label="isGoogleOnboarding ? 'Create Account Password' : 'Password'"
                    type="password"
                    autocomplete="new-password"
                    :icon="KeyRound"
                    required
                  />

                  <!-- Live Password Strength & Requirement Checks -->
                  <div class="mt-3 space-y-2.5">
                    <div class="flex items-center gap-2">
                      <div class="grid flex-1 grid-cols-4 gap-1.5">
                        <span
                          v-for="seg in 4"
                          :key="seg"
                          class="h-1 rounded-full transition-colors duration-300"
                          :class="
                            seg <= passedCheckCount ? passwordStrength.barClass : 'bg-slate-200'
                          "
                        />
                      </div>
                      <span
                        v-if="passwordStrength.label"
                        class="text-[11px] font-bold"
                        :class="passwordStrength.textClass"
                      >
                        {{ passwordStrength.label }}
                      </span>
                    </div>

                    <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <div
                        v-for="rule in passwordChecks"
                        :key="rule.id"
                        class="flex items-center gap-1.5 text-xs transition-colors"
                        :class="rule.passed ? 'font-semibold text-emerald-600' : 'text-slate-400'"
                      >
                        <span
                          class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-colors"
                          :class="
                            rule.passed
                              ? 'bg-emerald-500 text-white'
                              : 'border border-slate-300 bg-transparent'
                          "
                        >
                          <Check v-if="rule.passed" class="h-2.5 w-2.5" />
                        </span>
                        <span>{{ rule.label }}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <BaseInput
                    id="signup-confirm"
                    v-model="confirmPassword"
                    label="Confirm Password"
                    type="password"
                    autocomplete="new-password"
                    :icon="KeyRound"
                    :error="confirmPasswordError"
                    required
                  />
                  <p
                    v-if="passwordsMatch"
                    class="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600"
                  >
                    <Check class="h-3.5 w-3.5" />
                    <span>Passwords match</span>
                  </p>
                </div>

                <!-- Terms & Privacy Agreement -->
                <div class="pt-1">
                  <label class="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-600 select-none">
                    <input
                      v-model="agreedToTerms"
                      type="checkbox"
                      class="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand-indigo accent-brand-indigo"
                    />
                    <span>
                      I agree to the
                      <button
                        type="button"
                        class="cursor-pointer font-bold text-brand-deep underline decoration-brand-indigo/40 underline-offset-2 hover:text-brand-purple"
                        @click="openLegal('terms')"
                      >
                        Terms of Service
                      </button>
                      and
                      <button
                        type="button"
                        class="cursor-pointer font-bold text-brand-deep underline decoration-brand-indigo/40 underline-offset-2 hover:text-brand-purple"
                        @click="openLegal('privacy')"
                      >
                        Privacy Policy
                      </button>
                      — my memories stay private and offline-first.
                    </span>
                  </label>
                </div>

                <BaseButton type="submit" variant="primary" size="lg" full-width sheen>
                  <span class="relative">Continue</span>
                  <ArrowRight class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </BaseButton>
              </form>
            </div>

            <!-- ==================== STEP 2: SIMPLE DETAILS ==================== -->
            <div v-else-if="currentStep === 2">
              <div class="flex items-center gap-4">
                <div
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-deep via-brand-blue to-brand-purple font-display text-lg font-extrabold text-white shadow-[0_8px_20px_-6px_rgba(79,70,229,0.5)]"
                >
                  {{ displayInitial }}
                </div>
                <div>
                  <h1 class="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                    {{ displayName.trim() ? `Hi, ${displayName.trim()}!` : 'Quick setup details' }}
                  </h1>
                  <p class="mt-0.5 text-sm text-slate-500">
                    Tailor how WhatWasIT? captures and resurfaces your memories.
                  </p>
                </div>
              </div>

              <form class="mt-8 space-y-8" @submit.prevent="submitDetailsStep">
                <BaseInput
                  id="display-name"
                  v-model="displayName"
                  label="Display Name"
                  type="text"
                  :icon="UserRound"
                  required
                />

                <!-- Primary Capture Device -->
                <div>
                  <span class="block text-xs font-bold tracking-wide text-slate-500 uppercase">
                    Primary Capture Device
                  </span>
                  <div class="mt-3 grid gap-3 sm:grid-cols-3">
                    <button
                      v-for="device in [
                        {
                          id: 'android',
                          label: 'Android',
                          hint: 'Share menu + opt-in screenshot capture',
                          icon: Smartphone,
                        },
                        {
                          id: 'ios',
                          label: 'iOS',
                          hint: 'Share Sheet + authorized Photos import',
                          icon: Smartphone,
                        },
                        {
                          id: 'web',
                          label: 'Web / PC',
                          hint: 'Paste, links & drag-and-drop',
                          icon: Laptop,
                        },
                      ] as const"
                      :key="device.id"
                      type="button"
                      class="group relative flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200"
                      :class="
                        primaryDevice === device.id
                          ? 'border-brand-indigo bg-white shadow-[0_12px_28px_-14px_rgba(79,70,229,0.38)] ring-2 ring-brand-indigo/15'
                          : 'border-slate-200/90 bg-white/70 hover:border-slate-300 hover:bg-white'
                      "
                      @click="primaryDevice = device.id"
                    >
                      <div class="flex w-full items-center justify-between">
                        <span
                          class="flex h-9 w-9 items-center justify-center rounded-xl transition-colors"
                          :class="
                            primaryDevice === device.id
                              ? 'bg-gradient-to-br from-brand-deep to-brand-purple text-white'
                              : 'bg-slate-100 text-slate-500 group-hover:text-slate-800'
                          "
                        >
                          <component :is="device.icon" class="h-4.5 w-4.5" />
                        </span>
                        <span
                          v-if="primaryDevice === device.id"
                          class="flex h-5 w-5 items-center justify-center rounded-full bg-brand-indigo text-white"
                        >
                          <Check class="h-3 w-3" />
                        </span>
                      </div>

                      <p class="mt-3 text-sm font-bold text-slate-900">{{ device.label }}</p>
                      <p class="mt-0.5 text-[11px] leading-snug text-slate-500">
                        {{ device.hint }}
                      </p>
                    </button>
                  </div>
                </div>

                <!-- Resurfacing Frequency -->
                <div>
                  <span class="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
                    <BellRing class="h-3.5 w-3.5 text-brand-indigo" />
                    Memory Resurfacing Reminders
                  </span>
                  <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <button
                      v-for="freq in [
                        { id: 'daily', label: 'Daily', sub: 'Quick nudge' },
                        { id: 'weekly', label: 'Weekly', sub: 'Recommended' },
                        { id: 'biweekly', label: 'Biweekly', sub: 'Light pace' },
                        { id: 'off', label: 'Off', sub: 'Manual only' },
                      ] as const"
                      :key="freq.id"
                      type="button"
                      class="flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition-all duration-200"
                      :class="
                        resurfacingFrequency === freq.id
                          ? 'border-brand-indigo bg-white shadow-[0_10px_24px_-14px_rgba(79,70,229,0.35)] ring-2 ring-brand-indigo/15'
                          : 'border-slate-200/90 bg-white/70 hover:border-slate-300 hover:bg-white'
                      "
                      @click="resurfacingFrequency = freq.id"
                    >
                      <div class="flex w-full items-center justify-between">
                        <span class="text-sm font-bold text-slate-900">{{ freq.label }}</span>
                        <span
                          v-if="resurfacingFrequency === freq.id"
                          class="h-2 w-2 rounded-full bg-brand-indigo"
                        />
                      </div>
                      <span class="mt-0.5 text-[11px] font-medium text-slate-500">
                        {{ freq.sub }}
                      </span>
                    </button>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-3 pt-2">
                  <BaseButton variant="secondary" size="md" @click="currentStep = 1">
                    <ArrowLeft class="h-4 w-4" />
                    <span>Back</span>
                  </BaseButton>

                  <BaseButton type="submit" variant="primary" size="md" sheen>
                    <span class="relative">Pick Categories</span>
                    <ArrowRight class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </BaseButton>
                </div>
              </form>
            </div>

            <!-- ==================== STEP 3: BEST PICKS CATEGORIES ==================== -->
            <div v-else-if="currentStep === 3">
              <div class="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 class="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                    Choose your Best Picks
                  </h1>
                  <p class="mt-1 text-sm text-slate-500">
                    Tap categories to personalize your starter dashboard — expand anytime.
                  </p>
                </div>

                <span
                  class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-brand-deep ring-1 ring-indigo-200/70"
                >
                  <span class="h-2 w-2 rounded-full bg-brand-indigo" />
                  {{ selectedCategoryIds.length }} selected
                </span>
              </div>

              <!-- Live Selected Chips Tray -->
              <div
                v-if="selectedCategories.length > 0"
                class="mt-5 flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-4"
              >
                <span class="text-[11px] font-bold tracking-wide text-slate-400 uppercase">
                  Picked:
                </span>
                <button
                  v-for="cat in selectedCategories"
                  :key="`tray-${cat.id}`"
                  type="button"
                  class="group inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-indigo-200/90 bg-white px-3 py-1 text-xs font-semibold text-brand-deep shadow-2xs transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  @click="toggleCategory(cat.id)"
                >
                  <span>{{ cat.name }}</span>
                  <X class="h-3 w-3 text-slate-400 group-hover:text-rose-600" />
                </button>
              </div>

              <!-- Vibrant Selectable Category Grid -->
              <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <button
                  v-for="cat in availableCategories"
                  :key="cat.id"
                  type="button"
                  class="group relative flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5"
                  :class="
                    selectedCategoryIds.includes(cat.id)
                      ? 'border-brand-indigo bg-white shadow-[0_14px_30px_-16px_rgba(79,70,229,0.42)] ring-2 ring-brand-indigo/15'
                      : 'border-slate-200/90 bg-white/75 hover:border-slate-300 hover:bg-white hover:shadow-xs'
                  "
                  @click="toggleCategory(cat.id)"
                >
                  <div class="flex w-full items-center justify-between">
                    <span
                      class="flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105"
                      :class="
                        selectedCategoryIds.includes(cat.id)
                          ? 'bg-gradient-to-br from-brand-deep to-brand-purple text-white shadow-xs'
                          : cat.iconBg
                      "
                    >
                      <component :is="cat.icon" class="h-4.5 w-4.5" />
                    </span>

                    <span
                      class="flex h-5 w-5 items-center justify-center rounded-full transition-all"
                      :class="
                        selectedCategoryIds.includes(cat.id)
                          ? 'scale-100 bg-brand-indigo text-white'
                          : 'scale-90 border border-slate-300 bg-transparent text-transparent'
                      "
                    >
                      <Check class="h-3 w-3" />
                    </span>
                  </div>

                  <p class="mt-3 text-sm font-bold text-slate-900">{{ cat.name }}</p>
                  <p class="mt-0.5 text-[11px] text-slate-500">{{ cat.hint }}</p>
                </button>
              </div>

              <!-- Inline Expandable Custom Category Adder using BaseInput -->
              <div class="mt-6 flex items-end gap-3">
                <BaseInput
                  id="custom-category"
                  v-model="customCategoryInput"
                  label="Add custom category (e.g. Recipes, Music)"
                  :icon="Plus"
                  @enter.prevent="addCustomCategory"
                />
                <BaseButton variant="secondary" size="md" class="shrink-0" @click="addCustomCategory">
                  Add
                </BaseButton>
              </div>

              <div class="mt-8 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-5">
                <BaseButton variant="secondary" size="md" @click="currentStep = 2">
                  <ArrowLeft class="h-4 w-4" />
                  <span>Back</span>
                </BaseButton>

                <BaseButton variant="primary" size="md" sheen @click="proceedToStorageStep">
                  <span class="relative">Storage &amp; Plan</span>
                  <ArrowRight class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </BaseButton>
              </div>
            </div>

            <!-- ==================== STEP 4: STORAGE, CLOUD SYNC & PLAN ==================== -->
            <div v-else-if="currentStep === 4" class="space-y-6">
              <div>
                <h1 class="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                  Connect storage &amp; pick a plan
                </h1>
                <p class="mt-1 text-sm text-slate-500">
                  Link your local files first so your Vault works offline right away. Cloud sync is optional.
                </p>
              </div>

              <!-- 1. Connect Local Files (REQUIRED) -->
              <section
                class="rounded-2xl border p-5 transition-all"
                :class="
                  isLocalStorageReady
                    ? 'border-emerald-300/90 bg-emerald-50/45 shadow-2xs'
                    : 'border-indigo-200/90 bg-white shadow-[0_12px_30px_-18px_rgba(79,70,229,0.28)]'
                "
              >
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div class="flex items-start gap-3">
                    <span
                      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                      :class="
                        isLocalStorageReady
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gradient-to-br from-brand-deep to-brand-purple text-white'
                      "
                    >
                      <FolderCheck v-if="isLocalStorageReady" class="h-5 w-5" />
                      <FolderSync v-else class="h-5 w-5" />
                    </span>
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <h2 class="text-sm font-extrabold text-slate-950">Connect Local Files</h2>
                        <span
                          class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                          :class="
                            isLocalStorageReady
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          "
                        >
                          {{ isLocalStorageReady ? 'Connected' : 'Required' }}
                        </span>
                      </div>
                      <p class="mt-0.5 text-xs text-slate-500">
                        Organize downloads &amp; keep your Vault accessible offline on this device.
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Connected Folder Pill -->
                <div
                  v-if="isLocalFolderConnected && localFolderLabel"
                  class="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs"
                >
                  <div class="flex min-w-0 items-center gap-2">
                    <HardDrive class="h-4 w-4 shrink-0 text-emerald-600" />
                    <span class="truncate font-bold text-slate-800">{{ localFolderLabel }}</span>
                  </div>
                  <button
                    type="button"
                    class="cursor-pointer text-[11px] font-bold text-brand-indigo hover:text-brand-deep"
                    @click="handlePickLocalFolder"
                  >
                    Change folder
                  </button>
                </div>

                <!-- Folder Picker Actions (Electron / Chromium) -->
                <div v-else-if="canPickLocalFolder" class="mt-4 flex flex-wrap items-center gap-2.5">
                  <BaseButton
                    v-if="isElectronApp"
                    variant="primary"
                    size="sm"
                    :loading="isConnectingLocalFolder"
                    @click="handleConnectLocalDownloads"
                  >
                    <FolderSync class="h-3.5 w-3.5" />
                    <span>Connect Downloads Folder</span>
                  </BaseButton>
                  <BaseButton
                    :variant="isElectronApp ? 'secondary' : 'primary'"
                    size="sm"
                    :loading="isConnectingLocalFolder"
                    @click="handlePickLocalFolder"
                  >
                    <FolderSync class="h-3.5 w-3.5" />
                    <span>{{ isElectronApp ? 'Choose Another Folder' : 'Connect Local Folder' }}</span>
                  </BaseButton>
                </div>

                <!-- Browser Fallback (Safari / Firefox / Mobile) -->
                <label
                  v-else
                  class="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                >
                  <input
                    v-model="localBrowserStorageConfirmed"
                    type="checkbox"
                    class="h-4 w-4 rounded border-slate-300 text-brand-indigo accent-brand-indigo"
                  />
                  <span>Use on-device browser local storage (offline-first)</span>
                </label>

                <p
                  v-if="organizerError"
                  class="mt-2.5 text-xs font-semibold text-amber-700"
                >
                  {{ organizerError }}
                </p>
              </section>

              <!-- 2. Cloud Sync Toggle (OPTIONAL) -->
              <section
                class="flex items-center justify-between gap-4 rounded-2xl border p-5 transition-all"
                :class="
                  enableCloudSync
                    ? 'border-indigo-200 bg-indigo-50/40'
                    : 'border-slate-200/90 bg-white/80'
                "
              >
                <div class="flex items-start gap-3">
                  <span
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors"
                    :class="
                      enableCloudSync
                        ? 'bg-brand-indigo text-white'
                        : 'bg-slate-100 text-slate-500'
                    "
                  >
                    <Cloud v-if="enableCloudSync" class="h-5 w-5" />
                    <WifiOff v-else class="h-5 w-5" />
                  </span>
                  <div>
                    <div class="flex items-center gap-2">
                      <h2 class="text-sm font-extrabold text-slate-950">Cloud Sync</h2>
                      <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Optional
                      </span>
                    </div>
                    <p class="mt-0.5 text-xs text-slate-500">
                      {{
                        enableCloudSync
                          ? 'Sync your memories across devices when online.'
                          : 'Stay 100% local on this device — you can turn Cloud Sync on anytime.'
                      }}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  :aria-checked="enableCloudSync"
                  aria-label="Toggle Cloud Sync"
                  class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200"
                  :class="enableCloudSync ? 'bg-brand-indigo' : 'bg-slate-300'"
                  @click="enableCloudSync = !enableCloudSync"
                >
                  <span
                    class="inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-200"
                    :class="enableCloudSync ? 'translate-x-5.5' : 'translate-x-1'"
                  />
                </button>
              </section>

              <!-- 3. Vault MPIN Lock (OPTIONAL) -->
              <section
                class="rounded-2xl border p-5 transition-all"
                :class="
                  enableVaultPin
                    ? 'border-indigo-200 bg-indigo-50/40'
                    : 'border-slate-200/90 bg-white/80'
                "
              >
                <div class="flex items-center justify-between gap-4">
                  <div class="flex items-start gap-3">
                    <span
                      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors"
                      :class="
                        enableVaultPin
                          ? 'bg-brand-indigo text-white'
                          : 'bg-slate-100 text-slate-500'
                      "
                    >
                      <ShieldCheck v-if="enableVaultPin" class="h-5 w-5" />
                      <Lock v-else class="h-5 w-5" />
                    </span>
                    <div>
                      <div class="flex items-center gap-2">
                        <h2 class="text-sm font-extrabold text-slate-950">Vault MPIN Lock</h2>
                        <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Optional
                        </span>
                      </div>
                      <p class="mt-0.5 text-xs text-slate-500">
                        {{
                          enableVaultPin
                            ? 'Require a 4-digit numeric PIN whenever you open your Vault.'
                            : 'Skip for instant access, or enable a 4-digit PIN for extra privacy.'
                        }}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    :aria-checked="enableVaultPin"
                    aria-label="Toggle Vault MPIN Lock"
                    class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200"
                    :class="enableVaultPin ? 'bg-brand-indigo' : 'bg-slate-300'"
                    @click="enableVaultPin = !enableVaultPin"
                  >
                    <span
                      class="inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-200"
                      :class="enableVaultPin ? 'translate-x-5.5' : 'translate-x-1'"
                    />
                  </button>
                </div>

                <div v-if="enableVaultPin" class="mt-4 grid gap-4 border-t border-indigo-200/60 pt-4 sm:grid-cols-2">
                  <BaseInput
                    id="onboarding-vault-pin"
                    v-model="vaultPin"
                    label="4-Digit Vault PIN"
                    type="password"
                    inputmode="numeric"
                    :maxlength="4"
                    :icon="KeyRound"
                    required
                  />
                  <div>
                    <BaseInput
                      id="onboarding-confirm-pin"
                      v-model="confirmVaultPin"
                      label="Confirm 4-Digit PIN"
                      type="password"
                      inputmode="numeric"
                      :maxlength="4"
                      :icon="KeyRound"
                      :error="vaultPinError"
                      required
                    />
                    <p
                      v-if="/^\d{4}$/.test(vaultPin) && vaultPin === confirmVaultPin"
                      class="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600"
                    >
                      <Check class="h-3 w-3" />
                      <span>4-digit PIN ready</span>
                    </p>
                  </div>
                </div>
              </section>

              <!-- 4. Plan Option (Free / Plus / Max) -->
              <section>
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    Choose Your Plan
                  </span>
                  <span class="text-[11px] font-medium text-slate-400">Change anytime in Settings</span>
                </div>

                <div class="mt-3 grid gap-3 sm:grid-cols-3">
                  <button
                    v-for="card in planCards"
                    :key="card.id"
                    type="button"
                    class="group relative flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5"
                    :class="
                      selectedPlanId === card.id
                        ? 'border-brand-indigo bg-white shadow-[0_14px_30px_-16px_rgba(79,70,229,0.42)] ring-2 ring-brand-indigo/15'
                        : 'border-slate-200/90 bg-white/75 hover:border-slate-300 hover:bg-white'
                    "
                    @click="selectedPlanId = card.id"
                  >
                    <div class="flex w-full items-center justify-between gap-2">
                      <span
                        class="flex h-8 w-8 items-center justify-center rounded-xl"
                        :class="
                          selectedPlanId === card.id
                            ? 'bg-gradient-to-br from-brand-deep to-brand-purple text-white'
                            : 'bg-slate-100 text-slate-600'
                        "
                      >
                        <component :is="card.icon" class="h-4 w-4" />
                      </span>
                      <span
                        class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        :class="
                          card.id === 'plus'
                            ? 'bg-indigo-100 text-brand-deep'
                            : 'bg-slate-100 text-slate-500'
                        "
                      >
                        {{ card.badge }}
                      </span>
                    </div>

                    <p class="mt-3 text-sm font-extrabold text-slate-950">
                      {{ VAULT_PLANS[card.id].name }}
                    </p>
                    <p class="mt-0.5 text-lg font-extrabold text-slate-900">
                      {{ VAULT_PLANS[card.id].monthlyPrice }}
                      <span class="text-[11px] font-medium text-slate-400">/mo</span>
                    </p>

                    <ul class="mt-3 space-y-1 text-[11px] text-slate-600">
                      <li
                        v-for="feat in card.highlights"
                        :key="feat"
                        class="flex items-center gap-1.5"
                      >
                        <Check class="h-3 w-3 shrink-0 text-emerald-500" />
                        <span>{{ feat }}</span>
                      </li>
                    </ul>
                  </button>
                </div>
              </section>

              <div class="flex items-center justify-between gap-3 border-t border-slate-200/70 pt-5">
                <BaseButton variant="secondary" size="md" @click="currentStep = 3">
                  <ArrowLeft class="h-4 w-4" />
                  <span>Back</span>
                </BaseButton>

                <BaseButton
                  variant="primary"
                  size="md"
                  sheen
                  :loading="isRegistering"
                  @click="finishOnboarding"
                >
                  <span class="relative">{{ isRegistering ? 'Creating Vault...' : 'Finish Setup' }}</span>
                  <ArrowRight
                    v-if="!isRegistering"
                    class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  />
                </BaseButton>
              </div>
            </div>

            <!-- ==================== STEP 5: EMAIL AUTHORIZATION & COMPLETE ==================== -->
            <div v-else class="py-4 text-center">
              <!-- Email Verification Gate (required before accessing dashboard) -->
              <template v-if="!isEmailVerified">
                <div
                  class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-brand-indigo ring-1 ring-indigo-200/80"
                >
                  <Mail class="h-7 w-7" />
                </div>

                <h1 class="font-display mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                  Authorize your email
                </h1>
                <p class="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                  Only verified accounts can access the Memory Vault. Enter the 6-digit verification
                  code for <strong class="text-slate-800">{{ email }}</strong>.
                </p>

                <div
                  v-if="verificationError"
                  role="alert"
                  class="mx-auto mt-4 max-w-md rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
                >
                  {{ verificationError }}
                </div>
                <div
                  v-if="resendInfo"
                  class="mx-auto mt-4 max-w-md rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700"
                >
                  {{ resendInfo }}
                </div>

                <form
                  class="mx-auto mt-6 max-w-sm space-y-5 text-left"
                  @submit.prevent="handleVerifyEmailCode"
                >
                  <BaseInput
                    id="signup-verify-code"
                    v-model="verificationCode"
                    label="6-Digit Verification Code"
                    type="text"
                    inputmode="numeric"
                    :icon="KeyRound"
                    required
                  />

                  <BaseButton
                    type="submit"
                    variant="primary"
                    size="lg"
                    full-width
                    sheen
                    :loading="isVerifyingEmail"
                  >
                    <span class="relative">
                      {{ isVerifyingEmail ? 'Authorizing...' : 'Verify & Unlock Vault' }}
                    </span>
                    <ArrowRight v-if="!isVerifyingEmail" class="relative h-4 w-4" />
                  </BaseButton>
                </form>

                <div class="mt-4 flex items-center justify-center gap-4 text-xs">
                  <button
                    type="button"
                    class="cursor-pointer font-semibold text-brand-deep hover:text-brand-purple"
                    @click="handleResendVerificationCode"
                  >
                    Resend code
                  </button>
                  <span class="text-slate-300">·</span>
                  <button
                    type="button"
                    class="cursor-pointer font-semibold text-slate-500 hover:text-slate-800"
                    @click="currentStep = 1"
                  >
                    Change email
                  </button>
                </div>
              </template>

              <!-- Verified & Ready -->
              <template v-else>
                <div
                  class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80"
                >
                  <CheckCircle2 class="h-7 w-7" />
                </div>

                <h1 class="font-display mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
                  You're all set, <span class="brand-gradient-text">{{ displayName }}</span>!
                </h1>
                <p class="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
                  Your email is verified and your Memory Vault is unlocked and ready.
                </p>

              <div class="mt-6 rounded-2xl border border-slate-200/85 bg-slate-50/75 p-5 text-left">
                <div class="grid grid-cols-2 gap-2.5 text-xs text-slate-500 sm:grid-cols-5">
                  <div>
                    <span class="block text-[10px] font-bold uppercase text-slate-400">Device</span>
                    <strong class="text-slate-800 uppercase">{{ primaryDevice }}</strong>
                  </div>
                  <div>
                    <span class="block text-[10px] font-bold uppercase text-slate-400">Local Files</span>
                    <strong class="block truncate text-emerald-700">{{ localFolderLabel || 'Local Storage' }}</strong>
                  </div>
                  <div>
                    <span class="block text-[10px] font-bold uppercase text-slate-400">Cloud Sync</span>
                    <strong class="text-slate-800">{{ enableCloudSync ? 'Enabled' : 'Local Only' }}</strong>
                  </div>
                  <div>
                    <span class="block text-[10px] font-bold uppercase text-slate-400">Vault PIN</span>
                    <strong class="text-slate-800">{{ enableVaultPin ? '4-Digit PIN' : 'Off' }}</strong>
                  </div>
                  <div>
                    <span class="block text-[10px] font-bold uppercase text-slate-400">Plan</span>
                    <strong class="text-brand-deep">{{ VAULT_PLANS[selectedPlanId].name }}</strong>
                  </div>
                </div>

                <p class="mt-4 text-xs font-bold tracking-wide text-slate-400 uppercase">
                  Your Dashboard Best Picks
                </p>
                <div class="mt-2.5 flex flex-wrap gap-2">
                  <span
                    v-for="cat in selectedCategories"
                    :key="cat.id"
                    class="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white px-3 py-1 text-xs font-semibold text-brand-deep shadow-2xs"
                  >
                    <component :is="cat.icon" class="h-3.5 w-3.5 text-brand-indigo" />
                    {{ cat.name }}
                  </span>
                </div>
              </div>

              <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
                <BaseButton variant="secondary" size="md" @click="currentStep = 3">
                  Edit Best Picks
                </BaseButton>
                <BaseButton variant="primary" size="md" sheen @click="enterDashboardWithVault">
                  <span class="relative">Open My Dashboard</span>
                  <ArrowRight class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </BaseButton>
              </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Modals -->
    <SignInModal
      :open="isSignInOpen"
      @close="isSignInOpen = false"
      @signed-in="handleModalSignIn"
      @switch-to-signup="isSignInOpen = false"
    />
    <LegalModal
      :open="legalModalOpen"
      :mode="legalModalMode"
      @close="legalModalOpen = false"
    />
  </div>
</template>
