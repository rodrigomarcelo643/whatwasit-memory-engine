<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { animate, stagger } from 'framer-motion/dom'
import { BellRing, FolderKanban, Lock, Plus, ShieldCheck } from 'lucide-vue-next'
import { useScrollReveal } from '@/composables/useScrollReveal'
import mainLogo from '@/assets/logo/main_logo.png'
import fitnessImg from '@/assets/samples/capture-fitness.jpg'
import keyboardImg from '@/assets/samples/capture-keyboard.jpg'
import ojtImg from '@/assets/samples/capture-ojt.jpg'
import ramenImg from '@/assets/samples/capture-ramen.jpg'
import sneakersImg from '@/assets/samples/capture-sneakers.jpg'
import tutorialImg from '@/assets/samples/capture-tutorial.jpg'

const sectionRef = ref<HTMLElement | null>(null)
const vaultCardsWrapRef = ref<HTMLElement | null>(null)
useScrollReveal(sectionRef, { staggerStep: 0.08 })

const starterCategories = [
  'Shopping',
  'OJT Tracker',
  'Places',
  'Learning',
  'Food',
  'Fitness',
  'Ideas',
  'Personal',
]

interface VaultCardItem {
  id: string
  title: string
  source: string
  meta: string
  image: string
  tiltClass: string
}

interface VaultCollection {
  id: string
  name: string
  count: string
  cards: VaultCardItem[]
}

const vaultCollections: VaultCollection[] = [
  {
    id: 'buy',
    name: 'Want to Buy',
    count: '14 saves',
    cards: [
      {
        id: 'v-kb',
        title: 'Keychron Q1 Pro',
        source: 'TikTok · 6d ago',
        meta: '₱11,490',
        image: keyboardImg,
        tiltClass: 'sm:-rotate-1',
      },
      {
        id: 'v-sn',
        title: 'NB 9060 Sea Salt',
        source: 'Store · 4d ago',
        meta: '₱8,495',
        image: sneakersImg,
        tiltClass: 'sm:rotate-1',
      },
      {
        id: 'v-tut',
        title: 'Desk Lighting Setup',
        source: 'Screenshot · 9d ago',
        meta: 'OCR',
        image: tutorialImg,
        tiltClass: 'sm:-rotate-1',
      },
    ],
  },
  {
    id: 'places',
    name: 'Places',
    count: '9 saves',
    cards: [
      {
        id: 'v-rm',
        title: 'Ramen Nagi',
        source: 'Friend · 12d ago',
        meta: 'Westgate',
        image: ramenImg,
        tiltClass: 'sm:-rotate-1',
      },
      {
        id: 'v-st',
        title: 'Sneaker Boutique',
        source: 'Photo · 4d ago',
        meta: 'BGC',
        image: sneakersImg,
        tiltClass: 'sm:rotate-1',
      },
      {
        id: 'v-cf',
        title: 'Late-Night Cafe',
        source: 'Link · 18d ago',
        meta: 'Wi-Fi',
        image: keyboardImg,
        tiltClass: 'sm:-rotate-1',
      },
    ],
  },
  {
    id: 'ojt-logs',
    name: 'OJT & Logs',
    count: '18 saves',
    cards: [
      {
        id: 'v-ojt',
        title: 'OJT Day 18 DTR',
        source: 'Camera · Today',
        meta: '8 hrs',
        image: ojtImg,
        tiltClass: 'sm:-rotate-1',
      },
      {
        id: 'v-fit',
        title: '5.2 km Tempo Run',
        source: 'Watch · 2d ago',
        meta: '26:18',
        image: fitnessImg,
        tiltClass: 'sm:rotate-1',
      },
      {
        id: 'v-rn2',
        title: 'RN Reanimated',
        source: 'Tutorial · 3w ago',
        meta: '45 mins',
        image: tutorialImg,
        tiltClass: 'sm:-rotate-1',
      },
    ],
  },
  {
    id: 'learning',
    name: 'Learning',
    count: '22 saves',
    cards: [
      {
        id: 'v-rn',
        title: 'RN Reanimated',
        source: 'Tutorial · 3w ago',
        meta: 'Code',
        image: tutorialImg,
        tiltClass: 'sm:-rotate-1',
      },
      {
        id: 'v-wk',
        title: 'Desk Ergonomics',
        source: 'Article · 2w ago',
        meta: 'Notes',
        image: keyboardImg,
        tiltClass: 'sm:rotate-1',
      },
      {
        id: 'v-fd',
        title: 'Ramen Broth Guide',
        source: 'Video · 1m ago',
        meta: 'Recipe',
        image: ramenImg,
        tiltClass: 'sm:-rotate-1',
      },
    ],
  },
  {
    id: 'weekend',
    name: 'Weekend Plans',
    count: '5 saves',
    cards: [
      {
        id: 'v-w1',
        title: 'Saturday Ramen',
        source: 'Voice · 5d ago',
        meta: '7 PM',
        image: ramenImg,
        tiltClass: 'sm:-rotate-1',
      },
      {
        id: 'v-w2',
        title: 'Try On 9060s',
        source: 'Store · 4d ago',
        meta: 'Mall',
        image: sneakersImg,
        tiltClass: 'sm:rotate-1',
      },
      {
        id: 'v-w3',
        title: 'App Prototype',
        source: 'Screenshot · 2d ago',
        meta: 'Build',
        image: tutorialImg,
        tiltClass: 'sm:-rotate-1',
      },
    ],
  },
]

const activeCollectionId = ref<string>('buy')
const activeCollection = computed(
  () => vaultCollections.find((c) => c.id === activeCollectionId.value) ?? vaultCollections[0]!,
)

watch(activeCollectionId, async () => {
  await nextTick()
  if (!vaultCardsWrapRef.value) return
  const cards = vaultCardsWrapRef.value.querySelectorAll<HTMLElement>('[data-vault-card]')
  if (cards.length > 0) {
    animate(
      cards,
      { opacity: [0, 1], y: [24, 0], scale: [0.93, 1] },
      {
        duration: 0.48,
        delay: stagger(0.08),
        ease: [0.22, 1, 0.36, 1],
      },
    )
  }
})

const resurfacingPrompts = [
  { time: '20d ago', text: 'You saved this 20 days ago.' },
  { time: '3 items', text: '3 saves linked to Laptop Research.' },
  { time: 'Draft', text: 'Unfinished collection: Weekend Plans.' },
]
</script>

<template>
  <section
    id="collections"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden border-t border-slate-200/70 bg-white py-20 sm:py-24"
  >
    <!-- Parallax ambient orb -->
    <div
      data-parallax="medium"
      aria-hidden="true"
      class="pointer-events-none absolute top-24 -right-20 -z-0 h-80 w-80 rounded-full bg-gradient-to-bl from-brand-purple/14 via-brand-indigo/12 to-transparent blur-3xl"
    />

    <div class="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Concise Section Header -->
      <div data-reveal class="max-w-xl">
        <p class="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-brand-indigo uppercase">
          <FolderKanban class="h-3.5 w-3.5" />
          Collections & Vault
        </p>
        <h2 class="font-display mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Your visual Memory Vault.
        </h2>
      </div>

      <!-- Static Expandable Categories Display Strip -->
      <div data-reveal class="mt-6 flex flex-wrap items-center gap-2">
        <span
          v-for="cat in starterCategories"
          :key="cat"
          class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
        >
          {{ cat }}
        </span>
        <span
          aria-hidden="true"
          class="inline-flex items-center gap-1 rounded-full border border-dashed border-brand-indigo/45 bg-indigo-50/70 px-3 py-1 text-xs font-bold text-brand-deep select-none"
        >
          <Plus class="h-3 w-3" />
          Custom Category
        </span>
      </div>

      <!-- Main Visual Row: Animated Memory Vault of Cards (8 cols) + Resurfacing Deck (4 cols) -->
      <div class="mt-8 grid items-start gap-8 lg:grid-cols-12">
        <!-- Animated Memory Vault Showcase -->
        <div data-parallax="slow" class="lg:col-span-8">
          <div
            data-reveal-left
            class="relative overflow-hidden rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-slate-950 via-[#10183c] to-slate-900 p-5 text-white shadow-[0_28px_70px_-24px_rgba(37,99,235,0.45)] sm:p-6"
          >
            <div
              aria-hidden="true"
              class="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-brand-purple/25 blur-3xl"
            />

            <!-- Vault Top Header -->
            <div class="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div class="flex items-center gap-3">
                <img
                  :src="mainLogo"
                  alt="WhatWasIT? Vault"
                  class="h-8 w-8 rounded-xl object-contain"
                />
                <div>
                  <h3 class="font-display text-base font-extrabold text-white">Memory Vault</h3>
                  <p class="text-[11px] text-indigo-200/75">
                    {{ activeCollection.name }} · {{ activeCollection.count }}
                  </p>
                </div>
              </div>

              <span
                class="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-indigo-100"
              >
                <Lock class="h-3 w-3 text-indigo-300" />
                Offline Vault
              </span>
            </div>

            <!-- Collection Tabs -->
            <div class="relative mt-4 flex flex-wrap gap-2">
              <button
                v-for="col in vaultCollections"
                :key="col.id"
                type="button"
                class="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200"
                :class="
                  activeCollectionId === col.id
                    ? 'bg-gradient-to-r from-brand-blue to-brand-purple text-white shadow-sm'
                    : 'border border-white/10 bg-white/5 text-indigo-100/75 hover:bg-white/10 hover:text-white'
                "
                @click="activeCollectionId = col.id"
              >
                {{ col.name }}
              </button>
            </div>

            <!-- Animated Visual Memory Cards -->
            <div ref="vaultCardsWrapRef" class="relative mt-5 grid gap-4 sm:grid-cols-3">
              <article
                v-for="card in activeCollection.cards"
                :key="card.id"
                data-vault-card
                data-reveal
                class="group relative overflow-hidden rounded-2xl border border-white/15 bg-white/8 p-2.5 backdrop-blur-md transition-all duration-300 hover:z-20 hover:-translate-y-2 hover:rotate-0 hover:border-indigo-300/60 hover:bg-white/14 hover:shadow-[0_20px_40px_-14px_rgba(99,102,241,0.55)]"
                :class="card.tiltClass"
              >
                <div class="relative overflow-hidden rounded-xl bg-slate-900">
                  <img
                    :src="card.image"
                    :alt="card.title"
                    class="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span
                    class="absolute top-2 right-2 rounded-md bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-indigo-200"
                  >
                    {{ card.meta }}
                  </span>
                </div>

                <div class="mt-2.5 px-1 pb-0.5">
                  <h4 class="font-display truncate text-sm font-bold text-white">
                    {{ card.title }}
                  </h4>
                  <p class="mt-0.5 truncate text-[11px] text-indigo-200/70">
                    {{ card.source }}
                  </p>
                </div>
              </article>
            </div>

            <!-- Compact Vault Status -->
            <div class="relative mt-5 flex items-center gap-1.5 border-t border-white/10 pt-3.5 text-[11px] text-indigo-200/75">
              <ShieldCheck class="h-3.5 w-3.5 text-emerald-400" />
              <span>50+ memories indexed locally</span>
            </div>
          </div>
        </div>

        <!-- Compact Resurfacing Deck -->
        <div data-parallax="reverse-slow" class="lg:col-span-4">
          <div
            data-reveal-right
            class="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/65 via-white to-purple-50/55 p-5 shadow-[0_18px_45px_-24px_rgba(79,70,229,0.22)]"
          >
            <div class="inline-flex items-center gap-2 text-brand-indigo">
              <BellRing class="h-4.5 w-4.5" />
              <span class="text-xs font-bold tracking-wider uppercase">Resurfacing</span>
            </div>

            <h3 class="font-display mt-2 text-lg font-bold text-slate-900">
              Rediscover forgotten saves
            </h3>

            <ul class="mt-4 space-y-2.5">
              <li
                v-for="prompt in resurfacingPrompts"
                :key="prompt.text"
                data-reveal
                class="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/95 px-3.5 py-2.5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-indigo/35"
              >
                <span class="text-xs font-medium text-slate-700">{{ prompt.text }}</span>
                <span class="shrink-0 rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-brand-deep">
                  {{ prompt.time }}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
