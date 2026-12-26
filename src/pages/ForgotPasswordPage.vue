<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { RecoveryStep } from '@/@types/landing'
import { useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  KeyRound,
  Mail,
  RotateCcw,
  ShieldCheck,
  UserRound,
} from 'lucide-vue-next'
import BrandLogo from '@/components/navbar/BrandLogo.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import SignInModal from '@/components/auth/SignInModal.vue'
import AuthPageSkeleton from '@/components/ui/AuthPageSkeleton.vue'
import { useVaultStore } from '@/composables/useVaultStore'
import { api, ApiError, USE_BACKEND } from '@/services/api'

const props = withDefaults(
  defineProps<{
    ready?: boolean
  }>(),
  {
    ready: true,
  },
)

const router = useRouter()
const { triggerVaultOpening } = useVaultStore()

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
  if (props.ready) finishPageSkeleton()
})

onBeforeUnmount(() => {
  if (skeletonTimer) clearTimeout(skeletonTimer)
})

const currentStep = ref<RecoveryStep>(1)
const stepContainerRef = ref<HTMLElement | null>(null)
const isSignInOpen = ref(false)
const isSubmitting = ref(false)
const stepError = ref<string | null>(null)

// Step 1: Email
const email = ref('')

// Step 2: 6-digit OTP code
const otpDigits = ref<string[]>(['', '', '', '', '', ''])
const otpRefs = ref<Array<HTMLInputElement | null>>([])
const resendCooldown = ref(0)
let cooldownTimer: ReturnType<typeof setInterval> | null = null

// Step 3: New Password
const newPassword = ref('')
const confirmPassword = ref('')

const passwordChecks = computed(() => [
  { id: 'length', label: 'At least 8 characters', passed: newPassword.value.length >= 8 },
  { id: 'upper', label: '1 uppercase letter (A-Z)', passed: /[A-Z]/.test(newPassword.value) },
  { id: 'lower', label: '1 lowercase letter (a-z)', passed: /[a-z]/.test(newPassword.value) },
  { id: 'special', label: '1 special character (!@#$...)', passed: /[^A-Za-z0-9]/.test(newPassword.value) },
])

const passedCheckCount = computed(
  () => passwordChecks.value.filter((c) => c.passed).length,
)

const isPasswordValid = computed(() => passedCheckCount.value === passwordChecks.value.length)

const passwordStrength = computed(() => {
  if (!newPassword.value) return { label: '', barClass: 'bg-slate-200', textClass: 'text-slate-400' }
  if (passedCheckCount.value <= 1) return { label: 'Weak', barClass: 'bg-rose-500', textClass: 'text-rose-600' }
  if (passedCheckCount.value === 2) return { label: 'Fair', barClass: 'bg-amber-500', textClass: 'text-amber-600' }
  if (passedCheckCount.value === 3) return { label: 'Good', barClass: 'bg-blue-500', textClass: 'text-brand-blue' }
  return { label: 'Strong', barClass: 'bg-emerald-500', textClass: 'text-emerald-600' }
})

const confirmPasswordError = computed(() =>
  confirmPassword.value.length > 0 && confirmPassword.value !== newPassword.value
    ? 'Passwords do not match.'
    : null,
)

const passwordsMatch = computed(
  () => confirmPassword.value.length > 0 && confirmPassword.value === newPassword.value,
)

const stepLabels = [
  { num: 1, label: 'Email' },
  { num: 2, label: 'Verify Code' },
  { num: 3, label: 'New Password' },
]

watch(currentStep, async () => {
  stepError.value = null
  await nextTick()
  if (stepContainerRef.value) {
    animate(
      stepContainerRef.value,
      { opacity: [0, 1], y: [14, 0] },
      { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
    )
  }
  if (currentStep.value === 2) {
    otpRefs.value[0]?.focus()
  }
})

function startResendCooldown() {
  if (cooldownTimer) clearInterval(cooldownTimer)
  resendCooldown.value = 30
  cooldownTimer = setInterval(() => {
    if (resendCooldown.value <= 1) {
      resendCooldown.value = 0
      if (cooldownTimer) clearInterval(cooldownTimer)
      cooldownTimer = null
    } else {
      resendCooldown.value -= 1
    }
  }, 1000)
}

async function submitEmailStep() {
  stepError.value = null
  const trimmed = email.value.trim()
  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    stepError.value = 'Please enter a valid email address.'
    return
  }

  isSubmitting.value = true
  try {
    if (USE_BACKEND) {
      const res = await api.forgotPassword(trimmed)
      if (res.devOtp) {
        console.info(`[WhatWasIT? Local Dev OTP for ${trimmed}]: ${res.devOtp}`)
      }
    } else {
      await new Promise((r) => setTimeout(r, 600))
    }
    isSubmitting.value = false
    otpDigits.value = ['', '', '', '', '', '']
    startResendCooldown()
    currentStep.value = 2
  } catch (err) {
    isSubmitting.value = false
    stepError.value =
      err instanceof ApiError ? err.message : 'Could not send recovery code. Please try again.'
  }
}

function handleOtpInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '')
  if (!digits) {
    otpDigits.value[index] = ''
    return
  }

  // Handle pasting multiple digits
  if (digits.length > 1) {
    for (let i = 0; i < digits.length && index + i < 6; i++) {
      otpDigits.value[index + i] = digits[i] ?? ''
    }
    const nextIdx = Math.min(index + digits.length, 5)
    otpRefs.value[nextIdx]?.focus()
    return
  }

  otpDigits.value[index] = digits.charAt(0)
  if (index < 5) {
    otpRefs.value[index + 1]?.focus()
  }
}

function handleOtpKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !otpDigits.value[index] && index > 0) {
    otpRefs.value[index - 1]?.focus()
  }
}

async function submitCodeStep() {
  stepError.value = null
  const code = otpDigits.value.join('')
  if (code.length < 6) {
    stepError.value = 'Please enter all 6 digits of your recovery code.'
    return
  }

  isSubmitting.value = true
  await new Promise((r) => setTimeout(r, 500))
  isSubmitting.value = false
  currentStep.value = 3
}

async function handleResendCode() {
  if (resendCooldown.value > 0) return
  otpDigits.value = ['', '', '', '', '', '']
  startResendCooldown()
  if (USE_BACKEND && email.value.trim()) {
    try {
      const res = await api.forgotPassword(email.value.trim())
      if (res.devOtp) {
        console.info(`[WhatWasIT? Local Dev OTP for ${email.value.trim()}]: ${res.devOtp}`)
      }
    } catch {
      // Ignore resend errors
    }
  }
  otpRefs.value[0]?.focus()
}

async function submitNewPasswordStep() {
  stepError.value = null
  if (!isPasswordValid.value) {
    stepError.value =
      'Password must be at least 8 characters and include uppercase, lowercase, and a special character.'
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    stepError.value = 'Passwords do not match.'
    return
  }

  isSubmitting.value = true
  try {
    if (USE_BACKEND) {
      await api.resetPassword({
        email: email.value.trim(),
        otp: otpDigits.value.join(''),
        newPassword: newPassword.value,
      })
    } else {
      await new Promise((r) => setTimeout(r, 650))
    }
    isSubmitting.value = false
    currentStep.value = 4
  } catch (err) {
    isSubmitting.value = false
    stepError.value =
      err instanceof ApiError ? err.message : 'Could not reset password. Please check your code.'
  }
}

onBeforeUnmount(() => {
  if (cooldownTimer) clearInterval(cooldownTimer)
})
</script>

<template>
  <AuthPageSkeleton v-if="isPageSkeleton" variant="forgot" />

  <div v-else ref="pageShellRef" class="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900">
    <!-- Subtle ambient glow -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed -top-32 right-0 -z-0 h-96 w-96 rounded-full bg-gradient-to-br from-brand-blue/14 via-brand-indigo/12 to-brand-purple/16 blur-3xl"
    />

    <!-- Responsive Header -->
    <header class="sticky top-0 z-30 border-b border-slate-200/75 bg-white/85 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75">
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

        <div class="flex shrink-0 items-center justify-end gap-2.5">
          <span class="hidden text-xs font-medium text-slate-500 md:inline">
            Remembered it?
          </span>
          <BaseButton variant="secondary" size="sm" class="shrink-0 whitespace-nowrap" @click="isSignInOpen = true">
            <UserRound class="h-3.5 w-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-brand-indigo" />
            <span>Sign In</span>
          </BaseButton>
        </div>
      </div>
    </header>

    <!-- Main Wide Borderless Recovery Flow -->
    <main class="relative z-10 mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-14">
      <!-- Stepper (Steps 1-3 — completed steps are clickable to go back) -->
      <div v-if="currentStep < 4" class="mb-6 flex items-center gap-2 sm:mb-8 sm:gap-3">
        <template v-for="(step, idx) in stepLabels" :key="step.num">
          <button
            type="button"
            :disabled="currentStep <= step.num"
            class="flex shrink-0 items-center gap-1.5 text-left transition-opacity sm:gap-2"
            :class="currentStep > step.num ? 'cursor-pointer hover:opacity-80' : 'cursor-default'"
            @click="currentStep > step.num && (currentStep = step.num as RecoveryStep)"
          >
            <span
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all"
              :class="
                currentStep > step.num
                  ? 'bg-emerald-500 text-white'
                  : currentStep === step.num
                    ? 'bg-gradient-to-r from-brand-deep to-brand-purple text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-400'
              "
            >
              <Check v-if="currentStep > step.num" class="h-3.5 w-3.5" />
              <span v-else>{{ step.num }}</span>
            </span>
            <span
              class="whitespace-nowrap text-xs font-semibold"
              :class="[
                currentStep >= step.num ? 'text-slate-900' : 'text-slate-400',
                currentStep === step.num ? 'inline' : 'hidden sm:inline',
              ]"
            >
              {{ step.label }}
            </span>
          </button>

          <span
            v-if="idx < stepLabels.length - 1"
            class="h-[2px] min-w-[14px] flex-1 rounded-full"
            :class="currentStep > step.num ? 'bg-brand-indigo/60' : 'bg-slate-200'"
          />
        </template>
      </div>

      <div ref="stepContainerRef" class="py-2">
        <!-- Inline Error -->
        <div
          v-if="stepError"
          role="alert"
          class="mb-5 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {{ stepError }}
        </div>

        <!-- ==================== STEP 1: ENTER EMAIL ==================== -->
        <div v-if="currentStep === 1">
          <div class="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-brand-indigo">
            <KeyRound class="h-5 w-5" />
          </div>
          <h1 class="font-display mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Recover your password
          </h1>
          <p class="mt-1.5 text-sm text-slate-500">
            Enter the email linked to your WhatWasIT? account and we'll send a 6-digit recovery
            code.
          </p>

          <form class="mt-8 space-y-6" novalidate @submit.prevent="submitEmailStep">
            <BaseInput
              id="recovery-email"
              v-model="email"
              label="Email Address"
              type="email"
              autocomplete="email"
              :icon="Mail"
              required
            />

            <BaseButton
              type="submit"
              variant="primary"
              size="lg"
              full-width
              sheen
              :loading="isSubmitting"
            >
              <span class="relative">
                {{ isSubmitting ? 'Sending code...' : 'Send Recovery Code' }}
              </span>
              <ArrowRight
                v-if="!isSubmitting"
                class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5"
              />
            </BaseButton>
          </form>
        </div>

        <!-- ==================== STEP 2: VERIFY 6-DIGIT CODE ==================== -->
        <div v-else-if="currentStep === 2">
          <div class="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-brand-indigo">
            <ShieldCheck class="h-5 w-5" />
          </div>
          <h1 class="font-display mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Check your inbox
          </h1>
          <p class="mt-1.5 text-sm text-slate-500">
            We sent a 6-digit verification code to
            <strong class="text-slate-800">{{ email }}</strong>.
          </p>

          <form class="mt-8 space-y-6" @submit.prevent="submitCodeStep">
            <div class="grid grid-cols-6 gap-2 sm:gap-3">
              <input
                v-for="(_, idx) in otpDigits"
                :key="idx"
                :ref="(el) => (otpRefs[idx] = el as HTMLInputElement | null)"
                :value="otpDigits[idx]"
                type="text"
                inputmode="numeric"
                maxlength="6"
                :aria-label="`Digit ${idx + 1}`"
                class="h-14 w-full border-b-2 border-slate-300 bg-transparent text-center font-display text-2xl font-extrabold text-slate-900 transition-colors focus:border-brand-blue focus:outline-none"
                @input="handleOtpInput(idx, $event)"
                @keydown="handleOtpKeydown(idx, $event)"
              />
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                class="cursor-pointer font-semibold text-slate-500 transition-colors hover:text-slate-900"
                @click="currentStep = 1"
              >
                Use a different email
              </button>

              <button
                type="button"
                :disabled="resendCooldown > 0"
                class="inline-flex cursor-pointer items-center gap-1 font-semibold text-brand-deep transition-colors hover:text-brand-purple disabled:cursor-not-allowed disabled:text-slate-400"
                @click="handleResendCode"
              >
                <RotateCcw class="h-3.5 w-3.5" />
                <span>
                  {{ resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code' }}
                </span>
              </button>
            </div>

            <div class="flex items-center gap-3">
              <BaseButton
                variant="secondary"
                size="lg"
                :disabled="isSubmitting"
                @click="currentStep = 1"
              >
                <ArrowLeft class="h-4 w-4" />
                <span>Back</span>
              </BaseButton>
              <BaseButton
                type="submit"
                variant="primary"
                size="lg"
                full-width
                sheen
                :loading="isSubmitting"
              >
                <span class="relative">
                  {{ isSubmitting ? 'Verifying...' : 'Verify Code' }}
                </span>
                <ArrowRight
                  v-if="!isSubmitting"
                  class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5"
                />
              </BaseButton>
            </div>
          </form>
        </div>

        <!-- ==================== STEP 3: SET NEW PASSWORD ==================== -->
        <div v-else-if="currentStep === 3">
          <h1 class="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Set a new password
          </h1>
          <p class="mt-1.5 text-sm text-slate-500">
            Choose a strong password to secure your synced Memory Vault.
          </p>

          <form class="mt-8 space-y-6" novalidate @submit.prevent="submitNewPasswordStep">
            <div>
              <BaseInput
                id="reset-password"
                v-model="newPassword"
                label="New Password"
                type="password"
                autocomplete="new-password"
                :icon="KeyRound"
                required
              />

              <!-- Live Strength & Rules -->
              <div class="mt-3 space-y-2.5">
                <div class="flex items-center gap-2">
                  <div class="grid flex-1 grid-cols-4 gap-1.5">
                    <span
                      v-for="seg in 4"
                      :key="seg"
                      class="h-1 rounded-full transition-colors duration-300"
                      :class="seg <= passedCheckCount ? passwordStrength.barClass : 'bg-slate-200'"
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
                id="reset-confirm"
                v-model="confirmPassword"
                label="Confirm New Password"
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

            <div class="flex items-center gap-3">
              <BaseButton
                variant="secondary"
                size="lg"
                :disabled="isSubmitting"
                @click="currentStep = 2"
              >
                <ArrowLeft class="h-4 w-4" />
                <span>Back</span>
              </BaseButton>
              <BaseButton
                type="submit"
                variant="primary"
                size="lg"
                full-width
                sheen
                :loading="isSubmitting"
              >
                <span class="relative">
                  {{ isSubmitting ? 'Updating password...' : 'Reset Password' }}
                </span>
                <ArrowRight
                  v-if="!isSubmitting"
                  class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5"
                />
              </BaseButton>
            </div>
          </form>
        </div>

        <!-- ==================== STEP 4: RECOVERY COMPLETE ==================== -->
        <div v-else class="py-6 text-center">
          <div
            class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80"
          >
            <CheckCircle2 class="h-7 w-7" />
          </div>

          <h1 class="font-display mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Password updated!
          </h1>
          <p class="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            Your WhatWasIT? password for <strong class="text-slate-800">{{ email }}</strong> has
            been reset. You can now sign in with your new password.
          </p>

          <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
            <BaseButton variant="secondary" size="md" @click="router.push('/')">
              Back to Home
            </BaseButton>
            <BaseButton variant="primary" size="md" sheen @click="isSignInOpen = true">
              <span class="relative">Sign In Now</span>
              <ArrowRight class="relative h-4 w-4" />
            </BaseButton>
          </div>
        </div>
      </div>
    </main>

    <SignInModal
      :open="isSignInOpen"
      @close="isSignInOpen = false"
      @signed-in="
        (account) => {
          triggerVaultOpening(
            account === 'Google Account' ? 'Welcome back' : `Welcome back, ${account.split('@')[0]}`,
          )
          router.push('/dashboard')
        }
      "
      @switch-to-signup="
        () => {
          isSignInOpen = false
          router.push('/signup')
        }
      "
    />
  </div>
</template>
