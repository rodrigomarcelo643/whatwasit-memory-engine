<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { animate } from 'framer-motion/dom'
import {
  FileText,
  Image as ImageIcon,
  Link2,
  Network,
  Receipt,
  Search,
} from 'lucide-vue-next'
import { useScrollReveal } from '@/composables/useScrollReveal'
import keyboardImg from '@/assets/samples/capture-keyboard.jpg'
import ramenImg from '@/assets/samples/capture-ramen.jpg'
import tutorialImg from '@/assets/samples/capture-tutorial.jpg'
import sneakersImg from '@/assets/samples/capture-sneakers.jpg'

const sectionRef = ref<HTMLElement | null>(null)
const resultCardRef = ref<HTMLElement | null>(null)
useScrollReveal(sectionRef, { staggerStep: 0.08 })

interface DemoQuery {
  query: string
  image: string
  resultTitle: string
  category: string
  savedAgo: string
  matchReason: string
  snippet: string
}

const demoQueries: DemoQuery[] = [
  {
    query: 'That black keyboard I saw last week',
    image: keyboardImg,
    resultTitle: 'Keychron Q1 Pro Matte Black',
    category: 'Shopping',
    savedAgo: 'Saved 6 days ago',
    matchReason: 'Matched OCR + date + tags',
    snippet: 'Screenshot from TikTok · "₱11,490 wireless mechanical · low-profile switches"',
  },
  {
    query: 'The restaurant my friend recommended',
    image: ramenImg,
    resultTitle: 'Ramen Nagi — Westgate',
    category: 'Food',
    savedAgo: 'Saved 12 days ago',
    matchReason: 'Matched personal note + category',
    snippet: 'Note: "Alex said try the Black King broth on weekends"',
  },
  {
    query: 'The screenshot about React Native',
    image: tutorialImg,
    resultTitle: 'React Native Reanimated Guide',
    category: 'Learning',
    savedAgo: 'Saved 3 weeks ago',
    matchReason: 'Matched OCR text + screenshot',
    snippet: 'OCR: "useSharedValue · withSpring · layout animations guide"',
  },
  {
    query: 'The shoes I wanted to buy',
    image: sneakersImg,
    resultTitle: 'New Balance 9060 Sea Salt',
    category: 'Shopping',
    savedAgo: 'Saved 4 days ago',
    matchReason: 'Matched store photo + price tag',
    snippet: 'In-store photo · "₱8,495 · Size US 9.5 available online"',
  },
]

const activeIndex = ref(0)
const activeDemo = computed(() => demoQueries[activeIndex.value] ?? demoQueries[0]!)

watch(activeIndex, () => {
  if (!resultCardRef.value) return
  animate(
    resultCardRef.value,
    { opacity: [0.45, 1], y: [10, 0], scale: [0.985, 1] },
    { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  )
})

const connectedItems = [
  { icon: ImageIcon, label: 'Laptop Screenshot', detail: 'Spec sheet from YouTube review', tag: 'OCR' },
  { icon: Link2, label: 'Product Link', detail: 'Official store configuration page', tag: 'URL' },
  { icon: Receipt, label: 'Store Price', detail: 'Mall display photo · ₱72,990', tag: 'Price' },
  { icon: FileText, label: 'Personal Note', detail: '"Wait for back-to-school promo"', tag: 'Note' },
]
</script>

<template>
  <section
    id="recall"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden border-t border-slate-200/70 bg-slate-50 py-22 sm:py-28"
  >
    <!-- Parallax ambient halo -->
    <div
      data-parallax="fast"
      aria-hidden="true"
      class="pointer-events-none absolute -bottom-24 -left-24 -z-0 h-96 w-96 rounded-full bg-gradient-to-tr from-brand-indigo/12 via-brand-purple/10 to-transparent blur-3xl"
    />

    <div class="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Section Header -->
      <div data-reveal class="max-w-2xl">
        <p class="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-brand-indigo uppercase">
          <Search class="h-3.5 w-3.5" />
          Recall & Connections
        </p>
        <h2 class="font-display mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Search using imperfect memories, not exact keywords.
        </h2>
        <p class="mt-3 text-base leading-relaxed text-slate-600">
          Forget exact product names or folder paths. WHATWASIT combines notes, OCR text, tags,
          dates, and optional AI semantic search — and links related saves automatically.
        </p>
      </div>

      <div class="mt-12 grid items-start gap-8 lg:grid-cols-12">
        <!-- Left: Search by What You Remember Interactive Demo (Parallax Wrapper + Fade Card) -->
        <div data-parallax="slow" class="lg:col-span-7">
          <div
            data-reveal-left
            class="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_18px_45px_-24px_rgba(15,23,42,0.16)] sm:p-7"
          >
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-lg font-bold text-slate-900">
              Search by What You Remember
            </h3>
            <span class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep">
              Live Demo
            </span>
          </div>
          <p class="mt-1 text-sm text-slate-500">
            Tap any fuzzy description to recall the exact visual save:
          </p>

          <div class="mt-4 flex flex-wrap gap-2">
            <button
              v-for="(item, idx) in demoQueries"
              :key="item.query"
              type="button"
              class="cursor-pointer rounded-xl border px-3 py-1.5 text-left text-xs font-semibold transition-all duration-200"
              :class="
                activeIndex === idx
                  ? 'border-brand-indigo/45 bg-gradient-to-r from-brand-deep/10 via-brand-blue/10 to-brand-purple/12 text-brand-deep shadow-2xs'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900'
              "
              @click="activeIndex = idx"
            >
              "{{ item.query }}"
            </button>
          </div>

          <!-- Matched Visual Memory Result Card -->
          <div
            ref="resultCardRef"
            class="mt-6 grid gap-4 overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/55 via-white to-purple-50/40 p-4 sm:grid-cols-[150px_1fr] sm:items-center sm:p-5"
          >
            <div class="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100">
              <img
                :src="activeDemo.image"
                :alt="activeDemo.resultTitle"
                class="aspect-[16/10] w-full object-cover sm:aspect-square"
              />
            </div>

            <div class="min-w-0">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span
                  class="rounded-full bg-indigo-100/90 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep"
                >
                  {{ activeDemo.category }}
                </span>
                <span class="text-xs font-medium text-slate-500">{{ activeDemo.savedAgo }}</span>
              </div>

              <h4 class="font-display mt-2.5 text-lg font-bold text-slate-950">
                {{ activeDemo.resultTitle }}
              </h4>
              <p class="mt-1 text-sm text-slate-600">{{ activeDemo.snippet }}</p>

              <div class="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-indigo">
                <Search class="h-3.5 w-3.5" />
                <span>{{ activeDemo.matchReason }}</span>
              </div>
            </div>
          </div>
          </div>
        </div>

        <!-- Right: Memory Connections Thread (Parallax Wrapper + Fade Card) -->
        <div data-parallax="reverse-slow" class="lg:col-span-5">
          <div
            data-reveal-right
            class="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_18px_45px_-24px_rgba(15,23,42,0.16)] sm:p-7"
          >
          <div>
            <div class="inline-flex items-center gap-2 text-brand-indigo">
              <Network class="h-5 w-5" />
              <span class="text-xs font-bold tracking-wider uppercase">Memory Connections</span>
            </div>
            <h3 class="font-display mt-2 text-lg font-bold text-slate-900">
              Laptop Research — Auto-Connected
            </h3>
            <p class="mt-1 text-sm text-slate-600">
              Four separate saves captured across different days automatically linked into one
              research thread.
            </p>

            <!-- Connected timeline vertical line -->
            <ul class="relative mt-5 space-y-3 before:absolute before:top-4 before:bottom-4 before:left-[18px] before:w-[2px] before:bg-gradient-to-b before:from-brand-blue/40 before:via-brand-indigo/35 before:to-brand-purple/40">
              <li
                v-for="node in connectedItems"
                :key="node.label"
                data-reveal
                class="relative flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/75 p-3 transition-colors hover:border-brand-indigo/35 hover:bg-white"
              >
                <div
                  class="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-indigo shadow-2xs ring-1 ring-slate-200/80"
                >
                  <component :is="node.icon" class="h-4 w-4" />
                </div>
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-bold text-slate-900">{{ node.label }}</p>
                  <p class="truncate text-xs text-slate-500">{{ node.detail }}</p>
                </div>
                <span class="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200/80">
                  {{ node.tag }}
                </span>
              </li>
            </ul>
          </div>

          <p class="mt-5 text-xs font-medium text-slate-500">
            Accept, dismiss, or manually link related memories anytime.
          </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
