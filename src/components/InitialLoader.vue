<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { animate } from 'framer-motion/dom'
import { Check, Database, Lock, Scan, Search } from 'lucide-vue-next'
import mainLogo from '@/assets/logo/main_logo.png'
import sampleCapture from '@/assets/samples/capture-keyboard.jpg'

const emit = defineEmits<{
  (e: 'done'): void
}>()

const overlayRef = ref<HTMLElement | null>(null)
const phoneRef = ref<HTMLElement | null>(null)
const powerBtnRef = ref<HTMLElement | null>(null)
const volBtnRef = ref<HTMLElement | null>(null)
const screenFlashRef = ref<HTMLElement | null>(null)
const thumbRef = ref<HTMLElement | null>(null)
const ocrLineRef = ref<HTMLElement | null>(null)

// Arrow + Memory Vault refs
const arrowPathRef = ref<SVGPathElement | null>(null)
const arrowHeadRef = ref<SVGPathElement | null>(null)
const arrowPacketRef = ref<HTMLElement | null>(null)
const vaultRef = ref<HTMLElement | null>(null)
const vaultIncomingCardRef = ref<HTMLElement | null>(null)
const vaultGlowRef = ref<HTMLElement | null>(null)

const wordmarkRef = ref<HTMLElement | null>(null)
const brandLineRef = ref<HTMLElement | null>(null)
const progressRef = ref<HTMLElement | null>(null)
const isBisayaWordmark = ref(false)

const animations: Array<{ stop?: () => void }> = []
let finishTimer: ReturnType<typeof setTimeout> | null = null
let wordmarkSwitchTimer: ReturnType<typeof setTimeout> | null = null

onMounted(() => {
  // 1. Phone enters first
  if (phoneRef.value) {
    animations.push(
      animate(
        phoneRef.value,
        { opacity: [0, 1], y: [22, 0], scale: [0.92, 1] },
        { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  // 2. Side buttons press in (taking screenshot on cp)
  if (powerBtnRef.value) {
    animations.push(
      animate(
        powerBtnRef.value,
        { x: [0, -2, 0] },
        { duration: 0.22, delay: 0.48, ease: 'easeInOut' },
      ),
    )
  }
  if (volBtnRef.value) {
    animations.push(
      animate(
        volBtnRef.value,
        { x: [0, 2, 0] },
        { duration: 0.22, delay: 0.48, ease: 'easeInOut' },
      ),
    )
  }

  // 3. In-screen shutter flash
  if (screenFlashRef.value) {
    animations.push(
      animate(
        screenFlashRef.value,
        { opacity: [0, 0.92, 0] },
        { duration: 0.26, delay: 0.54, ease: 'easeOut' },
      ),
    )
  }

  // 4. Screenshot shrinks to bottom-left preview corner
  if (thumbRef.value) {
    animations.push(
      animate(
        thumbRef.value,
        {
          opacity: [0, 1, 1],
          scale: [2.05, 0.96, 1],
          x: [40, -2, 0],
          y: [-78, 2, 0],
        },
        { duration: 0.5, delay: 0.6, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  // 5. OCR scan beam sweeps across the thumbnail
  if (ocrLineRef.value) {
    animations.push(
      animate(
        ocrLineRef.value,
        { y: ['-10%', '120%'], opacity: [0, 1, 1, 0] },
        { duration: 0.48, delay: 1.0, ease: 'easeInOut' },
      ),
    )
  }

  // 6. Connecting arrow draws from phone -> Memory Vault UI
  if (arrowPathRef.value) {
    const length = arrowPathRef.value.getTotalLength?.() || 120
    arrowPathRef.value.style.strokeDasharray = `${length}`
    arrowPathRef.value.style.strokeDashoffset = `${length}`
    animations.push(
      animate(
        arrowPathRef.value,
        { strokeDashoffset: [length, 0] },
        { duration: 0.55, delay: 1.35, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  if (arrowHeadRef.value) {
    animations.push(
      animate(
        arrowHeadRef.value,
        { opacity: [0, 1], scale: [0.6, 1] },
        { duration: 0.25, delay: 1.75, ease: 'easeOut' },
      ),
    )
  }

  if (arrowPacketRef.value) {
    animations.push(
      animate(
        arrowPacketRef.value,
        { opacity: [0, 1, 1, 0], x: [-28, 30] },
        { duration: 0.55, delay: 1.42, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  // 7. Memory Vault UI lights up & receives the captured memory card
  if (vaultRef.value) {
    animations.push(
      animate(
        vaultRef.value,
        { opacity: [0.35, 1], scale: [0.94, 1.02, 1] },
        { duration: 0.55, delay: 1.45, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  if (vaultGlowRef.value) {
    animations.push(
      animate(
        vaultGlowRef.value,
        { opacity: [0, 0.9, 0.5] },
        { duration: 0.7, delay: 1.75, ease: 'easeOut' },
      ),
    )
  }

  if (vaultIncomingCardRef.value) {
    animations.push(
      animate(
        vaultIncomingCardRef.value,
        { opacity: [0, 1], x: [-18, 0], scale: [0.92, 1] },
        { duration: 0.45, delay: 1.85, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  // 8. Brand wordmark & progress bar
  if (wordmarkRef.value) {
    animations.push(
      animate(
        wordmarkRef.value,
        { opacity: [0, 1], y: [10, 0] },
        { duration: 0.45, delay: 0.18, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  if (progressRef.value) {
    animations.push(
      animate(
        progressRef.value,
        { scaleX: [0, 0.38, 0.74, 1] },
        { duration: 2.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  // 8b. Smoothly transition wordmark from WhatWasIT? -> Unsa Gani To? as the arrow connects
  wordmarkSwitchTimer = setTimeout(async () => {
    isBisayaWordmark.value = true
    await nextTick()
    if (brandLineRef.value) {
      animations.push(
        animate(
          brandLineRef.value,
          { opacity: [0, 1], y: [10, 0] },
          { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
        ),
      )
    }
  }, 1350)

  // 9. Smooth fade-out after vault receives the capture (~2.85s total)
  finishTimer = setTimeout(async () => {
    if (overlayRef.value) {
      const exitAnim = animate(
        overlayRef.value,
        { opacity: [1, 0], scale: [1, 1.03] },
        { duration: 0.42, ease: [0.4, 0, 0.2, 1] },
      )
      animations.push(exitAnim)
      await exitAnim.finished
    }
    emit('done')
  }, 2850)
})

onBeforeUnmount(() => {
  if (finishTimer) clearTimeout(finishTimer)
  if (wordmarkSwitchTimer) clearTimeout(wordmarkSwitchTimer)
  for (const anim of animations) {
    anim.stop?.()
  }
  animations.length = 0
})
</script>

<template>
  <div
    ref="overlayRef"
    role="status"
    aria-label="Loading WhatWasIT"
    class="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-slate-50 px-4 sm:px-6"
  >
    <!-- Soft brand ambient glow -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute h-[28rem] w-[34rem] rounded-full bg-gradient-to-tr from-brand-blue/16 via-brand-indigo/14 to-brand-purple/20 blur-3xl"
    />

    <div class="relative z-10 flex flex-col items-center">
      <!-- Visual Story Row: Phone (CP) -> Connecting Arrow -> Memory Vault UI (always single horizontal row) -->
      <div class="flex origin-center scale-[0.72] flex-row flex-nowrap items-center gap-3 sm:scale-100 sm:gap-5">
        <!-- 1. Smartphone ("CP") Mockup -->
        <div ref="phoneRef" class="relative flex items-center justify-center">
          <span
            ref="volBtnRef"
            aria-hidden="true"
            class="absolute top-14 -left-[3px] h-8 w-[4px] rounded-l-sm bg-slate-700"
          />
          <span
            ref="powerBtnRef"
            aria-hidden="true"
            class="absolute top-18 -right-[3px] h-10 w-[4px] rounded-r-sm bg-slate-700"
          />

          <div
            class="relative h-[256px] w-[148px] rounded-[28px] border-[5px] border-slate-900 bg-slate-950 p-1.5 shadow-[0_24px_55px_-16px_rgba(15,23,42,0.42)]"
          >
            <div class="relative h-full w-full overflow-hidden rounded-[20px] bg-slate-900">
              <!-- Dynamic Island -->
              <div
                class="absolute top-2 left-1/2 z-30 h-3 w-12 -translate-x-1/2 rounded-full bg-slate-950"
              />

              <!-- Phone Discovery Feed -->
              <div class="flex h-full flex-col bg-slate-900 pt-6.5">
                <div class="px-2">
                  <div class="overflow-hidden rounded-xl border border-white/10">
                    <img
                      :src="sampleCapture"
                      alt="Phone screen capture"
                      class="h-24 w-full object-cover"
                    />
                  </div>
                  <div class="mt-2 space-y-1.5 px-0.5">
                    <div class="h-2 w-20 rounded-full bg-white/80" />
                    <div class="h-1.5 w-14 rounded-full bg-indigo-300/70" />
                    <div class="mt-1.5 flex gap-1">
                      <span class="rounded bg-white/10 px-1.5 py-0.5 text-[8px] font-semibold text-white/80">
                        ₱11,490
                      </span>
                      <span class="rounded bg-indigo-500/30 px-1.5 py-0.5 text-[8px] font-semibold text-indigo-200">
                        TikTok
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- In-Screen Shutter Flash -->
              <div
                ref="screenFlashRef"
                aria-hidden="true"
                class="pointer-events-none absolute inset-0 z-25 bg-white opacity-0"
              />

              <!-- Shrunk Screenshot Preview Thumbnail -->
              <div
                ref="thumbRef"
                class="absolute bottom-2 left-2 z-20 w-[56px] overflow-hidden rounded-lg border-2 border-white bg-slate-900 opacity-0 shadow-[0_8px_20px_rgba(0,0,0,0.45)]"
              >
                <img
                  :src="sampleCapture"
                  alt="Captured screenshot thumbnail"
                  class="h-10 w-full object-cover"
                />
                <div class="flex items-center justify-center gap-0.5 bg-slate-950/90 py-0.5 text-[7px] font-bold text-indigo-300">
                  <Scan class="h-2 w-2" />
                  <span>OCR</span>
                </div>
                <div
                  ref="ocrLineRef"
                  aria-hidden="true"
                  class="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-brand-azure opacity-0 shadow-[0_0_8px_2px_rgba(59,130,246,0.9)]"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- 2. Animated Connecting Arrow (Phone -> Memory Vault) -->
        <div class="relative flex h-16 w-16 shrink-0 items-center justify-center sm:h-20 sm:w-24">
          <!-- Traveling glowing data packet -->
          <span
            ref="arrowPacketRef"
            aria-hidden="true"
            class="pointer-events-none absolute h-2.5 w-2.5 rounded-full bg-gradient-to-r from-brand-azure to-brand-purple opacity-0 shadow-[0_0_12px_3px_rgba(99,102,241,0.75)]"
          />

          <svg
            viewBox="0 0 110 40"
            fill="none"
            class="h-8 w-16 sm:h-10 sm:w-24"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="vaultArrowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#2563eb" />
                <stop offset="55%" stop-color="#6366f1" />
                <stop offset="100%" stop-color="#a855f7" />
              </linearGradient>
            </defs>
            <!-- Curved connecting path -->
            <path
              ref="arrowPathRef"
              d="M 6 26 Q 54 6 96 20"
              stroke="url(#vaultArrowGrad)"
              stroke-width="3"
              stroke-linecap="round"
            />
            <!-- Arrowhead -->
            <path
              ref="arrowHeadRef"
              d="M 88 13 L 98 20 L 89 27"
              stroke="url(#vaultArrowGrad)"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="opacity-0"
            />
          </svg>
        </div>

        <!-- 3. Memory Vault UI Card -->
        <div
          ref="vaultRef"
          class="relative w-[224px] overflow-hidden rounded-2xl border border-indigo-200/80 bg-white/95 p-3.5 opacity-35 shadow-[0_22px_50px_-18px_rgba(79,70,229,0.32)] backdrop-blur-md"
        >
          <!-- Vault active glow border -->
          <div
            ref="vaultGlowRef"
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-brand-indigo/40 opacity-0"
          />

          <!-- Vault Top Bar -->
          <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <div class="flex items-center gap-2">
              <img
                :src="mainLogo"
                alt="WhatWasIT? Vault"
                class="h-6 w-6 rounded-lg object-contain"
              />
              <div class="leading-tight">
                <p class="font-display text-xs font-extrabold text-slate-900">Memory Vault</p>
                <p class="text-[9px] font-semibold text-slate-400">Offline-First · Indexed</p>
              </div>
            </div>
            <span class="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-50 text-brand-indigo">
              <Lock class="h-3 w-3" />
            </span>
          </div>

          <!-- Mini Search Bar inside Vault -->
          <div class="mt-2.5 flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-1 text-[10px] text-slate-400">
            <Search class="h-3 w-3 text-brand-indigo" />
            <span class="truncate">"black keyboard..."</span>
          </div>

          <!-- Newly Captured Memory Slot (Animates in when arrow connects!) -->
          <div
            ref="vaultIncomingCardRef"
            class="mt-2.5 flex items-center gap-2 rounded-xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 via-white to-purple-50/70 p-2 opacity-0 shadow-2xs"
          >
            <img
              :src="sampleCapture"
              alt="Saved keyboard memory"
              class="h-10 w-12 shrink-0 rounded-lg object-cover"
            />
            <div class="min-w-0 flex-1">
              <p class="truncate text-[11px] font-bold text-slate-900">Keychron Q1 Pro</p>
              <p class="truncate text-[9px] font-semibold text-brand-indigo">Shopping · ₱11,490</p>
            </div>
            <span class="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check class="h-2.5 w-2.5" />
            </span>
          </div>

          <!-- Existing Vault Memory Placeholder Rows -->
          <div class="mt-2 space-y-1.5">
            <div class="flex items-center gap-2 rounded-lg bg-slate-50/90 px-2 py-1.5">
              <Database class="h-3 w-3 text-slate-400" />
              <div class="h-1.5 w-20 rounded-full bg-slate-200" />
              <div class="ml-auto h-1.5 w-8 rounded-full bg-indigo-100" />
            </div>
            <div class="flex items-center gap-2 rounded-lg bg-slate-50/90 px-2 py-1.5">
              <Database class="h-3 w-3 text-slate-400" />
              <div class="h-1.5 w-24 rounded-full bg-slate-200" />
              <div class="ml-auto h-1.5 w-6 rounded-full bg-purple-100" />
            </div>
          </div>
        </div>
      </div>

      <!-- Stylish Wordmark (transitions WhatWasIT? -> Unsa Gani To?) -->
      <div ref="wordmarkRef" class="mt-4 text-center sm:mt-7">
        <p
          ref="brandLineRef"
          :key="isBisayaWordmark ? 'bisaya' : 'en'"
          class="whitespace-nowrap font-display text-2xl font-extrabold tracking-[-0.03em] sm:text-3xl"
        >
          <template v-if="isBisayaWordmark">
            <span class="text-slate-900">Unsa Gani </span><span class="brand-gradient-text">To?</span>
          </template>
          <template v-else>
            <span class="text-slate-900">WhatWas</span><span class="brand-gradient-text">IT?</span>
          </template>
        </p>
        <p class="mt-1 whitespace-nowrap text-[10px] font-semibold tracking-[0.09em] text-slate-400 uppercase sm:text-xs sm:tracking-[0.14em]">
          Capture · Connect · Store in Your Vault
        </p>
      </div>

      <!-- Gradient Progress Track -->
      <div class="mt-5 h-1 w-48 overflow-hidden rounded-full bg-slate-200/80">
        <div
          ref="progressRef"
          class="h-full w-full origin-left scale-x-0 rounded-full bg-gradient-to-r from-brand-deep via-brand-azure to-brand-purple"
        />
      </div>
    </div>
  </div>
</template>
