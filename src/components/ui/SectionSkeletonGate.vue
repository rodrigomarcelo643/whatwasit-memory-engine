<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { animate } from 'framer-motion/dom'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'

export type LandingSectionSkeleton = 'capture' | 'recall' | 'collections' | 'pricing' | 'offline'

const props = withDefaults(
  defineProps<{
    sectionId: string
    variant: LandingSectionSkeleton
    delayMs?: number
  }>(),
  {
    delayMs: 360,
  },
)

const gateRef = ref<HTMLElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)
const isRevealed = ref(false)

let observer: IntersectionObserver | null = null
let timer: ReturnType<typeof setTimeout> | null = null

function triggerReveal() {
  if (isRevealed.value || timer) return
  timer = setTimeout(async () => {
    isRevealed.value = true
    observer?.disconnect()
    await nextTick()
    if (contentRef.value) {
      animate(
        contentRef.value,
        { opacity: [0, 1], y: [14, 0] },
        { duration: 0.44, ease: [0.22, 1, 0.36, 1] },
      )
    }
  }, props.delayMs)
}

onMounted(() => {
  if (!gateRef.value || typeof IntersectionObserver === 'undefined') {
    isRevealed.value = true
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        triggerReveal()
      }
    },
    { rootMargin: '0px 0px -40px 0px', threshold: 0.06 },
  )

  observer.observe(gateRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <div ref="gateRef" :id="isRevealed ? undefined : sectionId" class="scroll-mt-18">
    <!-- Scroll-Triggered Section Skeleton -->
    <section
      v-if="!isRevealed"
      role="status"
      :aria-label="`Loading ${variant} section`"
      class="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8"
    >
      <!-- Capture Section Skeleton -->
      <template v-if="variant === 'capture'">
        <div class="mx-auto flex max-w-2xl flex-col items-center text-center">
          <BaseSkeleton variant="pill" class="h-6 w-36" />
          <BaseSkeleton class="mt-4 h-9 w-3/4 rounded-2xl" />
          <BaseSkeleton class="mt-3 h-4 w-2/3 rounded-full" />
        </div>
        <div class="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="i in 6"
            :key="`cap-sk-${i}`"
            class="rounded-3xl border border-slate-200/80 bg-white p-6"
          >
            <BaseSkeleton class="h-11 w-11 rounded-2xl" />
            <BaseSkeleton class="mt-4 h-4 w-2/3 rounded-full" />
            <BaseSkeleton variant="text" :lines="2" class="mt-2.5" />
          </div>
        </div>
      </template>

      <!-- Recall Section Skeleton -->
      <template v-else-if="variant === 'recall'">
        <div class="grid items-center gap-10 lg:grid-cols-12">
          <div class="space-y-4 lg:col-span-5">
            <BaseSkeleton variant="pill" class="h-6 w-40" />
            <BaseSkeleton class="h-9 w-5/6 rounded-2xl" />
            <BaseSkeleton variant="text" :lines="3" />
            <div class="flex flex-wrap gap-2 pt-2">
              <BaseSkeleton variant="pill" class="h-8 w-36" />
              <BaseSkeleton variant="pill" class="h-8 w-44" />
              <BaseSkeleton variant="pill" class="h-8 w-32" />
            </div>
          </div>
          <div class="rounded-3xl border border-slate-200/80 bg-white p-6 lg:col-span-7">
            <BaseSkeleton class="h-12 w-full rounded-2xl" />
            <div class="mt-5 space-y-3">
              <div
                v-for="i in 3"
                :key="`rec-sk-${i}`"
                class="flex items-center gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <BaseSkeleton class="h-14 w-16 shrink-0 rounded-xl" />
                <div class="flex-1 space-y-2">
                  <BaseSkeleton class="h-4 w-2/3 rounded-full" />
                  <BaseSkeleton class="h-3 w-1/2 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>

      <!-- Collections Vault Section Skeleton -->
      <template v-else-if="variant === 'collections'">
        <div class="mx-auto flex max-w-2xl flex-col items-center text-center">
          <BaseSkeleton variant="pill" class="h-6 w-44" />
          <BaseSkeleton class="mt-4 h-9 w-3/4 rounded-2xl" />
          <div class="mt-5 flex flex-wrap justify-center gap-2">
            <BaseSkeleton v-for="i in 6" :key="`cat-sk-${i}`" variant="pill" class="h-7 w-20" />
          </div>
        </div>
        <div class="mt-10 rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <BaseSkeleton class="h-6 w-44 rounded-lg" />
            <div class="flex gap-2">
              <BaseSkeleton variant="pill" class="h-8 w-24" />
              <BaseSkeleton variant="pill" class="h-8 w-24" />
              <BaseSkeleton variant="pill" class="h-8 w-24" />
            </div>
          </div>
          <div class="mt-6 grid gap-5 sm:grid-cols-3">
            <div
              v-for="i in 3"
              :key="`col-sk-${i}`"
              class="rounded-2xl border border-slate-200/75 bg-slate-50/60 p-3.5"
            >
              <BaseSkeleton class="aspect-[16/10] w-full rounded-xl" />
              <BaseSkeleton class="mt-3 h-4 w-3/4 rounded-full" />
              <BaseSkeleton class="mt-2 h-3 w-1/2 rounded-full" />
            </div>
          </div>
        </div>
      </template>

      <!-- Pricing Section Skeleton -->
      <template v-else-if="variant === 'pricing'">
        <div class="mx-auto flex max-w-2xl flex-col items-center text-center">
          <BaseSkeleton variant="pill" class="h-6 w-44" />
          <BaseSkeleton class="mt-4 h-9 w-3/4 rounded-2xl" />
          <BaseSkeleton class="mt-3 h-4 w-2/3 rounded-full" />
          <BaseSkeleton variant="pill" class="mt-6 h-9 w-48" />
        </div>
        <div class="mt-12 grid gap-6 lg:grid-cols-3">
          <div
            v-for="i in 3"
            :key="`pr-sk-${i}`"
            class="rounded-3xl border border-slate-200/80 bg-white p-6"
          >
            <BaseSkeleton class="h-5 w-28 rounded-full" />
            <BaseSkeleton class="mt-2 h-3.5 w-3/4 rounded-full" />
            <BaseSkeleton class="mt-6 h-10 w-24 rounded-xl" />
            <BaseSkeleton variant="pill" class="mt-4 h-7 w-36" />
            <div class="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
              <BaseSkeleton v-for="j in 4" :key="`pf-${i}-${j}`" class="h-3.5 w-full rounded-full" />
            </div>
            <BaseSkeleton class="mt-7 h-10 w-full rounded-xl" />
          </div>
        </div>
      </template>

      <!-- Offline Sync & Footer Section Skeleton -->
      <template v-else>
        <div class="mx-auto flex max-w-2xl flex-col items-center text-center">
          <BaseSkeleton variant="pill" class="h-6 w-40" />
          <BaseSkeleton class="mt-4 h-9 w-3/4 rounded-2xl" />
          <BaseSkeleton class="mt-3 h-4 w-1/2 rounded-full" />
        </div>
        <div class="mt-10 rounded-3xl border border-slate-200/80 bg-white p-6">
          <div v-for="i in 5" :key="`off-sk-${i}`" class="flex items-center justify-between border-b border-slate-100 py-3.5 last:border-b-0">
            <BaseSkeleton class="h-4 w-44 rounded-full" />
            <div class="flex gap-8">
              <BaseSkeleton variant="pill" class="h-5 w-14" />
              <BaseSkeleton variant="pill" class="h-5 w-14" />
            </div>
          </div>
        </div>
      </template>
    </section>

    <!-- Real Section Content -->
    <div v-else ref="contentRef">
      <slot />
    </div>
  </div>
</template>
