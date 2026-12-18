<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import { ArrowLeft, ArrowRight, Check, Lightbulb, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useVaultTour } from '@/composables/useVaultTour'

const router = useRouter()
const {
  isTourActive,
  currentIndex,
  currentStep,
  totalSteps,
  isFirstStep,
  isLastStep,
  nextStep,
  prevStep,
  endTour,
} = useVaultTour()

interface HighlightRect {
  top: number
  left: number
  width: number
  height: number
}

const targetRect = ref<HighlightRect | null>(null)
const tooltipRef = ref<HTMLElement | null>(null)
const isLocating = ref(false)

let locateAttempts = 0
let locateTimer: ReturnType<typeof setTimeout> | null = null
let rafId: number | null = null

const PADDING = 8

function measureTarget() {
  if (!isTourActive.value || !currentStep.value) {
    targetRect.value = null
    return false
  }

  const el = document.querySelector<HTMLElement>(currentStep.value.target)
  if (!el) return false

  const rect = el.getBoundingClientRect()
  const vw = window.innerWidth
  if (rect.width === 0 && rect.height === 0) return false
  // Wait until the element is fully inside the horizontal viewport (e.g. mobile drawer finished sliding in)
  if (rect.left < -2 || rect.right > vw + 2) return false

  const clampedLeft = Math.max(8, rect.left - PADDING)
  const maxWidth = vw - clampedLeft - 8

  targetRect.value = {
    top: Math.max(8, rect.top - PADDING),
    left: clampedLeft,
    width: Math.min(rect.width + PADDING * 2, maxWidth),
    height: rect.height + PADDING * 2,
  }
  return true
}

function locateAndHighlight() {
  if (locateTimer) clearTimeout(locateTimer)
  if (!isTourActive.value || !currentStep.value) {
    targetRect.value = null
    return
  }

  isLocating.value = true
  locateAttempts = 0

  const tryFind = () => {
    const step = currentStep.value
    if (!isTourActive.value || !step) return

    const el = document.querySelector<HTMLElement>(step.target)
    if (el) {
      const rect = el.getBoundingClientRect()
      // Require element to be fully inside horizontal viewport (drawer slide-in complete)
      const isFullyOnScreenX = rect.left >= -2 && rect.right <= window.innerWidth + 2
      if (rect.width > 0 && rect.height > 0 && isFullyOnScreenX) {
        // Smoothly scroll target into comfortable view (leave bottom room on mobile for docked card)
        const bottomBuffer = window.innerWidth < 640 ? 270 : 140
        const inView = rect.top >= 72 && rect.bottom <= window.innerHeight - bottomBuffer
        if (!inView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
          locateTimer = setTimeout(() => {
            measureTarget()
            isLocating.value = false
            animateTooltipIn()
          }, 340)
        } else {
          measureTarget()
          isLocating.value = false
          animateTooltipIn()
        }
        return
      }
    }

    locateAttempts += 1
    if (locateAttempts < 24) {
      locateTimer = setTimeout(tryFind, 120)
    } else {
      // Fallback: show centered card if element is hidden on small screen
      targetRect.value = null
      isLocating.value = false
      animateTooltipIn()
    }
  }

  tryFind()
}

async function animateTooltipIn() {
  await nextTick()
  if (tooltipRef.value) {
    animate(
      tooltipRef.value,
      { opacity: [0, 1], scale: [0.95, 1], y: [8, 0] },
      { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
    )
  }
}

// Compute smart tooltip position near the spotlight without overflowing the viewport
const tooltipStyle = computed(() => {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800

  // Mobile (< 640px): dock cleanly at bottom (or top if spotlight is near bottom) so it's always responsive & readable
  if (vw < 640) {
    const spotNearBottom = targetRect.value && targetRect.value.top > vh * 0.55
    return spotNearBottom
      ? { top: '12px', left: '12px', right: '12px', width: 'auto' }
      : { bottom: '12px', left: '12px', right: '12px', width: 'auto' }
  }

  const cardWidth = Math.min(360, vw - 24)
  const estHeight = 250

  if (!targetRect.value) {
    return {
      top: `${Math.max(24, (vh - estHeight) / 2)}px`,
      left: `${Math.max(12, (vw - cardWidth) / 2)}px`,
      width: `${cardWidth}px`,
    }
  }

  const r = targetRect.value
  const spaceBelow = vh - (r.top + r.height)
  const spaceAbove = r.top
  const spaceRight = vw - (r.left + r.width)
  const spaceLeft = r.left

  let top = 16
  let left = 16

  if (spaceRight >= cardWidth + 24 && r.left < 300) {
    // Sidebar elements: prefer cleanly to the right of the sidebar
    top = r.top + r.height / 2 - estHeight / 2
    left = r.left + r.width + 18
  } else if (spaceBelow >= estHeight + 20) {
    top = r.top + r.height + 16
    left = r.left + r.width / 2 - cardWidth / 2
  } else if (spaceAbove >= estHeight + 20) {
    top = r.top - estHeight - 16
    left = r.left + r.width / 2 - cardWidth / 2
  } else if (spaceRight >= cardWidth + 24) {
    top = r.top + r.height / 2 - estHeight / 2
    left = r.left + r.width + 18
  } else if (spaceLeft >= cardWidth + 24) {
    top = r.top + r.height / 2 - estHeight / 2
    left = r.left - cardWidth - 18
  } else {
    top = Math.max(16, vh - estHeight - 20)
    left = (vw - cardWidth) / 2
  }

  left = Math.max(12, Math.min(left, vw - cardWidth - 12))
  top = Math.max(12, Math.min(top, vh - estHeight - 12))

  return {
    top: `${top}px`,
    left: `${left}px`,
    width: `${cardWidth}px`,
  }
})

const progressPercent = computed(() =>
  totalSteps.value > 0 ? Math.round(((currentIndex.value + 1) / totalSteps.value) * 100) : 0,
)

function handleViewportUpdate() {
  if (!isTourActive.value) return
  if (rafId) cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(() => {
    measureTarget()
  })
}

function handleKeydown(e: KeyboardEvent) {
  if (!isTourActive.value) return
  if (e.key === 'Escape') {
    endTour()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    nextStep(router)
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    prevStep(router)
  }
}

watch([isTourActive, currentIndex], () => {
  if (isTourActive.value) {
    locateAndHighlight()
  } else {
    targetRect.value = null
  }
})

onMounted(() => {
  window.addEventListener('resize', handleViewportUpdate)
  window.addEventListener('scroll', handleViewportUpdate, true)
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  if (locateTimer) clearTimeout(locateTimer)
  if (rafId) cancelAnimationFrame(rafId)
  window.removeEventListener('resize', handleViewportUpdate)
  window.removeEventListener('scroll', handleViewportUpdate, true)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isTourActive && currentStep"
      class="fixed inset-0 z-[120]"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Vault Walkthrough"
    >
      <!-- SVG Spotlight Cutout Backdrop (bright hole directly over highlighted UI!) -->
      <svg
        class="pointer-events-auto fixed inset-0 h-full w-full transition-all duration-300"
        @click="endTour"
      >
        <defs>
          <mask id="vault-tour-spotlight-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              v-if="targetRect"
              :x="targetRect.left"
              :y="targetRect.top"
              :width="targetRect.width"
              :height="targetRect.height"
              rx="18"
              ry="18"
              fill="black"
              class="transition-all duration-300 ease-out"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(15, 23, 42, 0.58)"
          mask="url(#vault-tour-spotlight-mask)"
        />
      </svg>

      <!-- Game-Style Pulsing Highlight Ring + Corner Reticles Around Target Element -->
      <div
        v-if="targetRect"
        aria-hidden="true"
        class="pointer-events-none fixed rounded-[18px] ring-2 ring-brand-azure shadow-[0_0_0_4px_rgba(99,102,241,0.22),0_0_28px_rgba(99,102,241,0.45)] transition-all duration-300 ease-out"
        :style="{
          top: `${targetRect.top}px`,
          left: `${targetRect.left}px`,
          width: `${targetRect.width}px`,
          height: `${targetRect.height}px`,
        }"
      >
        <!-- Animated Outer Pulse -->
        <span
          class="absolute -inset-1.5 animate-pulse rounded-[22px] border-2 border-brand-purple/50"
        />
        <!-- Crisp Game Reticle Corner Accents -->
        <span class="absolute -top-1 -left-1 h-3.5 w-3.5 rounded-tl-lg border-t-[3px] border-l-[3px] border-white" />
        <span class="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-tr-lg border-t-[3px] border-r-[3px] border-white" />
        <span class="absolute -bottom-1 -left-1 h-3.5 w-3.5 rounded-bl-lg border-b-[3px] border-l-[3px] border-white" />
        <span class="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-br-lg border-b-[3px] border-r-[3px] border-white" />
      </div>

      <!-- Interactive Game Quest Coach Popover (Bottom-Sheet Fitted on Mobile, Anchored Card on Desktop) -->
      <div
        ref="tooltipRef"
        class="fixed z-20 max-h-[56vh] overflow-y-auto rounded-2xl border border-indigo-200/90 bg-white shadow-[0_28px_70px_-16px_rgba(15,23,42,0.45)] transition-all duration-300 ease-out sm:max-h-none sm:overflow-hidden sm:rounded-3xl"
        :style="tooltipStyle"
      >
        <!-- Top Brand Progress Track -->
        <div class="h-1.5 w-full bg-slate-100">
          <div
            class="h-full bg-gradient-to-r from-brand-deep via-brand-azure to-brand-purple transition-all duration-300"
            :style="{ width: `${progressPercent}%` }"
          />
        </div>

        <div class="p-4 sm:p-5">
          <!-- Quest Step Header -->
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-deep to-brand-purple text-white shadow-sm"
              >
                <component :is="currentStep.icon" class="h-4.5 w-4.5" />
              </span>
              <div>
                <span class="block text-[10px] font-extrabold tracking-wider text-brand-indigo uppercase">
                  {{ currentStep.badge }}
                </span>
                <h3 class="font-display text-base font-extrabold text-slate-950">
                  {{ currentStep.title }}
                </h3>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close tutorial"
              class="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              @click="endTour"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <!-- Clear Step Instruction -->
          <p class="mt-3 text-xs leading-relaxed text-slate-600">
            {{ currentStep.description }}
          </p>

          <!-- Highlighted Action Tip -->
          <div class="mt-3 flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-[11px] font-semibold text-brand-deep">
            <Lightbulb class="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-indigo" />
            <span>{{ currentStep.tip }}</span>
          </div>

          <!-- Step Dots + Controls -->
          <div class="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
            <button
              type="button"
              class="cursor-pointer text-[11px] font-semibold text-slate-400 transition-colors hover:text-slate-700"
              @click="endTour"
            >
              Skip ({{ currentIndex + 1 }}/{{ totalSteps }})
            </button>

            <div class="flex items-center gap-1.5">
              <BaseButton
                v-if="!isFirstStep"
                variant="secondary"
                size="sm"
                @click="prevStep(router)"
              >
                <ArrowLeft class="h-3.5 w-3.5" />
                <span>Back</span>
              </BaseButton>

              <BaseButton
                variant="primary"
                size="sm"
                sheen
                @click="nextStep(router)"
              >
                <Check v-if="isLastStep" class="relative h-3.5 w-3.5" />
                <span class="relative">{{ isLastStep ? 'Done' : 'Next' }}</span>
                <ArrowRight v-if="!isLastStep" class="relative h-3.5 w-3.5" />
              </BaseButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
