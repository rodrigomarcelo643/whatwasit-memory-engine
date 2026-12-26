<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { animate } from 'framer-motion/dom'
import mainLogo from '@/assets/logo/main_logo.png'

const router = useRouter()

const props = withDefaults(
  defineProps<{
    href?: string
    showTagline?: boolean
  }>(),
  {
    href: '#top',
    showTagline: true,
  },
)

const wordmarkVariants = [
  { prefix: 'WhatWas', accent: 'IT', suffix: '?', spacer: false },
  { prefix: 'Unsa Gani', accent: 'To', suffix: '?', spacer: true },
]
const variantIndex = ref(0)
const wordmarkRef = ref<HTMLElement | null>(null)
let wordmarkAnim: { stop?: () => void } | null = null
let rotateTimer: ReturnType<typeof setInterval> | null = null

function handleVisibilityChange() {
  if (!document.hidden && wordmarkRef.value) {
    wordmarkAnim?.stop?.()
    wordmarkRef.value.style.opacity = '1'
    wordmarkRef.value.style.transform = 'none'
  }
}

watch(variantIndex, async () => {
  await nextTick()
  if (!wordmarkRef.value) return
  if (typeof document !== 'undefined' && document.hidden) {
    wordmarkRef.value.style.opacity = '1'
    wordmarkRef.value.style.transform = 'none'
    return
  }
  wordmarkAnim?.stop?.()
  wordmarkAnim = animate(
    wordmarkRef.value,
    { opacity: [0, 1], y: [8, 0] },
    { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
  )
})

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
  rotateTimer = setInterval(() => {
    if (!document.hidden) {
      variantIndex.value = (variantIndex.value + 1) % wordmarkVariants.length
    }
  }, 3800)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  if (rotateTimer) clearInterval(rotateTimer)
  wordmarkAnim?.stop?.()
})

function handleClick(event: MouseEvent) {
  if (props.href === '/') {
    event.preventDefault()
    router.push('/')
    return
  }
  if (!props.href.startsWith('#')) return
  event.preventDefault()
  if (props.href === '#top') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } else {
    document.querySelector(props.href)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  history.replaceState(null, '', props.href)
}
</script>

<template>
  <a
    :href="href"
    class="group inline-flex items-center gap-2.5 rounded-2xl py-1 pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-indigo/60"
    aria-label="WhatWasIT? Home"
    @click="handleClick"
  >
    <!-- Main app icon logo -->
    <div class="relative flex h-10 w-10 shrink-0 items-center justify-center sm:h-11 sm:w-11">
      <div
        class="pointer-events-none absolute inset-0.5 rounded-xl bg-gradient-to-tr from-brand-deep/30 via-brand-indigo/25 to-brand-purple/35 opacity-60 blur-md transition-opacity duration-300 group-hover:opacity-100"
      />
      <img
        :src="mainLogo"
        alt="WhatWasIT? logo"
        class="relative h-full w-full rounded-xl object-contain drop-shadow-[0_3px_8px_rgba(29,78,216,0.22)] transition-transform duration-300 group-hover:scale-105"
      />
    </div>

    <!-- Stylish logo-matched wordmark (alternates English & Bisaya smoothly without shifting nav) -->
    <div class="flex min-w-[144px] flex-col leading-none sm:min-w-[162px]">
      <span
        ref="wordmarkRef"
        :key="variantIndex"
        class="font-display inline-flex items-baseline whitespace-nowrap text-[1.3rem] font-extrabold tracking-[-0.03em] sm:text-[1.45rem]"
      >
        <span class="text-slate-900">{{ wordmarkVariants[variantIndex]?.prefix }}</span>
        <span
          class="brand-gradient-text relative inline-flex items-baseline"
          :class="wordmarkVariants[variantIndex]?.spacer ? 'ml-1.5' : 'ml-[1px]'"
        >
          {{ wordmarkVariants[variantIndex]?.accent }}<span
            class="inline-block origin-bottom-left transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110"
            >{{ wordmarkVariants[variantIndex]?.suffix }}</span
          >
        </span>
      </span>

      <span
        v-if="showTagline"
        class="mt-0.5 hidden whitespace-nowrap text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase sm:block"
      >
        Personal Memory Engine
      </span>
    </div>
  </a>
</template>
