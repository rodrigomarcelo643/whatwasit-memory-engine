<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import {
  ArrowRight,
  CheckCircle2,
  HardDrive,
  KeyRound,
  Mail,
  X,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import mainLogo from '@/assets/logo/main_logo.png'
import { useVaultStore } from '@/composables/useVaultStore'
import { useToast } from '@/composables/useToast'
import { ApiError, USE_BACKEND } from '@/services/api'
import { requestGoogleAccessToken } from '@/utils/googleAuth'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'switch-to-signup'): void
  (e: 'signed-in', email: string): void
}>()

const router = useRouter()
const { loginAsGuest, loginWithBackend, loginWithGoogleBackend } = useVaultStore()
const toast = useToast()

const backdropRef = ref<HTMLElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const emailInputRef = ref<InstanceType<typeof BaseInput> | null>(null)

const email = ref('')
const password = ref('')
const rememberMe = ref(true)
const isSubmitting = ref(false)
const isGoogleSubmitting = ref(false)
const formError = ref<string | null>(null)
const isSuccess = ref(false)

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) {
    emit('close')
  }
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      formError.value = null
      isSuccess.value = false
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeydown)

      await nextTick()
      if (backdropRef.value) {
        animate(backdropRef.value, { opacity: [0, 1] }, { duration: 0.22, ease: 'easeOut' })
      }
      if (panelRef.value) {
        animate(
          panelRef.value,
          { opacity: [0, 1], y: [18, 0], scale: [0.95, 1] },
          { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
        )
      }
      emailInputRef.value?.focus()
    } else {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeydown)
    }
  },
)

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', handleKeydown)
})

async function handleSubmit() {
  formError.value = null

  const trimmedEmail = email.value.trim()
  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    formError.value = 'Please enter a valid email address.'
    return
  }
  if (password.value.length < 6) {
    formError.value = 'Password must be at least 6 characters.'
    return
  }

  isSubmitting.value = true
  try {
    if (USE_BACKEND) {
      const user = await loginWithBackend(trimmedEmail, password.value)
      isSubmitting.value = false
      isSuccess.value = true
      toast.success(`Signed in as ${user.displayName}`, 'Welcome Back')
      setTimeout(() => {
        emit('signed-in', user.email)
        emit('close')
        password.value = ''
        isSuccess.value = false
      }, 650)
      return
    }

    await new Promise((resolve) => setTimeout(resolve, 650))
    isSubmitting.value = false
    isSuccess.value = true

    setTimeout(() => {
      emit('signed-in', trimmedEmail)
      emit('close')
      password.value = ''
      isSuccess.value = false
    }, 650)
  } catch (err) {
    isSubmitting.value = false
    const msg = err instanceof ApiError ? err.message : 'Unable to sign in. Please try again.'
    formError.value = msg
    toast.error(msg, 'Sign In Failed')
  }
}

async function handleGoogleSignIn() {
  formError.value = null
  if (!USE_BACKEND) {
    emit('signed-in', 'Google Account')
    emit('close')
    return
  }

  isGoogleSubmitting.value = true
  try {
    const accessToken = await requestGoogleAccessToken()
    const result = await loginWithGoogleBackend({ accessToken })
    isGoogleSubmitting.value = false

    if (result.needsSignup) {
      emit('close')
      toast.info('Finish setting up your password & Vault Spaces.', 'Google Email Verified')
      router.push('/signup?google=1')
      return
    }

    isSuccess.value = true
    toast.success(`Signed in with Google as ${result.user.displayName}`, 'Welcome Back')
    setTimeout(() => {
      emit('signed-in', result.user.email)
      emit('close')
      isSuccess.value = false
    }, 600)
  } catch (err) {
    isGoogleSubmitting.value = false
    formError.value =
      err instanceof Error ? err.message : 'Google sign-in failed. Please try again.'
  }
}

async function handleGuestSignIn() {
  formError.value = null
  await loginAsGuest('Guest User')
  toast.info('Using Offline Guest Vault — all memories stay on this device.', 'Guest Mode Active')
  emit('signed-in', 'Guest (Local Only)')
  emit('close')
}

function goToForgotPassword() {
  emit('close')
  router.push('/forgot-password')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
    >
      <!-- Backdrop -->
      <div
        ref="backdropRef"
        class="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
        @click="emit('close')"
      />

      <!-- Modal Panel (Wide, height-limited & mobile-responsive) -->
      <div
        ref="panelRef"
        class="relative z-10 flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[580px] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_28px_70px_-18px_rgba(15,23,42,0.45)] sm:max-h-[90dvh]"
      >
        <!-- Subtle pale gray short center bar -->
        <div
          aria-hidden="true"
          class="mx-auto mt-2.5 h-1 w-12 shrink-0 rounded-full bg-slate-200/90"
        />

        <!-- Close Button -->
        <button
          type="button"
          aria-label="Close sign in dialog"
          class="absolute top-3.5 right-3.5 z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-indigo/50"
          @click="emit('close')"
        >
          <X class="h-4.5 w-4.5" />
        </button>

        <div class="overflow-y-auto px-5 pt-4 pb-5 sm:px-9 sm:pt-5 sm:pb-6">
          <!-- Header -->
          <div class="flex flex-col items-center text-center">
            <img
              :src="mainLogo"
              alt="WhatWasIT? logo"
              class="h-10 w-10 rounded-xl object-contain shadow-[0_8px_20px_-6px_rgba(37,99,235,0.35)]"
            />
            <h2
              id="signin-modal-title"
              class="font-display mt-2.5 text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl"
            >
              Sign in to <span class="brand-gradient-text">WhatWasIT?</span>
            </h2>
            <p class="mt-0.5 text-xs font-medium text-slate-500">
              Sync your Memory Vault &amp; access cloud backup anywhere.
            </p>
          </div>

          <!-- Success State -->
          <div
            v-if="isSuccess"
            class="my-6 flex flex-col items-center justify-center rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-5 text-center"
          >
            <CheckCircle2 class="h-9 w-9 text-emerald-600" />
            <p class="font-display mt-2.5 text-base font-bold text-slate-900">
              Welcome back!
            </p>
            <p class="mt-1 text-xs text-slate-600">
              Unlocking your personal Memory Vault...
            </p>
          </div>

          <!-- Form Body -->
          <template v-else>
            <!-- Google Quick Sign-In -->
            <BaseButton
              variant="secondary"
              size="md"
              full-width
              class="mt-4"
              :loading="isGoogleSubmitting"
              @click="handleGoogleSignIn"
            >
              <svg class="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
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

            <!-- Divider -->
            <div class="my-3.5 flex items-center gap-3">
              <span class="h-px flex-1 bg-slate-200/80" />
              <span class="text-[11px] font-semibold text-slate-400">or with email</span>
              <span class="h-px flex-1 bg-slate-200/80" />
            </div>

            <!-- Inline Error -->
            <div
              v-if="formError"
              role="alert"
              class="mb-3 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2 text-xs font-semibold text-rose-700"
            >
              {{ formError }}
            </div>

            <form class="space-y-4" novalidate @submit.prevent="handleSubmit">
              <BaseInput
                id="signin-email"
                ref="emailInputRef"
                v-model="email"
                label="Email Address"
                type="email"
                autocomplete="email"
                :icon="Mail"
                required
              />

              <BaseInput
                id="signin-password"
                v-model="password"
                label="Password"
                type="password"
                autocomplete="current-password"
                :icon="KeyRound"
                required
              />

              <!-- Remember Me + Forgot Password -->
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label class="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none">
                  <input
                    v-model="rememberMe"
                    type="checkbox"
                    class="h-4 w-4 rounded border-slate-300 text-brand-indigo accent-brand-indigo"
                  />
                  <span>Keep this device synced</span>
                </label>

                <button
                  type="button"
                  class="cursor-pointer text-xs font-semibold text-brand-indigo transition-colors hover:text-brand-deep"
                  @click="goToForgotPassword"
                >
                  Forgot password?
                </button>
              </div>

              <!-- Submit Button -->
              <BaseButton
                type="submit"
                variant="primary"
                size="md"
                full-width
                sheen
                :loading="isSubmitting"
              >
                <span class="relative">{{ isSubmitting ? 'Signing in...' : 'Sign In' }}</span>
                <ArrowRight
                  v-if="!isSubmitting"
                  class="relative h-4 w-4 transition-transform group-hover:translate-x-0.5"
                />
              </BaseButton>
            </form>

            <!-- Divider -->
            <div class="my-3 flex items-center gap-3">
              <span class="h-px flex-1 bg-slate-200/80" />
              <span class="text-[11px] font-semibold text-slate-400">or</span>
              <span class="h-px flex-1 bg-slate-200/80" />
            </div>

            <!-- Guest Offline-First Mode -->
            <div>
              <BaseButton
                type="button"
                variant="ghost"
                size="sm"
                full-width
                class="border border-dashed border-slate-200/90 bg-slate-50/70 hover:border-brand-indigo/40 hover:bg-indigo-50/40"
                @click="handleGuestSignIn"
              >
                <HardDrive class="h-4 w-4 text-brand-indigo" />
                <span>Continue as Guest (Local Only)</span>
              </BaseButton>
              <p class="mt-1 text-center text-[11px] text-slate-400">
                Saves locally on this device. Sign in anytime later to sync.
              </p>
            </div>

            <!-- Switch to Sign Up -->
            <div class="mt-3.5 border-t border-slate-100 pt-3 text-center">
              <p class="text-xs text-slate-600">
                Don't have an account?
                <button
                  type="button"
                  class="cursor-pointer font-bold text-brand-deep transition-colors hover:text-brand-purple"
                  @click="emit('switch-to-signup')"
                >
                  Sign Up
                </button>
              </p>
            </div>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>
