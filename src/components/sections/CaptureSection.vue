<script setup lang="ts">
import { ref } from 'vue'
import {
  Camera,
  CheckCircle2,
  ClipboardPaste,
  FolderSync,
  Globe,
  HardDrive,
  Scan,
  Smartphone,
  Tag,
} from 'lucide-vue-next'
import { useScrollReveal } from '@/composables/useScrollReveal'
import tutorialPreview from '@/assets/samples/capture-tutorial.jpg'

const sectionRef = ref<HTMLElement | null>(null)
useScrollReveal(sectionRef, { staggerStep: 0.06 })

const captureTypes = [
  {
    icon: Scan,
    title: 'Desktop & Social Screenshots',
    description:
      'Auto-detect Snipping Tool captures or saves from TikTok, Facebook, Instagram, and browsers.',
    pill: 'Auto OCR',
  },
  {
    icon: ClipboardPaste,
    title: 'Ctrl+V AI Logging',
    description:
      'Paste any screenshot directly into the WhatWasIT? AI Assistant to auto-extract prices, durations, and spaces.',
    pill: 'Local AI',
  },
  {
    icon: FolderSync,
    title: 'Local Vault Auto-Organizer',
    description:
      'Automatically sorts downloaded PDFs, PNGs, and JPGs into sequential dated category folders.',
    pill: 'Auto-Sort',
  },
  {
    icon: HardDrive,
    title: 'My Computer Explorer',
    description:
      'Visually browse, preview, and pin your laptop folders strictly locally without opening File Explorer.',
    pill: '100% Local',
  },
  {
    icon: Camera,
    title: 'Camera, Gallery & Receipts',
    description:
      'Snap store products, receipts, or daily logs with dynamic badges (price, duration, metrics).',
    pill: 'Visual',
  },
  {
    icon: Globe,
    title: 'Links, Notes & Books',
    description:
      'Save web links, quick notes, and compile any Vault Space into a clean editable Memory Book.',
    pill: 'Portfolio',
  },
]

const ocrSteps = [
  {
    step: '01',
    label: 'Snip, Paste or Download',
    detail:
      'Use Print Screen, Ctrl+V in WhatWasIT? AI, Share Sheet, or link your Downloads folder.',
  },
  {
    step: '02',
    label: 'Smart Local Extraction',
    detail: 'Reads prices, durations, metrics, and keywords completely offline.',
  },
  {
    step: '03',
    label: 'Auto-Filed into Spaces',
    detail: 'Routes memories to the right Vault Space and sorts files into dated folders.',
  },
  {
    step: '04',
    label: 'Offline-First & Private',
    detail: 'Saved locally first with optional 4-digit Vault MPIN Lock and optional Cloud Sync.',
  },
]
</script>

<template>
  <section
    id="capture"
    ref="sectionRef"
    class="relative scroll-mt-24 overflow-hidden border-t border-slate-200/70 bg-white py-22 sm:py-28"
  >
    <!-- Parallax ambient glow -->
    <div
      data-parallax="medium"
      aria-hidden="true"
      class="pointer-events-none absolute top-16 -right-28 -z-0 h-80 w-80 rounded-full bg-gradient-to-br from-brand-blue/12 via-brand-indigo/10 to-brand-purple/14 blur-3xl"
    />

    <div class="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Section Header -->
      <div data-reveal class="max-w-2xl">
        <p
          class="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-brand-indigo uppercase"
        >
          <Scan class="h-3.5 w-3.5" />
          Universal Capture
        </p>
        <h2
          class="font-display mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl"
        >
          Capture anything now. Organize never.
        </h2>
        <p class="mt-3 text-base leading-relaxed text-slate-600">
          Drop screenshots, photos, links, voice memos, or quick notes into WHATWASIT without
          stopping to invent folders. Smart OCR pulls out the details for you.
        </p>
      </div>

      <!-- Asymmetric Bento Showcase + Parallax Capture Cards -->
      <div class="mt-12 grid items-start gap-6 lg:grid-cols-12">
        <!-- Left Featured Smart Screenshot OCR Preview (Parallax Wrapper + Fade Card) -->
        <div data-parallax="reverse-slow" class="lg:col-span-5">
          <div
            data-reveal-left
            class="overflow-hidden rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-6 text-white shadow-[0_24px_60px_-24px_rgba(37,99,235,0.45)]"
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-indigo-200 ring-1 ring-white/15"
              >
                <Smartphone class="h-3.5 w-3.5" />
                Smart Screenshot OCR
              </span>
              <span class="text-[11px] font-medium text-indigo-200/75">iOS & Android</span>
            </div>

            <!-- Visual Screenshot Preview with OCR highlight -->
            <div
              class="relative mt-5 overflow-hidden rounded-2xl border border-white/15 bg-slate-900"
            >
              <img
                :src="tutorialPreview"
                alt="OCR extracted tutorial screenshot"
                class="aspect-[16/10] w-full object-cover opacity-90"
              />
              <div
                class="absolute inset-x-3 bottom-3 rounded-xl border border-white/15 bg-slate-950/85 p-3 backdrop-blur-md"
              >
                <div
                  class="flex items-center justify-between text-[10px] font-bold text-indigo-300 uppercase"
                >
                  <span>OCR Extracted</span>
                  <span class="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 class="h-3 w-3" />
                    Indexed
                  </span>
                </div>
                <p class="mt-1 truncate font-mono text-xs text-white/90">
                  "React Native · Reanimated · App.tsx"
                </p>
              </div>
            </div>

            <!-- Compact 4-Step Flow -->
            <div class="mt-5 grid grid-cols-2 gap-2.5">
              <div
                v-for="step in ocrSteps"
                :key="step.step"
                data-reveal
                class="rounded-xl border border-white/10 bg-white/5 p-3"
              >
                <span class="font-display text-[11px] font-extrabold text-indigo-300">
                  {{ step.step }}
                </span>
                <p class="mt-0.5 text-xs font-bold text-white">{{ step.label }}</p>
                <p class="mt-0.5 text-[11px] leading-snug text-indigo-100/70">{{ step.detail }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Right: 6 Capture Input Cards (Parallax Slow) -->
        <div data-parallax="slow" class="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          <article
            v-for="item in captureTypes"
            :key="item.title"
            data-reveal
            class="group relative overflow-hidden rounded-2xl border border-slate-200/85 bg-slate-50/60 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand-indigo/35 hover:bg-white hover:shadow-[0_14px_34px_-16px_rgba(79,70,229,0.28)]"
          >
            <div class="flex items-center justify-between">
              <div
                class="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue/12 to-brand-purple/15 text-brand-deep transition-transform duration-300 group-hover:scale-108"
              >
                <component :is="item.icon" class="h-5 w-5" />
              </div>
              <span
                class="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200/80"
              >
                {{ item.pill }}
              </span>
            </div>

            <h3 class="font-display mt-4 text-base font-bold text-slate-900">
              {{ item.title }}
            </h3>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-600">
              {{ item.description }}
            </p>
          </article>

          <!-- Bottom Context Callout -->
          <div
            data-reveal
            class="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 px-5 py-4 sm:col-span-2"
          >
            <Tag class="h-4.5 w-4.5 shrink-0 text-brand-indigo" />
            <p class="text-xs font-medium leading-relaxed text-slate-700 sm:text-sm">
              Respects OS privacy: <strong class="text-slate-900">iOS</strong> uses Share Sheet &
              authorized Photos import; <strong class="text-slate-900">Android</strong> adds opt-in
              screenshot detection.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
