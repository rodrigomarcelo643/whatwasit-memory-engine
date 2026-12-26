<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { animate, stagger } from 'framer-motion/dom'
import {
  Banknote,
  Bot,
  CheckCircle2,
  Clapperboard,
  FolderSync,
  HelpCircle,
  Laptop,
  MapPin,
  Scan,
  Search,
  Share2,
  Vault,
  WifiOff,
} from 'lucide-vue-next'
import mainLogo from '@/assets/logo/main_logo.png'
import confusedManImg from '@/assets/samples/confused-man.jpg'
import confusedWomanImg from '@/assets/samples/confused-woman.jpg'
import keyboardImg from '@/assets/samples/capture-keyboard.jpg'
import ojtImg from '@/assets/samples/capture-ojt.jpg'
import ramenImg from '@/assets/samples/capture-ramen.jpg'
import sneakersImg from '@/assets/samples/capture-sneakers.jpg'
import tutorialImg from '@/assets/samples/capture-tutorial.jpg'

const emit = defineEmits<{
  (e: 'done', skipped: boolean): void
}>()

// 4-Act Commercial Storyboard
// Act 0 (0.0s - 2.7s): The "What If..." Problem — unorganized, scattered, lost track
// Act 1 (2.7s - 4.5s): The Turning Point — WhatWasIT? / Unsa Gani To?
// Act 2 (4.5s - 7.0s): The Solution — Organized Vault + Live Recall Search finds it instantly
// Act 3 (7.0s - 8.8s): Brand Sign-off — Save now. Find it whenever you need it.
const currentAct = ref<0 | 1 | 2 | 3>(0)
const isBisayaTurn = ref(false)
const typedQuery = ref('')
const showFoundMatch = ref(false)

const overlayRef = ref<HTMLElement | null>(null)
const act0Ref = ref<HTMLElement | null>(null)
const act1Ref = ref<HTMLElement | null>(null)
const act1BrandRef = ref<HTMLElement | null>(null)
const act2Ref = ref<HTMLElement | null>(null)
const act3Ref = ref<HTMLElement | null>(null)

const animations: Array<{ stop?: () => void }> = []
const timers: Array<ReturnType<typeof setTimeout>> = []
let typingInterval: ReturnType<typeof setInterval> | null = null
let isExiting = false

const scatteredProblems = [
  {
    id: 'p1',
    img: sneakersImg,
    app: 'TikTok',
    lostText: 'Screenshotted… forgot brand',
    posClass: '-rotate-6 -translate-y-2',
  },
  {
    id: 'p2',
    img: ramenImg,
    app: 'Facebook',
    lostText: 'Saved post… lost the spot',
    posClass: 'rotate-5 translate-y-3',
  },
  {
    id: 'p3',
    img: tutorialImg,
    app: 'Instagram',
    lostText: 'Reel screenshot… buried',
    posClass: '-rotate-3 translate-y-1',
  },
  {
    id: 'p4',
    img: ojtImg,
    app: 'Downloads',
    lostText: 'Messy PDFs & unnamed files…',
    posClass: 'rotate-6 -translate-y-2',
  },
]

const capturePlatforms = [
  'Memory Feed',
  'Private Share',
  'Ctrl+V Local AI',
  'Custom Local Vault',
  'My Computer',
  'Local & Cloud Sync',
]

const organizedCards = [
  {
    id: 'o1',
    img: keyboardImg,
    title: 'Keychron Q1 Pro Black',
    space: 'Shopping',
    badge: '₱11,490',
    icon: Banknote,
    matched: true,
  },
  {
    id: 'o2',
    img: ojtImg,
    title: 'Receipts & Docs — Dec',
    space: 'Local Vault',
    badge: 'Auto-Sorted',
    icon: FolderSync,
    matched: false,
  },
  {
    id: 'o3',
    img: ramenImg,
    title: 'Ramen Nagi — Westgate',
    space: 'Food',
    badge: 'Westgate',
    icon: MapPin,
    matched: false,
  },
  {
    id: 'o4',
    img: tutorialImg,
    title: 'React Native Guide',
    space: 'Learning',
    badge: 'OCR',
    icon: Scan,
    matched: false,
  },
]

function clearAllTimers() {
  for (const t of timers) clearTimeout(t)
  timers.length = 0
  if (typingInterval) {
    clearInterval(typingInterval)
    typingInterval = null
  }
  for (const anim of animations) anim.stop?.()
  animations.length = 0
}

async function finishCommercial(skipped = false) {
  if (isExiting) return
  isExiting = true
  clearAllTimers()

  if (overlayRef.value) {
    const out = animate(
      overlayRef.value,
      { opacity: [1, 0], scale: [1, 1.02] },
      { duration: 0.38, ease: [0.4, 0, 0.2, 1] },
    )
    await out.finished
  }
  emit('done', skipped)
}

async function playAct0() {
  currentAct.value = 0
  await nextTick()
  if (!act0Ref.value) return
  const cards = act0Ref.value.querySelectorAll<HTMLElement>('[data-chaos-card]')
  const header = act0Ref.value.querySelector<HTMLElement>('[data-act-header]')
  const people = act0Ref.value.querySelectorAll<HTMLElement>('[data-confused-person]')
  const qMarks = act0Ref.value.querySelectorAll<HTMLElement>('[data-float-q]')

  if (header) {
    animations.push(
      animate(header, { opacity: [0, 1], y: [18, 0] }, { duration: 0.5, ease: [0.22, 1, 0.36, 1] }),
    )
  }
  if (people.length > 0) {
    animations.push(
      animate(
        people,
        { opacity: [0, 1], y: [18, 0], scale: [0.92, 1] },
        { duration: 0.55, delay: stagger(0.12, { startDelay: 0.12 }), ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }
  if (qMarks.length > 0) {
    animations.push(
      animate(
        qMarks,
        { opacity: [0, 1, 1], y: [6, -5, 0, -4, 0], scale: [0.7, 1.12, 1], rotate: [-10, 10, -6, 6, 0] },
        { duration: 1.9, delay: stagger(0.18, { startDelay: 0.25 }), ease: 'easeInOut' },
      ),
    )
  }
  if (cards.length > 0) {
    animations.push(
      animate(
        cards,
        { opacity: [0, 1], y: [28, 0], scale: [0.88, 1] },
        { duration: 0.55, delay: stagger(0.09, { startDelay: 0.15 }), ease: [0.22, 1, 0.36, 1] },
      ),
    )
    // Gentle drifting apart to emphasize "losing track"
    timers.push(
      setTimeout(() => {
        animations.push(
          animate(
            cards,
            { opacity: [1, 0.65], y: [0, -8] },
            { duration: 0.9, ease: 'easeInOut' },
          ),
        )
      }, 1550),
    )
  }
}

async function playAct1() {
  currentAct.value = 1
  isBisayaTurn.value = false
  await nextTick()
  if (act1Ref.value) {
    animations.push(
      animate(
        act1Ref.value,
        { opacity: [0, 1], scale: [0.94, 1], y: [14, 0] },
        { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }

  // Flip WhatWasIT? -> Unsa Gani To?
  timers.push(
    setTimeout(async () => {
      isBisayaTurn.value = true
      await nextTick()
      if (act1BrandRef.value) {
        animations.push(
          animate(
            act1BrandRef.value,
            { opacity: [0, 1], y: [12, 0] },
            { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
          ),
        )
      }
    }, 900),
  )
}

async function playAct2() {
  currentAct.value = 2
  typedQuery.value = ''
  showFoundMatch.value = false
  await nextTick()

  if (act2Ref.value) {
    const cards = act2Ref.value.querySelectorAll<HTMLElement>('[data-vault-card]')
    const header = act2Ref.value.querySelector<HTMLElement>('[data-act-header]')
    if (header) {
      animations.push(
        animate(header, { opacity: [0, 1], y: [14, 0] }, { duration: 0.42, ease: [0.22, 1, 0.36, 1] }),
      )
    }
    if (cards.length > 0) {
      animations.push(
        animate(
          cards,
          { opacity: [0, 1], y: [22, 0], scale: [0.92, 1] },
          { duration: 0.45, delay: stagger(0.07), ease: [0.22, 1, 0.36, 1] },
        ),
      )
    }
  }

  // Live typing effect in the Recall Search bar
  const fullQuery = 'that black keyboard I saw last week'
  let charIdx = 0
  typingInterval = setInterval(() => {
    charIdx += 2
    typedQuery.value = fullQuery.slice(0, charIdx)
    if (charIdx >= fullQuery.length) {
      if (typingInterval) clearInterval(typingInterval)
      typingInterval = null
      showFoundMatch.value = true
    }
  }, 55)
}

async function playAct3() {
  currentAct.value = 3
  await nextTick()
  if (act3Ref.value) {
    animations.push(
      animate(
        act3Ref.value,
        { opacity: [0, 1], scale: [0.94, 1], y: [12, 0] },
        { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
      ),
    )
  }
}

let hasStarted = false

function startStoryboard() {
  if (hasStarted) return
  hasStarted = true
  playAct0()
  timers.push(setTimeout(() => playAct1(), 2750))
  timers.push(setTimeout(() => playAct2(), 4650))
  timers.push(setTimeout(() => playAct3(), 7350))
  timers.push(setTimeout(() => finishCommercial(false), 9100))
}

function handleVisibilityChange() {
  if (!document.hidden && !hasStarted) {
    startStoryboard()
  }
}

onMounted(() => {
  document.addEventListener('visibilitychange', handleVisibilityChange)
  if (!document.hidden) {
    startStoryboard()
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  clearAllTimers()
})
</script>

<template>
  <div
    ref="overlayRef"
    role="status"
    aria-label="Welcome to WhatWasIT"
    class="fixed inset-0 z-[110] flex flex-col justify-between overflow-hidden bg-slate-50 px-4 py-5 sm:px-8 sm:py-7"
  >
    <!-- Soft Ambient Brand Glow -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute top-1/2 left-1/2 h-[30rem] w-[38rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-brand-blue/14 via-brand-indigo/12 to-brand-purple/18 blur-3xl"
    />

    <!-- ==================== CENTER COMMERCIAL STAGE ==================== -->
    <div class="relative z-10 mx-auto flex w-full max-w-4xl flex-1 items-center justify-center py-4">
      <!-- ACT 0: THE "WHAT IF..." PROBLEM (ANIMATED CONFUSED PEOPLE + SCATTERED CARDS) -->
      <div v-if="currentAct === 0" ref="act0Ref" class="w-full text-center">
        <div data-act-header>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">
            <HelpCircle class="h-3.5 w-3.5 text-amber-600" />
            <span>Everyday Chaos</span>
          </span>
          <h1 class="font-display mt-3 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            What if you saved it…
            <span class="text-slate-400">and still lost track?</span>
          </h1>
          <p class="mx-auto mt-2 max-w-lg text-xs font-medium text-slate-500 sm:text-sm">
            Screenshots, messy Downloads, PDFs, links, and ideas — scattered across your phone and PC.
          </p>
        </div>

        <!-- Realistic Confused People with Clean Non-Overlapping Animated "?" Badges -->
        <div class="mx-auto mt-6 flex items-start justify-center gap-6 sm:gap-12">
          <!-- Confused Person 1 -->
          <div data-confused-person class="flex flex-col items-center opacity-0">
            <div class="relative px-4 pt-3">
              <!-- Dedicated animated "?" badges spaced outside the portrait -->
              <span
                data-float-q
                aria-hidden="true"
                class="pointer-events-none absolute top-0 left-0 flex h-7 w-7 items-center justify-center rounded-full border border-amber-200 bg-amber-50 font-display text-sm font-extrabold text-amber-600 shadow-xs"
              >?</span>
              <span
                data-float-q
                aria-hidden="true"
                class="pointer-events-none absolute top-1 right-0 flex h-6 w-6 items-center justify-center rounded-full border border-indigo-200 bg-indigo-50 font-display text-xs font-extrabold text-brand-indigo shadow-xs"
              >?</span>

              <div class="h-20 w-20 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md ring-1 ring-slate-200/80 sm:h-24 sm:w-24">
                <img
                  :src="confusedManImg"
                  alt="Person looking confused at smartphone"
                  class="h-full w-full object-cover"
                />
              </div>
            </div>
            <span class="mt-2.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-700 shadow-2xs ring-1 ring-slate-200/80">
              "Where did I save it?"
            </span>
          </div>

          <!-- Confused Person 2 -->
          <div data-confused-person class="flex flex-col items-center opacity-0">
            <div class="relative px-4 pt-3">
              <span
                data-float-q
                aria-hidden="true"
                class="pointer-events-none absolute top-1 left-0 flex h-6 w-6 items-center justify-center rounded-full border border-rose-200 bg-rose-50 font-display text-xs font-extrabold text-rose-500 shadow-xs"
              >?</span>
              <span
                data-float-q
                aria-hidden="true"
                class="pointer-events-none absolute top-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border border-amber-200 bg-amber-50 font-display text-sm font-extrabold text-amber-600 shadow-xs"
              >?</span>

              <div class="h-20 w-20 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md ring-1 ring-slate-200/80 sm:h-24 sm:w-24">
                <img
                  :src="confusedWomanImg"
                  alt="Person puzzled trying to remember"
                  class="h-full w-full object-cover"
                />
              </div>
            </div>
            <span class="mt-2.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-700 shadow-2xs ring-1 ring-slate-200/80">
              "Unsa gani to nga brand?"
            </span>
          </div>
        </div>

        <!-- Chaotically Tilted & Drifting Capture Cards -->
        <div class="mx-auto mt-5 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div
            v-for="item in scatteredProblems"
            :key="item.id"
            data-chaos-card
            class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2 text-left shadow-md"
            :class="item.posClass"
          >
            <div class="relative overflow-hidden rounded-xl bg-slate-100">
              <img :src="item.img" :alt="item.lostText" class="aspect-[4/3] w-full object-cover opacity-85" />
              <span class="absolute top-1.5 left-1.5 rounded-md bg-slate-950/75 px-1.5 py-0.5 text-[9px] font-bold text-white">
                {{ item.app }}
              </span>
              <span class="absolute right-1.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[11px] font-extrabold text-white shadow-xs">
                ?
              </span>
            </div>
            <p class="mt-2 truncate px-0.5 text-[11px] font-bold text-slate-700">
              {{ item.lostText }}
            </p>
          </div>
        </div>
      </div>

      <!-- ACT 1: THE TURNING POINT (WHATWASIT? / UNSA GANI TO?) -->
      <div v-else-if="currentAct === 1" ref="act1Ref" class="text-center">
        <p class="text-xs font-bold tracking-[0.18em] text-slate-400 uppercase sm:text-sm">
          Instead of endlessly scrolling…
        </p>
        <div class="mt-4 flex flex-col items-center justify-center">
          <img
            :src="mainLogo"
            alt="WhatWasIT?"
            class="h-16 w-16 rounded-2xl object-contain shadow-[0_14px_34px_-10px_rgba(37,99,235,0.4)] sm:h-20 sm:w-20"
          />
          <p
            ref="act1BrandRef"
            :key="isBisayaTurn ? 'bisaya' : 'en'"
            class="font-display mt-5 whitespace-nowrap text-4xl font-extrabold tracking-tight sm:text-6xl"
          >
            <template v-if="isBisayaTurn">
              <span class="text-slate-900">Unsa Gani </span><span class="brand-gradient-text">To?</span>
            </template>
            <template v-else>
              <span class="text-slate-900">WhatWas</span><span class="brand-gradient-text">IT?</span>
            </template>
          </p>
          <p class="mt-3 text-xs font-semibold tracking-wide text-slate-500 sm:text-sm">
            Swipeable Memory Feed · Private Cloud Sharing · Local-First AI
          </p>
        </div>
      </div>

      <!-- ACT 2: THE SOLUTION (ORGANIZED MEMORY VAULT + INSTANT RECALL) -->
      <div v-else-if="currentAct === 2" ref="act2Ref" class="w-full">
        <div data-act-header class="text-center">
          <span class="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-brand-deep">
            <Vault class="h-3.5 w-3.5 text-brand-indigo" />
            <span>One Offline-First Memory Vault</span>
          </span>
          <h2 class="font-display mt-2.5 text-xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Organized automatically.
            <span class="brand-gradient-text">Found by what you remember.</span>
          </h2>
          <div class="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
            <span
              v-for="plat in capturePlatforms"
              :key="plat"
              class="rounded-full border border-slate-200/90 bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-600 shadow-2xs"
            >
              {{ plat }}
            </span>
          </div>
        </div>

        <!-- Live Animated Recall Search Bar -->
        <div class="mx-auto mt-5 flex max-w-xl items-center gap-2.5 rounded-2xl border border-indigo-200 bg-white px-3.5 py-2.5 shadow-[0_14px_35px_-16px_rgba(79,70,229,0.28)]">
          <Search class="h-4.5 w-4.5 shrink-0 text-brand-indigo" />
          <span class="min-w-0 flex-1 truncate text-xs font-bold text-slate-900 sm:text-sm">
            "{{ typedQuery }}"<span class="animate-pulse text-brand-indigo">|</span>
          </span>
          <span
            v-if="showFoundMatch"
            class="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700"
          >
            <CheckCircle2 class="h-3 w-3" />
            <span>Found · 0.1s</span>
          </span>
        </div>

        <!-- Clean Organized Vault Grid -->
        <div class="mx-auto mt-5 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
          <div
            v-for="card in organizedCards"
            :key="card.id"
            data-vault-card
            class="overflow-hidden rounded-2xl border bg-white p-2 transition-all duration-300"
            :class="
              showFoundMatch && card.matched
                ? 'scale-[1.04] border-brand-indigo shadow-[0_18px_40px_-14px_rgba(79,70,229,0.38)] ring-2 ring-brand-indigo/25'
                : showFoundMatch
                  ? 'border-slate-200/75 opacity-55'
                  : 'border-slate-200/90 shadow-2xs'
            "
          >
            <div class="relative overflow-hidden rounded-xl bg-slate-100">
              <img :src="card.img" :alt="card.title" class="aspect-[4/3] w-full object-cover" />
              <span class="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-md bg-white/95 px-1.5 py-0.5 text-[9px] font-bold text-slate-900 shadow-2xs">
                <component :is="card.icon" class="h-2.5 w-2.5 text-brand-indigo" />
                <span>{{ card.badge }}</span>
              </span>
            </div>
            <p class="mt-2 truncate text-[11px] font-extrabold text-slate-950">{{ card.title }}</p>
            <p class="truncate text-[10px] font-semibold text-brand-indigo">{{ card.space }}</p>
          </div>
        </div>
        <!-- Compact New-Feature Highlights Strip -->
        <div class="mx-auto mt-4 flex max-w-3xl flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-slate-600">
          <span class="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1 shadow-2xs">
            <Clapperboard class="h-3.5 w-3.5 text-brand-deep" />
            <span>Vertical Memory Feed</span>
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1 shadow-2xs">
            <Share2 class="h-3.5 w-3.5 text-emerald-600" />
            <span>Private User Sharing</span>
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1 shadow-2xs">
            <Bot class="h-3.5 w-3.5 text-brand-indigo" />
            <span>Local-First AI</span>
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1 shadow-2xs">
            <Laptop class="h-3.5 w-3.5 text-brand-purple" />
            <span>Custom Local Vault</span>
          </span>
        </div>
      </div>

      <!-- ACT 3: BRAND SIGN-OFF -->
      <div v-else ref="act3Ref" class="text-center">
        <img
          :src="mainLogo"
          alt="WhatWasIT?"
          class="mx-auto h-16 w-16 rounded-2xl object-contain shadow-[0_14px_34px_-10px_rgba(37,99,235,0.35)]"
        />
        <p class="font-display mt-4 whitespace-nowrap text-3xl font-extrabold tracking-tight sm:text-4xl">
          <span class="text-slate-900">WhatWas</span><span class="brand-gradient-text">IT?</span>
        </p>
        <p class="mt-2 text-sm font-bold text-slate-700 sm:text-base">
          Save now. Find it whenever you need it.
        </p>
        <div class="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[11px] font-semibold text-slate-500 shadow-2xs">
          <WifiOff class="h-3.5 w-3.5 text-brand-indigo" />
          <span>Memory Feed · Private Sharing · Local AI · Desktop &amp; Mobile</span>
        </div>
      </div>
    </div>

    <!-- Bottom Caption Strip -->
    <div class="relative z-20 text-center text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
      {{
        currentAct === 0
          ? 'The Problem · Scattered Memories'
          : currentAct === 1
            ? 'Your Personal Memory Engine'
            : currentAct === 2
              ? 'The Solution · Instant Recall'
              : 'Opening WhatWasIT?...'
      }}
    </div>
  </div>
</template>
