<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ScoredResult } from '@/@types/dashboard'
import { animate, stagger } from 'framer-motion/dom'
import { Calendar, Clock, Loader2, MapPin, Scan, Search, X } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect, { type BaseSelectOption } from '@/components/ui/BaseSelect.vue'
import { useVaultStore, type DemoMemory, type TimeRangeFilter } from '@/composables/useVaultStore'
import { getDetailBadgeIcon } from '@/utils/memoryDetails'

const { memories, searchQuery } = useVaultStore()

const timeFilter = ref<TimeRangeFilter>('all')
const isSearchingAnim = ref(false)
const resultsListRef = ref<HTMLElement | null>(null)
const scanBarRef = ref<HTMLElement | null>(null)
const inspectedMemory = ref<DemoMemory | null>(null)

// Lazy loading / infinite scroll state
const BATCH_SIZE = 4
const visibleCount = ref(BATCH_SIZE)
const isLoadingMore = ref(false)
const loadMoreSentinelRef = ref<HTMLElement | null>(null)
let sentinelObserver: IntersectionObserver | null = null
let loadMoreTimer: ReturnType<typeof setTimeout> | null = null

let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null
const runningAnimations: Array<{ stop?: () => void }> = []

const timeOptions: BaseSelectOption[] = [
  { value: 'all', label: 'Any Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
]

// Stopwords ignored when parsing natural-language imperfect memories
const STOP_WORDS = new Set([
  'that',
  'the',
  'a',
  'an',
  'i',
  'my',
  'me',
  'we',
  'saw',
  'seen',
  'about',
  'with',
  'for',
  'to',
  'of',
  'in',
  'on',
  'at',
  'from',
  'it',
  'is',
  'was',
  'wanted',
  'buy',
  'last',
  'week',
  'today',
  'month',
  'this',
  'friend',
  'recommended',
])

// Lightweight semantic synonym expansion for fuzzy recall
const SYNONYMS: Record<string, string[]> = {
  shoes: ['sneakers', 'balance', '9060', 'footwear'],
  sneakers: ['shoes', '9060'],
  restaurant: ['ramen', 'food', 'dinner', 'cafe', 'westgate'],
  food: ['ramen', 'restaurant', 'cafe', 'dinner'],
  eat: ['ramen', 'food', 'restaurant'],
  tutorial: ['guide', 'learning', 'code', 'cheat'],
  code: ['react', 'sqlite', 'tutorial', 'app.tsx', 'fts5'],
  lamp: ['light', 'desk', 'monitor'],
  travel: ['kyoto', 'places', 'trip', 'japan'],
}

const parsedQuery = computed(() => {
  const raw = searchQuery.value.trim().toLowerCase()
  const inferredTime: TimeRangeFilter | null = raw.includes('today')
    ? 'today'
    : raw.includes('last week') || raw.includes('this week')
      ? 'week'
      : raw.includes('last month') || raw.includes('this month')
        ? 'month'
        : null

  const words = raw
    .replace(/[^a-z0-9₱.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))

  const expanded = new Set<string>(words)
  for (const w of words) {
    const syns = SYNONYMS[w]
    if (syns) {
      for (const s of syns) expanded.add(s)
    }
  }

  return {
    raw,
    keywords: words,
    expandedTerms: Array.from(expanded),
    inferredTime,
  }
})

const effectiveTimeRange = computed<TimeRangeFilter>(() =>
  timeFilter.value !== 'all' ? timeFilter.value : (parsedQuery.value.inferredTime ?? 'all'),
)

const scoredResults = computed<ScoredResult[]>(() => {
  const { raw, keywords, expandedTerms } = parsedQuery.value
  const range = effectiveTimeRange.value

  const timeFiltered = [...memories.value]
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .filter((m) => {
      if (range === 'today') return m.savedDaysAgo === 0
      if (range === 'week') return m.savedDaysAgo <= 7
      if (range === 'month') return m.savedDaysAgo <= 30
      return true
    })

  if (!raw) {
    return timeFiltered.map((memory) => ({
      memory,
      score: 100,
      reasons: ['Recent save'],
    }))
  }

  const matches: ScoredResult[] = []

  for (const mem of timeFiltered) {
    let score = 0
    const reasons = new Set<string>()

    const titleLow = mem.title.toLowerCase()
    const notesLow = mem.notes.toLowerCase()
    const ocrLow = mem.ocrText.toLowerCase()
    const catLow = mem.category.toLowerCase()
    const sourceLow = mem.source.toLowerCase()
    const locLow = (mem.location ?? '').toLowerCase()
    const priceLow = (mem.price ?? '').toLowerCase()
    const tagsJoined = mem.tags.join(' ').toLowerCase()

    // Full phrase bonus
    if (titleLow.includes(raw)) {
      score += 40
      reasons.add('Title')
    }

    const termsToCheck = expandedTerms.length > 0 ? expandedTerms : [raw]

    for (const term of termsToCheck) {
      const isDirect = keywords.includes(term) || term === raw
      const weight = isDirect ? 1 : 0.65

      if (titleLow.includes(term)) {
        score += 24 * weight
        reasons.add('Title')
      }
      if (ocrLow.includes(term)) {
        score += 18 * weight
        reasons.add('OCR Text')
      }
      if (tagsJoined.includes(term)) {
        score += 16 * weight
        reasons.add('Tag')
      }
      if (notesLow.includes(term)) {
        score += 14 * weight
        reasons.add('Personal Note')
      }
      if (catLow.includes(term)) {
        score += 12 * weight
        reasons.add('Vault Space')
      }
      if (sourceLow.includes(term)) {
        score += 10 * weight
        reasons.add('Source')
      }
      if (locLow.includes(term)) {
        score += 12 * weight
        reasons.add('Location')
      }
      if (priceLow.includes(term)) {
        score += 12 * weight
        reasons.add('Price')
      }
    }

    if (score > 0) {
      matches.push({
        memory: mem,
        score: Math.min(99, Math.round(score + 35)),
        reasons: Array.from(reasons).slice(0, 3),
      })
    }
  }

  return matches.sort((a, b) => b.score - a.score || b.memory.createdAtMs - a.memory.createdAtMs)
})

const displayedResults = computed(() => scoredResults.value.slice(0, visibleCount.value))
const remainingCount = computed(() =>
  Math.max(0, scoredResults.value.length - displayedResults.value.length),
)
const hasMore = computed(() => remainingCount.value > 0)

function loadNextBatch() {
  if (!hasMore.value || isLoadingMore.value) return
  isLoadingMore.value = true

  loadMoreTimer = setTimeout(async () => {
    const prevCount = visibleCount.value
    visibleCount.value = Math.min(visibleCount.value + BATCH_SIZE, scoredResults.value.length)
    isLoadingMore.value = false

    await nextTick()
    if (resultsListRef.value) {
      const allCards = Array.from(
        resultsListRef.value.querySelectorAll<HTMLElement>('[data-recall-card]'),
      )
      const newlyAdded = allCards.slice(prevCount)
      if (newlyAdded.length > 0) {
        runningAnimations.push(
          animate(
            newlyAdded,
            { opacity: [0, 1], y: [18, 0], scale: [0.98, 1] },
            { duration: 0.38, delay: stagger(0.05), ease: [0.22, 1, 0.36, 1] },
          ),
        )
      }
    }
  }, 320)
}

function observeSentinel() {
  sentinelObserver?.disconnect()
  if (!loadMoreSentinelRef.value || typeof IntersectionObserver === 'undefined') return

  sentinelObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        loadNextBatch()
      }
    },
    { rootMargin: '0px 0px 140px 0px', threshold: 0.1 },
  )

  sentinelObserver.observe(loadMoreSentinelRef.value)
}

// Highlight matched keywords safely using segmented spans (no v-html XSS risk)
function highlightSegments(text: string): Array<{ text: string; hit: boolean }> {
  const terms = parsedQuery.value.expandedTerms.filter((t) => t.length >= 2)
  if (!text || terms.length === 0) return [{ text, hit: false }]

  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts = text.split(regex)

  return parts
    .filter((p) => p.length > 0)
    .map((part) => ({
      text: part,
      hit: terms.some((t) => t.toLowerCase() === part.toLowerCase()),
    }))
}

async function animateResultCards() {
  await nextTick()
  if (!resultsListRef.value) return
  const cards = resultsListRef.value.querySelectorAll<HTMLElement>('[data-recall-card]')
  if (cards.length === 0) return

  runningAnimations.push(
    animate(
      cards,
      { opacity: [0, 1], y: [18, 0], scale: [0.98, 1] },
      {
        duration: 0.42,
        delay: stagger(0.055),
        ease: [0.22, 1, 0.36, 1],
      },
    ),
  )
}

function triggerScanBeam() {
  isSearchingAnim.value = true
  if (scanBarRef.value) {
    runningAnimations.push(
      animate(
        scanBarRef.value,
        { x: ['-100%', '220%'], opacity: [0, 1, 1, 0] },
        { duration: 0.55, ease: 'easeInOut' },
      ),
    )
  }
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(() => {
    isSearchingAnim.value = false
    animateResultCards()
  }, 180)
}

watch([searchQuery, timeFilter], () => {
  visibleCount.value = BATCH_SIZE
  isLoadingMore.value = false
  if (loadMoreTimer) clearTimeout(loadMoreTimer)
  triggerScanBeam()
})

watch(loadMoreSentinelRef, () => {
  observeSentinel()
})

onMounted(() => {
  observeSentinel()
})

onBeforeUnmount(() => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer)
  if (loadMoreTimer) clearTimeout(loadMoreTimer)
  sentinelObserver?.disconnect()
  for (const a of runningAnimations) a.stop?.()
  runningAnimations.length = 0
})
</script>

<template>
  <div class="mx-auto w-full max-w-[1480px]">
    <!-- Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div class="flex items-center gap-2 text-brand-indigo">
          <Search class="h-4.5 w-4.5" />
          <h1 class="font-display text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
            Recall Search
          </h1>
        </div>
        <p class="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
          Describe what you remember — keywords, OCR text, prices, or rough dates.
        </p>
      </div>

      <div data-tour="recall-filters" class="w-full sm:w-44">
        <BaseSelect
          id="recall-time-filter"
          :model-value="timeFilter"
          :options="timeOptions"
          label="Timeframe"
          :icon="Calendar"
          @update:model-value="(val) => (timeFilter = val as TimeRangeFilter)"
        />
      </div>
    </div>

    <!-- Hero Dynamic Recall Search Box with Animated Scan Beam -->
    <div
      data-tour="recall-search-box"
      class="relative mt-6 overflow-hidden rounded-3xl border border-indigo-200/80 bg-white p-2 shadow-[0_18px_45px_-24px_rgba(79,70,229,0.28)] transition-all focus-within:border-brand-indigo focus-within:ring-4 focus-within:ring-brand-indigo/10"
    >
      <div class="flex items-center gap-3 px-3 py-1.5">
        <span
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors"
          :class="
            isSearchingAnim
              ? 'bg-gradient-to-br from-brand-deep to-brand-purple text-white'
              : 'bg-indigo-50 text-brand-indigo'
          "
        >
          <Scan v-if="isSearchingAnim" class="h-4.5 w-4.5 animate-pulse" />
          <Search v-else class="h-4.5 w-4.5" />
        </span>

        <input
          v-model="searchQuery"
          type="text"
          placeholder='Try "That black keyboard I saw last week" or "shoes"...'
          class="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none sm:text-base"
        />

        <button
          v-if="searchQuery"
          type="button"
          aria-label="Clear recall query"
          class="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          @click="searchQuery = ''"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <!-- Animated Gradient Scanning Beam along bottom edge -->
      <div
        class="pointer-events-none relative h-[2.5px] w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div
          ref="scanBarRef"
          class="h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-brand-indigo to-brand-purple opacity-0"
        />
      </div>
    </div>

    <!-- Live Parsed Keywords (only shown when actively searching) -->
    <div v-if="parsedQuery.raw" class="mt-4 flex flex-wrap items-center gap-1.5">
      <span class="text-[11px] font-bold tracking-wide text-slate-400 uppercase"> Detected: </span>
      <span
        v-for="kw in parsedQuery.keywords"
        :key="kw"
        class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-brand-deep ring-1 ring-indigo-200/70"
      >
        {{ kw }}
      </span>
      <span
        v-if="parsedQuery.inferredTime"
        class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200/70"
      >
        <Clock class="h-3 w-3" />
        {{ parsedQuery.inferredTime === 'week' ? 'Last 7 days' : parsedQuery.inferredTime }}
      </span>
      <span class="ml-1 text-xs font-semibold text-slate-500">
        · {{ scoredResults.length }} {{ scoredResults.length === 1 ? 'match' : 'matches' }}
      </span>
    </div>

    <!-- Animated Dynamic Results Feed (Lazy-Loaded in Batches) -->
    <div v-if="scoredResults.length > 0" ref="resultsListRef" class="mt-6 space-y-3.5">
      <article
        v-for="(item, idx) in displayedResults"
        :key="item.memory.id"
        :data-tour="idx === 0 ? 'recall-result' : undefined"
        data-recall-card
        class="group flex cursor-pointer flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-indigo/40 hover:shadow-md sm:flex-row sm:items-center"
        @click="inspectedMemory = item.memory"
      >
        <!-- Thumbnail -->
        <div
          class="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-32"
        >
          <img
            v-if="item.memory.image"
            :src="item.memory.image"
            :alt="item.memory.title"
            loading="lazy"
            decoding="async"
            class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            v-else
            class="flex h-full w-full items-center justify-center bg-slate-50 text-brand-indigo"
          >
            <Scan class="h-6 w-6" />
          </div>
          <span
            v-if="item.memory.price"
            class="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-slate-900 shadow-xs"
          >
            <component
              :is="getDetailBadgeIcon(item.memory.price, item.memory.detailKind)"
              class="h-2.5 w-2.5 text-brand-indigo"
            />
            <span>{{ item.memory.price }}</span>
          </span>
        </div>

        <!-- Highlighted Match Content -->
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span
                class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-deep"
              >
                {{ item.memory.category }}
              </span>
              <span
                v-for="reason in item.reasons"
                :key="reason"
                class="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
              >
                {{ reason }}
              </span>
            </div>

            <span class="text-[11px] font-medium text-slate-400">
              {{ item.memory.source }} · {{ item.memory.savedAgo }}
            </span>
          </div>

          <h3 class="font-display mt-2 text-base font-extrabold text-slate-950 sm:text-lg">
            <template v-for="(seg, idx) in highlightSegments(item.memory.title)" :key="`t-${idx}`">
              <mark v-if="seg.hit" class="rounded bg-indigo-100/90 px-0.5 text-brand-deep">{{
                seg.text
              }}</mark>
              <span v-else>{{ seg.text }}</span>
            </template>
          </h3>

          <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
            <template v-for="(seg, idx) in highlightSegments(item.memory.notes)" :key="`n-${idx}`">
              <mark
                v-if="seg.hit"
                class="rounded bg-indigo-100/90 px-0.5 font-semibold text-brand-deep"
                >{{ seg.text }}</mark
              >
              <span v-else>{{ seg.text }}</span>
            </template>
          </p>

          <p
            v-if="item.memory.ocrText"
            class="mt-1.5 truncate font-mono text-[11px] text-slate-400"
          >
            OCR:
            <template
              v-for="(seg, idx) in highlightSegments(item.memory.ocrText)"
              :key="`o-${idx}`"
            >
              <mark
                v-if="seg.hit"
                class="rounded bg-purple-100/90 px-0.5 font-semibold text-brand-purple"
                >{{ seg.text }}</mark
              >
              <span v-else>{{ seg.text }}</span>
            </template>
          </p>
        </div>
      </article>

      <!-- Lazy-Load Skeleton Shimmer while fetching next batch -->
      <div
        v-if="isLoadingMore"
        class="flex animate-pulse flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center"
      >
        <div class="h-36 w-full shrink-0 rounded-xl bg-slate-200/80 sm:h-24 sm:w-32" />
        <div class="flex-1 space-y-2.5">
          <div class="h-4 w-28 rounded-full bg-slate-200/80" />
          <div class="h-5 w-2/3 rounded-lg bg-slate-200/80" />
          <div class="h-3.5 w-full rounded-lg bg-slate-100" />
        </div>
      </div>

      <!-- Infinite Scroll Sentinel + Manual Load More Trigger -->
      <div
        v-if="hasMore"
        ref="loadMoreSentinelRef"
        class="flex flex-col items-center justify-center gap-2 pt-3"
      >
        <BaseButton variant="secondary" size="sm" :loading="isLoadingMore" @click="loadNextBatch">
          <Loader2 v-if="isLoadingMore" class="h-3.5 w-3.5 animate-spin" />
          <span>
            {{ isLoadingMore ? 'Loading more memories...' : `Load more (${remainingCount} left)` }}
          </span>
        </BaseButton>
      </div>

      <p
        v-else-if="scoredResults.length > BATCH_SIZE"
        class="pt-3 text-center text-xs font-medium text-slate-400"
      >
        Showing all {{ scoredResults.length }} matching memories
      </p>
    </div>

    <!-- Empty No-Match State -->
    <div
      v-else
      class="mt-8 rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center"
    >
      <Search class="mx-auto h-8 w-8 text-slate-300" />
      <p class="mt-3 text-sm font-bold text-slate-800">No memories matched "{{ searchQuery }}"</p>
      <p class="mt-1 text-xs text-slate-500">
        Try simpler keywords like "keyboard", "ramen", "shoes", or switch Timeframe to Any Time.
      </p>
    </div>

    <!-- Quick Inspect Modal -->
    <Teleport to="body">
      <div
        v-if="inspectedMemory"
        class="fixed inset-0 z-[90] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
      >
        <div
          class="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
          @click="inspectedMemory = null"
        />
        <div
          class="relative z-10 w-full max-w-[520px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        >
          <div aria-hidden="true" class="mx-auto mt-3.5 h-1 w-12 rounded-full bg-slate-200/90" />
          <button
            type="button"
            aria-label="Close memory detail"
            class="absolute top-4 right-4 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            @click="inspectedMemory = null"
          >
            <X class="h-4.5 w-4.5" />
          </button>

          <div class="p-6">
            <div v-if="inspectedMemory.image" class="overflow-hidden rounded-2xl bg-slate-100">
              <img
                :src="inspectedMemory.image"
                :alt="inspectedMemory.title"
                class="max-h-60 w-full object-cover"
              />
            </div>

            <div class="mt-4 flex items-center justify-between gap-2">
              <span
                class="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-brand-deep"
              >
                {{ inspectedMemory.category }}
              </span>
              <span
                v-if="inspectedMemory.price"
                class="inline-flex items-center gap-1 text-sm font-extrabold text-slate-900"
              >
                <component
                  :is="getDetailBadgeIcon(inspectedMemory.price, inspectedMemory.detailKind)"
                  class="h-3.5 w-3.5 text-brand-indigo"
                />
                <span>{{ inspectedMemory.price }}</span>
              </span>
            </div>

            <h2 class="font-display mt-2.5 text-xl font-extrabold text-slate-950">
              {{ inspectedMemory.title }}
            </h2>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
              {{ inspectedMemory.notes }}
            </p>

            <div v-if="inspectedMemory.ocrText" class="mt-4 rounded-xl bg-slate-50 p-3">
              <p class="text-[10px] font-bold tracking-wider text-slate-400 uppercase">OCR Text</p>
              <p class="mt-1 font-mono text-xs text-slate-700">{{ inspectedMemory.ocrText }}</p>
            </div>

            <div class="mt-4 flex flex-wrap gap-1.5">
              <span
                v-if="inspectedMemory.location"
                class="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700"
              >
                <MapPin class="h-3.5 w-3.5" />
                {{ inspectedMemory.location }}
              </span>
              <span
                v-for="tag in inspectedMemory.tags"
                :key="tag"
                class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600"
              >
                #{{ tag }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
