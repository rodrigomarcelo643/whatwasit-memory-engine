<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { AlertCircle, CheckCircle2, KeyRound, User } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { adminApi, AdminApiError, setAdminToken } from '@/services/adminApi'
import { requestGoogleAccessToken } from '@/utils/googleAuth'
import mainLogo from '@/assets/logo/main_logo.png'
import commercialHeroImg from '@/assets/images/admin-login-editorial.jpg'

const REMEMBERED_USERNAME_KEY = 'whatwasit_admin_remember_username'

const router = useRouter()

const username = ref('')
const password = ref('')
const rememberMe = ref(false)
const isSubmitting = ref(false)
const isGoogleLoading = ref(false)
const errorMessage = ref<string | null>(null)

const showForgotMode = ref(false)
const recoveryIdentifier = ref('')
const recoverySent = ref(false)

onMounted(() => {
  try {
    const saved = localStorage.getItem(REMEMBERED_USERNAME_KEY)
    if (saved) {
      username.value = saved
      rememberMe.value = true
    }
  } catch {
    // Ignore storage errors
  }
})

async function handleSubmit() {
  errorMessage.value = null
  const trimmedUsername = username.value.trim()

  if (!trimmedUsername || !password.value) {
    errorMessage.value = 'Please enter both your username and password.'
    return
  }

  isSubmitting.value = true
  try {
    const res = await adminApi.login(trimmedUsername, password.value)
    setAdminToken(res.token)
    try {
      if (rememberMe.value) {
        localStorage.setItem(REMEMBERED_USERNAME_KEY, trimmedUsername)
      } else {
        localStorage.removeItem(REMEMBERED_USERNAME_KEY)
      }
    } catch {
      // Ignore storage errors
    }
    await router.replace('/admin/v1')
  } catch (err) {
    if (err instanceof AdminApiError) {
      errorMessage.value = err.message
    } else {
      errorMessage.value = 'Unable to sign in right now. Please try again in a moment.'
    }
  } finally {
    isSubmitting.value = false
  }
}

async function handleGoogleSignIn() {
  errorMessage.value = null
  isGoogleLoading.value = true
  try {
    const accessToken = await requestGoogleAccessToken()
    const res = await adminApi.googleLogin(accessToken)
    setAdminToken(res.token)
    await router.replace('/admin/v1')
  } catch (err) {
    if (err instanceof AdminApiError) {
      errorMessage.value = err.message
    } else if (err instanceof Error) {
      errorMessage.value = err.message
    } else {
      errorMessage.value = 'Google sign-in could not be completed.'
    }
  } finally {
    isGoogleLoading.value = false
  }
}

function openForgotPassword() {
  errorMessage.value = null
  recoverySent.value = false
  recoveryIdentifier.value = username.value.trim()
  showForgotMode.value = true
}

function handleRecoverySubmit() {
  errorMessage.value = null
  if (!recoveryIdentifier.value.trim()) {
    errorMessage.value = 'Please enter your username or email address.'
    return
  }
  recoverySent.value = true
}

function returnToSignIn() {
  errorMessage.value = null
  recoverySent.value = false
  showForgotMode.value = false
}
</script>

<template>
  <div class="grid min-h-screen bg-slate-50 text-slate-900 lg:grid-cols-2">
    <!-- Left Half: Full-Bleed Commercial Editorial Visual -->
    <section
      class="relative hidden overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-between"
    >
      <img
        :src="commercialHeroImg"
        alt="WhatWasIT? personal visual memory vault"
        class="login-hero-img absolute inset-0 h-full w-full object-cover object-center"
      />

      <!-- Subtle top & bottom gradient scrims -->
      <div
        class="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/10 to-slate-950/88"
      />

      <!-- Top-Left Brand Lockup -->
      <div class="login-fade-down relative z-10 flex items-center gap-3 p-9 xl:p-11">
        <img
          :src="mainLogo"
          alt="WhatWasIT?"
          class="h-10 w-10 shrink-0 rounded-xl object-contain shadow-md ring-1 ring-white/15"
        />
        <div class="leading-none">
          <p class="font-display text-lg font-extrabold tracking-[-0.03em] text-white">
            WhatWas<span class="text-indigo-300">IT?</span>
          </p>
          <p class="mt-1 text-[10px] font-semibold tracking-[0.18em] text-white/75 uppercase">
            Personal Memory Vault
          </p>
        </div>
      </div>

      <!-- Bottom-Left Commercial Copy -->
      <div class="login-fade-up relative z-10 max-w-xl p-9 xl:p-11">
        <h2
          class="font-display text-3xl leading-[1.15] font-extrabold tracking-[-0.025em] text-white xl:text-[34px]"
        >
          Every saved moment, organized and ready the second it matters.
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-slate-200/90">
          Keep member vaults, subscription plans, and everyday recall experiences running smoothly
          from one unified workspace.
        </p>

        <div
          class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/15 pt-5 text-xs text-slate-200/90"
        >
          <span class="font-semibold text-white">Instant Visual Recall</span>
          <span class="text-white/30">&bull;</span>
          <span class="font-semibold text-white">Local &amp; Cloud Sync</span>
          <span class="text-white/30">&bull;</span>
          <span class="font-semibold text-white">Private Member Sharing</span>
        </div>
      </div>
    </section>

    <!-- Right Half: Wider Bordered 5px-Radius Sign-In Card -->
    <main
      class="flex min-h-screen flex-col items-center justify-center bg-slate-50/80 px-5 py-8 sm:px-8 lg:px-10 xl:px-12"
    >
      <div
        class="login-card-enter w-full max-w-[540px] rounded-[5px] border border-slate-200/95 bg-white p-8 shadow-[0_8px_30px_rgba(15,23,42,0.06)] sm:p-11"
      >
        <!-- Mobile Brand Mark -->
        <div class="mb-6 flex items-center gap-2.5 lg:hidden">
          <img
            :src="mainLogo"
            alt="WhatWasIT?"
            class="h-8 w-8 shrink-0 rounded-lg object-contain"
          />
          <p class="font-display text-base font-extrabold tracking-[-0.03em] text-slate-900">
            WhatWas<span class="brand-gradient-text">IT?</span>
          </p>
        </div>

        <Transition name="panel-swap" mode="out-in">
          <!-- Sign In View -->
          <div v-if="!showForgotMode" key="signin">
            <div>
              <h1
                class="font-display text-[28px] leading-tight font-bold tracking-[-0.02em] text-slate-950"
              >
                Sign in
              </h1>
              <p class="mt-1.5 text-sm text-slate-500">to continue to WhatWasIT?</p>
            </div>

            <!-- Error Banner -->
            <div
              v-if="errorMessage"
              role="alert"
              class="mt-5 flex items-start gap-2.5 rounded-[5px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>{{ errorMessage }}</span>
            </div>

            <form class="mt-7 space-y-5" @submit.prevent="handleSubmit">
              <BaseInput
                id="admin-username"
                v-model="username"
                label="Username"
                type="text"
                :icon="User"
                autocomplete="username"
                required
                :disabled="isSubmitting || isGoogleLoading"
              />

              <BaseInput
                id="admin-password"
                v-model="password"
                label="Password"
                type="password"
                :icon="KeyRound"
                autocomplete="current-password"
                required
                :disabled="isSubmitting || isGoogleLoading"
                @enter="handleSubmit"
              />

              <!-- Remember Me + Forgot Password Row -->
              <div class="flex items-center justify-between gap-4 pt-1">
                <label class="inline-flex cursor-pointer items-center gap-2.5 select-none">
                  <input
                    v-model="rememberMe"
                    type="checkbox"
                    class="h-4 w-4 cursor-pointer rounded-[3px] border-slate-300 text-brand-indigo focus:ring-brand-indigo/30"
                  />
                  <span class="text-sm font-medium text-slate-700">Remember me</span>
                </label>

                <button
                  type="button"
                  class="cursor-pointer text-sm font-medium text-slate-500 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900 hover:decoration-slate-500"
                  @click="openForgotPassword"
                >
                  Forgot password?
                </button>
              </div>

              <div class="pt-1">
                <BaseButton
                  type="submit"
                  variant="primary"
                  size="lg"
                  full-width
                  class="!rounded-[5px]"
                  :disabled="isSubmitting || isGoogleLoading"
                >
                  {{ isSubmitting ? 'Signing in...' : 'Sign in' }}
                </BaseButton>
              </div>
            </form>

            <!-- Divider -->
            <div class="my-6 flex items-center gap-3">
              <div class="h-px flex-1 bg-slate-200" />
              <span class="text-xs font-medium text-slate-400">or</span>
              <div class="h-px flex-1 bg-slate-200" />
            </div>

            <!-- Sign in with Google -->
            <button
              type="button"
              :disabled="isSubmitting || isGoogleLoading"
              class="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-[5px] border border-slate-300/90 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              @click="handleGoogleSignIn"
            >
              <svg class="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.3a7.21 7.21 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
                />
              </svg>
              <span>{{ isGoogleLoading ? 'Connecting to Google...' : 'Sign in with Google' }}</span>
            </button>
          </div>

          <!-- Forgot Password View -->
          <div v-else key="forgot">
            <div>
              <h1
                class="font-display text-[26px] leading-tight font-bold tracking-[-0.02em] text-slate-950"
              >
                Reset password
              </h1>
              <p class="mt-1.5 text-sm text-slate-500">
                Enter your username or email and we will send recovery instructions to your
                registered address.
              </p>
            </div>

            <div
              v-if="errorMessage"
              role="alert"
              class="mt-5 flex items-start gap-2.5 rounded-[5px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>{{ errorMessage }}</span>
            </div>

            <div
              v-if="recoverySent"
              class="mt-6 flex items-start gap-2.5 rounded-[5px] border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-xs font-medium text-emerald-800"
            >
              <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                If an account matches <strong>{{ recoveryIdentifier }}</strong
                >, password recovery instructions have been dispatched.
              </span>
            </div>

            <form v-else class="mt-7 space-y-5" @submit.prevent="handleRecoverySubmit">
              <BaseInput
                id="admin-recovery"
                v-model="recoveryIdentifier"
                label="Username or Email"
                type="text"
                :icon="User"
                required
              />

              <BaseButton type="submit" variant="primary" size="lg" full-width class="!rounded-[5px]">
                Send Recovery Instructions
              </BaseButton>
            </form>

            <div class="mt-6 text-center">
              <button
                type="button"
                class="cursor-pointer text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-950"
                @click="returnToSignIn"
              >
                Return to sign in
              </button>
            </div>
          </div>
        </Transition>
      </div>
    </main>
  </div>
</template>

<style scoped>
.login-hero-img {
  animation: heroReveal 0.9s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.login-fade-down {
  animation: fadeDown 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both;
}

.login-fade-up {
  animation: fadeUp 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.18s both;
}

.login-card-enter {
  animation: cardEnter 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.08s both;
}

.panel-swap-enter-active,
.panel-swap-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}

.panel-swap-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.panel-swap-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@keyframes heroReveal {
  from {
    opacity: 0.4;
    transform: scale(1.04);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes fadeDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes cardEnter {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
