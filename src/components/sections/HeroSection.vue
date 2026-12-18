<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { animate, stagger } from 'framer-motion/dom'
import {
  ArrowRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  Scan,
  Tag,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'

import fitnessImg from '@/assets/samples/capture-fitness.jpg'
import keyboardImg from '@/assets/samples/capture-keyboard.jpg'
import ojtImg from '@/assets/samples/capture-ojt.jpg'
import ramenImg from '@/assets/samples/capture-ramen.jpg'
import sneakersImg from '@/assets/samples/capture-sneakers.jpg'
import tutorialImg from '@/assets/samples/capture-tutorial.jpg'

const emit = defineEmits<{
  (e: 'sign-up'): void
}>()

interface CaptureSlide {
  id: string
  image: string
  imageAlt: string
  category: string
  categoryTone: string
  savedDate: string
  highlightBadge: string
  title: string
  subtitle: string
  description: string
  source: string
  tags: string[]
}

const slides: CaptureSlide[] = [
  {
    id: 'keyboard',
    image: keyboardImg,
    imageAlt: 'Matte black wireless mechanical keyboard capture',
    category: 'Shopping',
    categoryTone: 'bg-blue-50 text-brand-deep',
    savedDate: '6d ago',
    highlightBadge: 'OCR Match · ₱11,490',
    title: 'Keychron Q1 Pro Matte Black',
    subtitle: 'TikTok Screenshot · Desk Setup Find',
    description:
      'Captured from a short desk tour video. OCR extracted the model name, wireless QMK/VIA specs, and price automatically.',
    source: 'TikTok',
    tags: ['OCR Text', 'Keyboard', 'Wishlist', '₱11,490'],
  },
  {
    id: 'ramen',
    image: ramenImg,
    imageAlt: 'Steaming bowl of Japanese black garlic ramen',
    category: 'Food',
    categoryTone: 'bg-amber-50 text-amber-700',
    savedDate: '12d ago',
    highlightBadge: 'Friend Recommendation',
    title: 'Ramen Nagi — Westgate',
    subtitle: 'Camera Photo + Personal Note',
    description:
      'Saved with Alex’s note: "Order the Black King broth with extra chashu and go before 7 PM to skip the line."',
    source: 'Camera',
    tags: ['Places', 'Westgate', 'Dinner', 'Voice Note'],
  },
  {
    id: 'tutorial',
    image: tutorialImg,
    imageAlt: 'React Native code editor and live mobile preview',
    category: 'Learning',
    categoryTone: 'bg-violet-50 text-violet-700',
    savedDate: '3w ago',
    highlightBadge: 'OCR Code Indexed',
    title: 'React Native Reanimated Guide',
    subtitle: 'Tutorial Screenshot · Learning Resources',
    description:
      'Screenshotted mid-tutorial and indexed by OCR so you can pull up the exact spring transition snippet weeks later.',
    source: 'Screenshot',
    tags: ['React Native', 'TypeScript', 'Animations', 'Tutorial'],
  },
  {
    id: 'ojt',
    image: ojtImg,
    imageAlt: 'Intern daily time record notebook and laptop on bright desk',
    category: 'OJT Tracker',
    categoryTone: 'bg-emerald-50 text-emerald-700',
    savedDate: 'Today',
    highlightBadge: 'Logged · 8 hrs (144/486)',
    title: 'OJT Hours Log — Week 4',
    subtitle: 'DTR Photo + Hours Logged',
    description:
      'Snapped your signed Daily Time Record right at your desk with hours logged offline so you never lose track of internship progress.',
    source: 'Camera',
    tags: ['OJT', '8 hrs', 'DTR', 'Internship'],
  },
  {
    id: 'fitness',
    image: fitnessImg,
    imageAlt: 'Smartwatch showing 5.2 km run timer beside running shoes and bottle',
    category: 'Fitness',
    categoryTone: 'bg-rose-50 text-rose-700',
    savedDate: '2d ago',
    highlightBadge: 'Run Log · 5.2 km · 26:18',
    title: 'Morning 5.2 km Tempo Run',
    subtitle: 'Watch Photo · Personal Best Log',
    description:
      'Captured your post-run smartwatch summary and pace metric in a custom Fitness space — recall your best runs anytime.',
    source: 'Gallery',
    tags: ['Fitness', '5.2 km', 'Running', 'PR'],
  },
  {
    id: 'sneakers',
    image: sneakersImg,
    imageAlt: 'Cream and off-white athletic sneaker on boutique shelf',
    category: 'Shopping',
    categoryTone: 'bg-indigo-50 text-brand-indigo',
    savedDate: '4d ago',
    highlightBadge: 'Store Price · ₱8,495',
    title: 'New Balance 9060 Sea Salt',
    subtitle: 'In-Store Photo · Things I Want to Buy',
    description:
      'Snapped in a physical boutique to remember the colorway, size US 9.5 availability, and shelf price offline.',
    source: 'Gallery',
    tags: ['Sneakers', 'In-Store', '₱8,495', 'Shopping'],
  },
]

const activeIndex = ref(0)
const isPaused = ref(false)
const heroRootRef = ref<HTMLElement | null>(null)
const cardRefs = ref<Array<HTMLElement | null>>([])

const rotatingPhrases = [
  'screenshots',
  'OJT hours',
  'store finds',
  'food spots',
  'tutorials',
  'workouts',
  'quick ideas',
]
const phraseIndex = ref(0)
const phraseRef = ref<HTMLElement | null>(null)

const brandTitles = [
  { text: 'WhatWasIT?', lang: 'EN' },
  { text: 'Unsa Gani To?', lang: 'Bisaya' },
]
const brandTitleIndex = ref(0)
const brandTitleRef = ref<HTMLElement | null>(null)

const runningAnimations: Array<{ stop?: () => void }> = []
const cardAnimations = new Map<number, { stop?: () => void }>()
let phraseAnimation: { stop?: () => void } | null = null
let brandAnimation: { stop?: () => void } | null = null
let autoTimer: ReturnType<typeof setInterval> | null = null
let phraseTimer: ReturnType<typeof setInterval> | null = null
let brandTimer: ReturnType<typeof setInterval> | null = null

function getOffset(index: number): number {
  const total = slides.length
  const diff = (index - activeIndex.value + total) % total
  if (diff === 0) return 0
  if (diff === 1) return 1
  if (diff === total - 1) return -1
  return 2
}

function goTo(index: number) {
  const total = slides.length
  activeIndex.value = ((index % total) + total) % total
}

function nextSlide() {
  goTo(activeIndex.value + 1)
}

function prevSlide() {
  goTo(activeIndex.value - 1)
}

function animateCarousel(immediate = false) {
  const isCompact = typeof window !== 'undefined' && window.innerWidth < 768
  const spreadX = isCompact ? 240 : 370

  cardRefs.value.forEach((el, index) => {
    if (!el) return
    const offset = getOffset(index)

    const target =
      offset === 0
        ? { x: 0, scale: 1, opacity: 1 }
        : offset === -1
          ? { x: -spreadX, scale: 0.87, opacity: 0.5 }
          : offset === 1
            ? { x: spreadX, scale: 0.87, opacity: 0.5 }
            : { x: 0, scale: 0.74, opacity: 0 }

    el.style.zIndex = offset === 0 ? '30' : offset === -1 || offset === 1 ? '20' : '10'
    el.style.pointerEvents = offset === 2 ? 'none' : 'auto'

    cardAnimations.get(index)?.stop?.()
    const anim = animate(el, target, {
      duration: immediate ? 0 : 0.55,
      ease: [0.22, 1, 0.36, 1],
    })
    cardAnimations.set(index, anim)
  })
}

function restoreHeroVisibility() {
  // Ensure intro elements, rotating phrase, and carousel cards never stay stuck at opacity: 0 after tab switch
  if (heroRootRef.value) {
    heroRootRef.value.querySelectorAll<HTMLElement>('[data-hero-intro]').forEach((el) => {
      el.style.opacity = '1'
      el.style.transform = 'none'
    })
  }
  if (phraseRef.value) {
    phraseAnimation?.stop?.()
    phraseRef.value.style.opacity = '1'
    phraseRef.value.style.transform = 'none'
  }
  if (brandTitleRef.value) {
    brandAnimation?.stop?.()
    brandTitleRef.value.style.opacity = '1'
    brandTitleRef.value.style.transform = 'none'
  }
  animateCarousel(true)
}

function handleVisibilityChange() {
  if (!document.hidden) {
    restoreHeroVisibility()
  }
}

watch(activeIndex, () => {
  if (typeof document !== 'undefined' && document.hidden) return
  animateCarousel(false)
})

watch(phraseIndex, async () => {
  await nextTick()
  if (!phraseRef.value) return
  if (typeof document !== 'undefined' && document.hidden) {
    phraseRef.value.style.opacity = '1'
    phraseRef.value.style.transform = 'none'
    return
  }
  phraseAnimation?.stop?.()
  phraseAnimation = animate(
    phraseRef.value,
    { opacity: [0, 1], y: [14, 0] },
    { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
  )
})

watch(brandTitleIndex, async () => {
  await nextTick()
  if (!brandTitleRef.value) return
  if (typeof document !== 'undefined' && document.hidden) {
    brandTitleRef.value.style.opacity = '1'
    brandTitleRef.value.style.transform = 'none'
    return
  }
  brandAnimation?.stop?.()
  brandAnimation = animate(
    brandTitleRef.value,
    { opacity: [0, 1], y: [14, 0] },
    { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  )
})

function toggleBrandTitle() {
  brandTitleIndex.value = (brandTitleIndex.value + 1) % brandTitles.length
}

function handleResize() {
  animateCarousel(true)
}

onMounted(async () => {
  await nextTick()
  animateCarousel(true)

  if (heroRootRef.value && !document.hidden) {
    const introEls = heroRootRef.value.querySelectorAll('[data-hero-intro]')
    if (introEls.length > 0) {
      runningAnimations.push(
        animate(
          introEls,
          { opacity: [0, 1], y: [20, 0] },
          {
            duration: 0.65,
            delay: stagger(0.08),
            ease: [0.22, 1, 0.36, 1],
          },
        ),
      )
    }
  }

  window.addEventListener('resize', handleResize)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  autoTimer = setInterval(() => {
    if (!isPaused.value && !document.hidden) {
      nextSlide()
    }
  }, 5200)

  phraseTimer = setInterval(() => {
    if (!document.hidden) {
      phraseIndex.value = (phraseIndex.value + 1) % rotatingPhrases.length
    }
  }, 2600)

  brandTimer = setInterval(() => {
    if (!document.hidden) {
      brandTitleIndex.value = (brandTitleIndex.value + 1) % brandTitles.length
    }
  }, 3800)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  if (autoTimer) clearInterval(autoTimer)
  if (phraseTimer) clearInterval(phraseTimer)
  if (brandTimer) clearInterval(brandTimer)
  phraseAnimation?.stop?.()
  brandAnimation?.stop?.()
  for (const anim of cardAnimations.values()) {
    anim.stop?.()
  }
  cardAnimations.clear()
  for (const anim of runningAnimations) {
    anim.stop?.()
  }
  runningAnimations.length = 0
})
</script>

<template>
  <section
    ref="heroRootRef"
    class="relative overflow-hidden pt-12 pb-20 sm:pt-16 sm:pb-24"
  >
    <!-- Soft brand glow behind center stage -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute top-28 left-1/2 -z-10 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-brand-blue/14 via-brand-indigo/14 to-brand-purple/16 blur-3xl"
    />

    <!-- Engaging Dynamic Hero Headline -->
    <div class="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
      <h1
        data-hero-intro
        class="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl lg:text-[2.5rem] lg:leading-[1.12]"
      >
        Save
        <span
          ref="phraseRef"
          :key="phraseIndex"
          class="relative inline-block px-1 text-brand-deep"
        >
          {{ rotatingPhrases[phraseIndex] }}
          <span
            aria-hidden="true"
            class="absolute right-1 -bottom-0.5 left-1 h-[3px] rounded-full bg-gradient-to-r from-brand-blue/60 via-brand-indigo/60 to-brand-purple/60"
          />
        </span>.
        Ask
        <button
          type="button"
          title="Switch between English & Bisaya"
          class="inline-flex cursor-pointer items-baseline gap-1.5 align-baseline focus:outline-none"
          @click="toggleBrandTitle"
        >
          <span
            ref="brandTitleRef"
            :key="brandTitleIndex"
            class="brand-gradient-text inline-block"
          >
            {{ brandTitles[brandTitleIndex]?.text }}
          </span>
        </button>
      </h1>
      <p
        data-hero-intro
        class="mt-3 text-sm font-medium text-slate-500 sm:text-base"
      >
        Your personal memory engine — save now, find it whenever you need it.
      </p>
    </div>

    <!-- Center-Focused Parallel Coverflow Carousel Stage -->
    <div
      class="relative mx-auto mt-8 max-w-7xl px-4 sm:mt-10 sm:px-6 lg:px-8"
      @mouseenter="isPaused = true"
      @mouseleave="isPaused = false"
    >
      <!-- Left & Right soft fade masks so flanking cards melt cleanly into background -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-y-0 left-0 z-35 hidden w-24 bg-gradient-to-r from-slate-50 via-slate-50/80 to-transparent sm:block lg:w-40"
      />
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-y-0 right-0 z-35 hidden w-24 bg-gradient-to-l from-slate-50 via-slate-50/80 to-transparent sm:block lg:w-40"
      />

      <!-- Stage container -->
      <div class="relative mx-auto flex h-[470px] w-full items-center justify-center sm:h-[495px]">
        <article
          v-for="(slide, index) in slides"
          :key="slide.id"
          :ref="(el) => (cardRefs[index] = el as HTMLElement | null)"
          class="absolute w-full max-w-[340px] cursor-pointer select-none rounded-3xl border bg-white p-4.5 transition-shadow duration-300 sm:max-w-[440px] sm:p-5"
          :class="
            activeIndex === index
              ? 'border-brand-indigo/45 shadow-[0_24px_60px_-18px_rgba(79,70,229,0.32),0_0_0_1px_rgba(99,102,241,0.16)]'
              : 'border-slate-200/90 shadow-md'
          "
          @click="goTo(index)"
        >
          <!-- Card Top Meta Row (Category + Date on left, Highlight Badge on right) -->
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span
                class="inline-flex items-center rounded-lg px-2.5 py-0.5 text-xs font-bold"
                :class="slide.categoryTone"
              >
                {{ slide.category }}
              </span>
              <span class="text-xs font-medium text-slate-400">{{ slide.savedDate }}</span>
            </div>

            <span
              class="inline-flex items-center gap-1 rounded-lg border border-amber-200/90 bg-amber-50/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"
            >
              <Tag class="h-3 w-3 text-amber-600" />
              {{ slide.highlightBadge }}
            </span>
          </div>

          <!-- Sample Capture Image Display -->
          <div class="relative mt-3.5 overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-100">
            <img
              :src="slide.image"
              :alt="slide.imageAlt"
              class="aspect-[16/9] w-full object-cover transition-transform duration-500"
              :class="activeIndex === index ? 'scale-[1.01]' : 'scale-100'"
            />
            <div
              class="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
            >
              <Scan v-if="slide.source === 'TikTok' || slide.source === 'Screenshot'" class="h-3 w-3 text-indigo-300" />
              <MapPin v-else-if="slide.source === 'Camera'" class="h-3 w-3 text-amber-300" />
              <Camera v-else class="h-3 w-3 text-purple-300" />
              <span>Captured from {{ slide.source }}</span>
            </div>
          </div>

          <!-- Card Title, Subtitle & Description -->
          <div class="mt-4">
            <h3 class="font-display text-xl font-extrabold tracking-tight text-slate-950">
              {{ slide.title }}
            </h3>
            <p class="mt-0.5 text-xs font-semibold text-brand-blue">
              {{ slide.subtitle }}
            </p>
            <p class="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {{ slide.description }}
            </p>
          </div>

          <!-- Tag Pills -->
          <div class="mt-3.5 flex flex-wrap gap-1.5">
            <span
              v-for="tag in slide.tags"
              :key="tag"
              class="rounded-lg border border-slate-200/90 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
            >
              {{ tag }}
            </span>
          </div>

          <!-- Card Footer Action -->
          <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
            <button
              type="button"
              class="group inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-brand-deep transition-colors hover:text-brand-purple sm:text-sm"
              @click.stop="emit('sign-up')"
            >
              <span>Open Memory</span>
              <ArrowRight class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>

            <BaseButton
              variant="icon"
              size="sm"
              aria-label="Inspect captured memory"
              @click.stop="emit('sign-up')"
            >
              <ExternalLink class="h-3.5 w-3.5" />
            </BaseButton>
          </div>
        </article>
      </div>

      <!-- Carousel Controls + Dots -->
      <div class="mt-5 flex items-center justify-center gap-4">
        <BaseButton
          variant="icon"
          size="md"
          aria-label="Previous capture sample"
          @click="prevSlide"
        >
          <ChevronLeft class="h-4.5 w-4.5" />
        </BaseButton>

        <div class="flex items-center gap-2">
          <button
            v-for="(slide, idx) in slides"
            :key="slide.id"
            type="button"
            :aria-label="`Show ${slide.title}`"
            class="h-2 cursor-pointer rounded-full transition-all duration-300"
            :class="
              activeIndex === idx
                ? 'w-7 bg-gradient-to-r from-brand-deep via-brand-blue to-brand-purple'
                : 'w-2 bg-slate-300 hover:bg-slate-400'
            "
            @click="goTo(idx)"
          />
        </div>

        <BaseButton
          variant="icon"
          size="md"
          aria-label="Next capture sample"
          @click="nextSlide"
        >
          <ChevronRight class="h-4.5 w-4.5" />
        </BaseButton>
      </div>
    </div>
  </section>
</template>
