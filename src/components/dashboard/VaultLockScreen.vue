<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Delete, Lock, ShieldCheck } from 'lucide-vue-next'
import mainLogo from '@/assets/logo/main_logo.png'
import { useVaultStore } from '@/composables/useVaultStore'
import { useToast } from '@/composables/useToast'
import { api, ApiError, USE_BACKEND } from '@/services/api'

const emit = defineEmits<{
  (e: 'unlocked'): void
  (e: 'logout'): void
}>()

const { userName, userEmail, userAvatar } = useVaultStore()
const toast = useToast()

const digits = ref<string[]>([])
const isVerifying = ref(false)
const errorMsg = ref<string | null>(null)
const isShaking = ref(false)

const keypadRows = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
]

async function verifyMpin(pin: string) {
  isVerifying.value = true
  errorMsg.value = null
  try {
    if (USE_BACKEND) {
      await api.verifyVaultLock(pin)
    }
    toast.success('Vault unlocked', 'Welcome Back')
    emit('unlocked')
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      errorMsg.value = 'Session expired. Please sign in again.'
      setTimeout(() => emit('logout'), 900)
      return
    }
    errorMsg.value =
      err instanceof ApiError ? err.message : 'Incorrect MPIN. Please try again.'
    isShaking.value = true
    setTimeout(() => {
      isShaking.value = false
      digits.value = []
    }, 420)
  } finally {
    isVerifying.value = false
  }
}

function pressDigit(d: string) {
  if (isVerifying.value || digits.value.length >= 4) return
  errorMsg.value = null
  digits.value = [...digits.value, d]
  if (digits.value.length === 4) {
    void verifyMpin(digits.value.join(''))
  }
}

function pressBackspace() {
  if (isVerifying.value || digits.value.length === 0) return
  digits.value = digits.value.slice(0, -1)
}

function pressClear() {
  if (isVerifying.value) return
  digits.value = []
  errorMsg.value = null
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key >= '0' && e.key <= '9') {
    e.preventDefault()
    pressDigit(e.key)
  } else if (e.key === 'Backspace') {
    e.preventDefault()
    pressBackspace()
  } else if (e.key === 'Escape') {
    pressClear()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-gradient-to-b from-[#0057FF] via-[#2563EB] to-[#4F46E5] px-4 py-6 text-white select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Enter Vault MPIN"
    >
      <!-- Subtle glow circles -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-purple-400/20 blur-3xl"
      />

      <!-- GCash-Style Centered MPIN Card -->
      <div class="relative z-10 flex w-full max-w-[460px] flex-col items-center">
        <!-- Brand + User Pill -->
        <div class="flex items-center gap-2.5">
          <img
            :src="mainLogo"
            alt="WhatWasIT?"
            class="h-9 w-9 rounded-xl bg-white/95 p-1 shadow-md"
          />
          <span class="font-display text-xl font-extrabold tracking-tight text-white">
            WhatWasIT?
          </span>
        </div>

        <!-- User Avatar & Name -->
        <div class="mt-5 flex items-center gap-2.5 rounded-full bg-white/14 px-3.5 py-1.5 backdrop-blur-md ring-1 ring-white/20">
          <span class="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-white/20 text-xs font-extrabold text-white">
            <img
              v-if="userAvatar"
              :src="userAvatar"
              :alt="userName"
              referrerpolicy="no-referrer"
              class="h-full w-full object-cover"
            />
            <span v-else>{{ userName.charAt(0).toUpperCase() }}</span>
          </span>
          <div class="text-left leading-tight">
            <p class="text-xs font-bold text-white">{{ userName }}</p>
            <p class="max-w-[180px] truncate text-[10px] text-blue-100">{{ userEmail }}</p>
          </div>
        </div>

        <!-- MPIN Prompt -->
        <div class="mt-6 text-center">
          <p class="inline-flex items-center gap-1.5 text-sm font-bold text-white">
            <Lock class="h-4 w-4 text-blue-200" />
            <span>Enter your 4-digit Vault MPIN</span>
          </p>
          <p class="mt-0.5 text-[11px] text-blue-100/90">
            Keep your saved memories private
          </p>
        </div>

        <!-- 4 GCash-Style MPIN Dots -->
        <div
          class="mt-6 flex items-center justify-center gap-4 transition-transform"
          :class="isShaking ? 'animate-mpin-shake' : ''"
        >
          <span
            v-for="idx in 4"
            :key="idx"
            class="flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 transition-all duration-150"
            :class="
              digits.length >= idx
                ? 'scale-110 border-white bg-white shadow-[0_0_16px_rgba(255,255,255,0.75)]'
                : 'border-white/50 bg-white/10'
            "
          />
        </div>

        <!-- Status / Error line -->
        <div class="mt-3 min-h-[20px] text-center">
          <p v-if="isVerifying" class="text-xs font-semibold text-blue-100">
            Unlocking your Vault...
          </p>
          <p v-else-if="errorMsg" class="text-xs font-bold text-rose-200">
            {{ errorMsg }}
          </p>
        </div>

        <!-- GCash-Style Numeric Keypad Panel -->
        <div class="mt-4 w-full rounded-3xl bg-white/95 p-6 text-slate-900 shadow-[0_24px_60px_-16px_rgba(15,23,42,0.45)] backdrop-blur-xl sm:p-7">
          <div class="grid grid-cols-3 gap-3.5">
            <template v-for="(row, rIdx) in keypadRows" :key="rIdx">
              <button
                v-for="num in row"
                :key="num"
                type="button"
                :disabled="isVerifying"
                class="flex h-14 cursor-pointer items-center justify-center rounded-2xl bg-slate-50 font-display text-2xl font-extrabold text-slate-900 transition-all hover:bg-indigo-50 hover:text-brand-deep active:scale-95 disabled:opacity-50"
                @click="pressDigit(num)"
              >
                {{ num }}
              </button>
            </template>

            <!-- Bottom Row: Clear / 0 / Backspace -->
            <button
              type="button"
              :disabled="isVerifying"
              class="flex h-14 cursor-pointer items-center justify-center rounded-2xl text-xs font-bold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95"
              @click="pressClear"
            >
              Clear
            </button>

            <button
              type="button"
              :disabled="isVerifying"
              class="flex h-14 cursor-pointer items-center justify-center rounded-2xl bg-slate-50 font-display text-2xl font-extrabold text-slate-900 transition-all hover:bg-indigo-50 hover:text-brand-deep active:scale-95 disabled:opacity-50"
              @click="pressDigit('0')"
            >
              0
            </button>

            <button
              type="button"
              aria-label="Backspace"
              :disabled="isVerifying"
              class="flex h-14 cursor-pointer items-center justify-center rounded-2xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 active:scale-95"
              @click="pressBackspace"
            >
              <Delete class="h-5 w-5" />
            </button>
          </div>

          <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px]">
            <span class="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <ShieldCheck class="h-3.5 w-3.5" />
              <span>Encrypted Vault Lock</span>
            </span>
            <button
              type="button"
              class="cursor-pointer font-bold text-slate-500 transition-colors hover:text-rose-600"
              @click="emit('logout')"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
@keyframes mpinShake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-8px); }
  40% { transform: translateX(8px); }
  60% { transform: translateX(-6px); }
  80% { transform: translateX(6px); }
}

.animate-mpin-shake {
  animation: mpinShake 0.36s ease-in-out;
}
</style>
