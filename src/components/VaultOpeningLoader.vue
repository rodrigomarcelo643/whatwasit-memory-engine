<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { animate } from 'framer-motion/dom'
import mainLogo from '@/assets/logo/main_logo.png'
import keyboardImg from '@/assets/samples/capture-keyboard.jpg'
import ramenImg from '@/assets/samples/capture-ramen.jpg'
import sneakersImg from '@/assets/samples/capture-sneakers.jpg'

const props = withDefaults(
  defineProps<{
    greeting?: string
  }>(),
  {
    greeting: 'Welcome back',
  },
)

const emit = defineEmits<{
  (e: 'done'): void
}>()

const overlayRef = ref<HTMLElement | null>(null)
const chestWrapRef = ref<HTMLElement | null>(null)
const chestBodyRef = ref<HTMLElement | null>(null)
const lidRef = ref<HTMLElement | null>(null)
const keySvgRef = ref<HTMLElement | null>(null)
const unlockPulseRef = ref<HTMLElement | null>(null)
const glowRef = ref<HTMLElement | null>(null)
const cardLeftRef = ref<HTMLElement | null>(null)
const cardCenterRef = ref<HTMLElement | null>(null)
const cardRightRef = ref<HTMLElement | null>(null)
const statusRef = ref<HTMLElement | null>(null)

const stage = ref<'inserting' | 'turning' | 'opened'>('inserting')
const animations: Array<{ stop?: () => void }> = []
const timers: Array<ReturnType<typeof setTimeout>> = []

onMounted(() => {
  // 1. Clean white overlay & chest enter
  if (overlayRef.value) {
    animations.push(
      animate(overlayRef.value, { opacity: [0, 1] }, { duration: 0.22, ease: 'easeOut' }),
    )
  }

  if (chestWrapRef.value) {
    animations.push(
      animate(
        chestWrapRef.value,
        { opacity: [0, 1], y: [18, 0], scale: [0.92, 1] },
        { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  // 2. Key glides straight into the keyhole first (entire blade enters inside the hole!)
  if (keySvgRef.value) {
    animations.push(
      animate(
        keySvgRef.value,
        {
          opacity: [0, 1, 1],
          y: [46, 12, -52],
          scale: [1.14, 1.04, 0.94],
          rotateX: [22, 34, 48],
        },
        { duration: 0.78, delay: 0.2, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  // 3. Key twists in place inside the keyhole (3D rotateY around shaft, no sideways swing!) (t = 1.02s)
  timers.push(
    setTimeout(() => {
      stage.value = 'turning'

      if (keySvgRef.value) {
        animations.push(
          animate(
            keySvgRef.value,
            { rotateY: [0, -16, 82, 72] },
            { duration: 0.46, ease: [0.22, 1, 0.36, 1] },
          ),
        )
      }

      if (chestBodyRef.value) {
        animations.push(
          animate(
            chestBodyRef.value,
            { y: [0, -3, 0], scale: [1, 1.015, 1] },
            { duration: 0.3, delay: 0.18, ease: 'easeInOut' },
          ),
        )
      }
    }, 1020),
  )

  // 4. Unlock burst -> key pulls straight back out & fades -> 3D chest lid flips open + cards pop out! (t = 1.54s)
  timers.push(
    setTimeout(() => {
      stage.value = 'opened'

      if (keySvgRef.value) {
        animations.push(
          animate(
            keySvgRef.value,
            { opacity: [1, 0], y: [-52, -16], scale: [0.94, 1.04] },
            { duration: 0.28, ease: 'easeIn' },
          ),
        )
      }

      if (unlockPulseRef.value) {
        animations.push(
          animate(
            unlockPulseRef.value,
            { scale: [0.7, 1.9], opacity: [0.85, 0] },
            { duration: 0.55, ease: 'easeOut' },
          ),
        )
      }

      if (lidRef.value) {
        animations.push(
          animate(
            lidRef.value,
            { rotateX: [0, -114] },
            { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
          ),
        )
      }

      if (glowRef.value) {
        animations.push(
          animate(
            glowRef.value,
            { opacity: [0, 0.9, 0.7], scale: [0.65, 1.15, 1.05] },
            { duration: 0.6, ease: 'easeOut' },
          ),
        )
      }

      if (cardLeftRef.value) {
        animations.push(
          animate(
            cardLeftRef.value,
            { opacity: [0, 1], y: [32, -46], x: [0, -56], rotate: [0, -14], scale: [0.5, 1] },
            { duration: 0.62, delay: 0.1, ease: [0.22, 1, 0.36, 1] },
          ),
        )
      }

      if (cardCenterRef.value) {
        animations.push(
          animate(
            cardCenterRef.value,
            { opacity: [0, 1], y: [32, -64], rotate: [0, 0], scale: [0.5, 1.06] },
            { duration: 0.64, delay: 0.05, ease: [0.22, 1, 0.36, 1] },
          ),
        )
      }

      if (cardRightRef.value) {
        animations.push(
          animate(
            cardRightRef.value,
            { opacity: [0, 1], y: [32, -46], x: [0, 56], rotate: [0, 14], scale: [0.5, 1] },
            { duration: 0.62, delay: 0.14, ease: [0.22, 1, 0.36, 1] },
          ),
        )
      }

      if (statusRef.value) {
        animations.push(
          animate(
            statusRef.value,
            { opacity: [0.45, 1], y: [6, 0] },
            { duration: 0.3, ease: 'easeOut' },
          ),
        )
      }
    }, 1520),
  )

  // 5. Smoothly dissolve into Dashboard (~2.6s)
  timers.push(
    setTimeout(async () => {
      if (overlayRef.value) {
        const out = animate(
          overlayRef.value,
          { opacity: [1, 0] },
          { duration: 0.4, ease: [0.4, 0, 0.2, 1] },
        )
        animations.push(out)
        await out.finished
      }
      emit('done')
    }, 2600),
  )
})

onBeforeUnmount(() => {
  for (const t of timers) clearTimeout(t)
  for (const anim of animations) anim.stop?.()
  timers.length = 0
  animations.length = 0
})
</script>

<template>
  <div
    ref="overlayRef"
    role="status"
    aria-label="Unlocking your Memory Vault"
    class="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-white px-6 opacity-0"
  >
    <div
      ref="chestWrapRef"
      class="relative flex flex-col items-center opacity-0"
      style="perspective: 950px"
    >
      <!-- 3D Chest + Keyhole Stage -->
      <div
        ref="chestBodyRef"
        class="relative flex h-56 w-72 items-end justify-center"
        style="transform-style: preserve-3d"
      >
        <!-- Radiant Glow from Inside Open Chest -->
        <div
          ref="glowRef"
          aria-hidden="true"
          class="pointer-events-none absolute bottom-20 left-1/2 h-36 w-56 -translate-x-1/2 rounded-full bg-gradient-to-t from-brand-blue/40 via-brand-indigo/25 to-transparent opacity-0 blur-2xl"
        />

        <!-- Floating Memory Photo Cards Popping Out -->
        <div
          ref="cardLeftRef"
          class="pointer-events-none absolute bottom-20 left-1/2 z-10 w-18 -translate-x-1/2 overflow-hidden rounded-xl border-2 border-white bg-white p-1 opacity-0 shadow-lg"
        >
          <img :src="keyboardImg" alt="" class="aspect-[4/3] w-full rounded-lg object-cover" />
        </div>

        <div
          ref="cardCenterRef"
          class="pointer-events-none absolute bottom-20 left-1/2 z-20 w-20 -translate-x-1/2 overflow-hidden rounded-xl border-2 border-white bg-white p-1 opacity-0 shadow-xl ring-1 ring-indigo-200/80"
        >
          <img :src="ramenImg" alt="" class="aspect-[4/3] w-full rounded-lg object-cover" />
        </div>

        <div
          ref="cardRightRef"
          class="pointer-events-none absolute bottom-20 left-1/2 z-10 w-18 -translate-x-1/2 overflow-hidden rounded-xl border-2 border-white bg-white p-1 opacity-0 shadow-lg"
        >
          <img :src="sneakersImg" alt="" class="aspect-[4/3] w-full rounded-lg object-cover" />
        </div>

        <!-- Chest Interior Cavity -->
        <div
          aria-hidden="true"
          class="absolute bottom-[106px] h-7 w-52 rounded-t-2xl bg-gradient-to-b from-indigo-950/75 via-indigo-900/60 to-brand-indigo/35"
        />

        <!-- Chest Hinged 3D Dome Lid -->
        <div
          ref="lidRef"
          style="transform-origin: top center; transform-style: preserve-3d"
          class="absolute bottom-[110px] z-30 flex h-14 w-56 flex-col justify-between overflow-hidden rounded-t-[28px] border border-indigo-200/95 bg-gradient-to-b from-white via-indigo-50/80 to-indigo-100/80 shadow-[0_-4px_16px_-6px_rgba(79,70,229,0.2)]"
        >
          <div class="pointer-events-none absolute inset-y-0 left-9 w-3.5 bg-gradient-to-b from-indigo-200/65 to-indigo-300/45" />
          <div class="pointer-events-none absolute inset-y-0 right-9 w-3.5 bg-gradient-to-b from-indigo-200/65 to-indigo-300/45" />
          <div class="h-1.5 w-full bg-gradient-to-r from-brand-blue/60 via-brand-indigo/65 to-brand-purple/60" />
          <div class="h-1.5 w-full border-t border-indigo-200/80 bg-white/85" />
        </div>

        <!-- Chest Lower Body -->
        <div
          class="relative z-30 mb-2 flex h-[104px] w-56 items-center justify-center overflow-hidden rounded-b-[24px] rounded-t-md border border-indigo-200/95 bg-gradient-to-b from-white via-slate-50 to-indigo-50/90 shadow-[0_24px_45px_-16px_rgba(37,99,235,0.28)]"
        >
          <div class="pointer-events-none absolute inset-y-0 left-9 w-3.5 bg-gradient-to-b from-indigo-100/80 to-indigo-200/55" />
          <div class="pointer-events-none absolute inset-y-0 right-9 w-3.5 bg-gradient-to-b from-indigo-100/80 to-indigo-200/55" />

          <img
            :src="mainLogo"
            alt="WhatWasIT?"
            class="relative mt-5 h-8 w-8 rounded-lg object-contain opacity-90"
          />
        </div>

        <!-- Central Keyhole Lock Plate -->
        <div
          class="absolute bottom-[94px] left-1/2 z-40 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-xl border-2 border-white shadow-[0_6px_18px_-4px_rgba(79,70,229,0.5)] transition-colors duration-300"
          :class="
            stage === 'opened'
              ? 'bg-emerald-500'
              : 'bg-gradient-to-br from-brand-deep via-brand-blue to-brand-purple'
          "
        >
          <span
            ref="unlockPulseRef"
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 rounded-xl border-2 border-emerald-400 opacity-0"
          />

          <svg viewBox="0 0 24 24" class="h-4.5 w-4.5 fill-white" aria-hidden="true">
            <circle cx="12" cy="9.5" r="2.6" />
            <path d="M10.4 11.4 L13.6 11.4 L14.4 17.5 L9.6 17.5 Z" />
          </svg>
        </div>

        <!-- Keyhole Insertion Clip Viewport (top edge aligns at bottom:114px = exact keyhole center) -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute bottom-[-20px] left-1/2 z-50 flex h-[134px] w-32 -translate-x-1/2 items-start justify-center overflow-hidden"
          style="perspective: 600px"
        >
          <!-- Realistic Ornate Golden-Brass Vault Key -->
          <div
            ref="keySvgRef"
            class="opacity-0"
            style="transform-origin: center center; transform-style: preserve-3d"
          >
            <svg
              viewBox="0 0 64 112"
              fill="none"
              class="h-[104px] w-[60px] drop-shadow-[0_10px_16px_rgba(180,83,9,0.32)]"
            >
              <defs>
                <linearGradient id="realKeyGold" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#b45309" />
                  <stop offset="32%" stop-color="#f59e0b" />
                  <stop offset="55%" stop-color="#fde68a" />
                  <stop offset="80%" stop-color="#f59e0b" />
                  <stop offset="100%" stop-color="#92400e" />
                </linearGradient>
                <linearGradient id="realKeyTeeth" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#f59e0b" />
                  <stop offset="100%" stop-color="#b45309" />
                </linearGradient>
              </defs>

              <!-- Notched Key Bit (Teeth) at top tip -->
              <path
                d="M35 8 H47 V15 H40 V19 H45 V25 H35 Z"
                fill="url(#realKeyTeeth)"
                stroke="#92400e"
                stroke-width="1"
                stroke-linejoin="round"
              />

              <!-- Cylindrical Metallic Key Shaft -->
              <rect
                x="28"
                y="4"
                width="8"
                height="58"
                rx="4"
                fill="url(#realKeyGold)"
                stroke="#92400e"
                stroke-width="1"
              />
              <!-- Specular highlight along shaft -->
              <rect x="31" y="7" width="2" height="51" rx="1" fill="#fef3c7" fill-opacity="0.85" />

              <!-- Sculpted Collar Rings -->
              <rect x="24" y="57" width="16" height="5" rx="2.5" fill="url(#realKeyGold)" stroke="#92400e" stroke-width="1" />
              <rect x="26" y="62" width="12" height="3.5" rx="1.75" fill="#d97706" />

              <!-- Ornate Vintage Vault Key Bow (Handle) -->
              <circle
                cx="32"
                cy="84"
                r="20"
                fill="url(#realKeyGold)"
                stroke="#92400e"
                stroke-width="1.5"
              />
              <!-- Inner cutout ring -->
              <circle
                cx="32"
                cy="84"
                r="11.5"
                fill="#ffffff"
                stroke="#b45309"
                stroke-width="1.5"
              />
              <!-- Subtle brand indigo jewel accent at bow top -->
              <circle cx="32" cy="69" r="2.6" fill="#6366f1" />
              <!-- Side ornate lobes -->
              <circle cx="15" cy="84" r="4" fill="url(#realKeyGold)" stroke="#92400e" stroke-width="1" />
              <circle cx="49" cy="84" r="4" fill="url(#realKeyGold)" stroke="#92400e" stroke-width="1" />
              <circle cx="32" cy="101" r="4" fill="url(#realKeyGold)" stroke="#92400e" stroke-width="1" />
            </svg>
          </div>
        </div>
      </div>

      <!-- Status Label -->
      <div ref="statusRef" class="mt-7 text-center">
        <p class="font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
          {{
            stage === 'opened'
              ? 'Vault Unlocked!'
              : stage === 'turning'
                ? 'Unlocking Your Vault...'
                : 'Opening Your Vault...'
          }}
        </p>
        <p class="mt-1 text-xs font-semibold tracking-[0.14em] text-brand-indigo uppercase">
          {{ props.greeting }}
        </p>
      </div>
    </div>
  </div>
</template>
