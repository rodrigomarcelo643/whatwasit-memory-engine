<script setup lang="ts">
import { useRouter } from 'vue-router'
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

    <!-- Stylish logo-matched wordmark -->
    <div class="flex flex-col leading-none">
      <span
        class="font-display inline-flex items-baseline text-[1.35rem] font-extrabold tracking-[-0.03em] sm:text-[1.5rem]"
      >
        <span class="text-slate-900">WhatWas</span>
        <span class="brand-gradient-text relative ml-[1px] inline-flex items-baseline">
          IT<span
            class="inline-block origin-bottom-left transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110"
            >?</span
          >
        </span>
      </span>

      <span
        v-if="showTagline"
        class="mt-0.5 hidden text-[10px] font-semibold tracking-[0.14em] text-slate-500 uppercase sm:block"
      >
        Personal Memory Engine
      </span>
    </div>
  </a>
</template>
