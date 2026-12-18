<script setup lang="ts">
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
</script>

<template>
  <div class="min-h-screen bg-slate-50" role="status" aria-label="Loading WhatWasIT landing page">
    <!-- Landing Navbar Skeleton -->
    <header
      class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md"
    >
      <div class="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <!-- Brand Logo + Wordmark -->
        <div class="flex items-center gap-2.5">
          <BaseSkeleton class="h-9 w-9 rounded-xl" />
          <BaseSkeleton class="h-5 w-28 rounded-lg" />
        </div>

        <!-- Center Links -->
        <div class="hidden items-center gap-7 md:flex">
          <BaseSkeleton class="h-3.5 w-16 rounded-full" />
          <BaseSkeleton class="h-3.5 w-14 rounded-full" />
          <BaseSkeleton class="h-3.5 w-20 rounded-full" />
          <BaseSkeleton class="h-3.5 w-16 rounded-full" />
        </div>

        <!-- Right Auth Buttons -->
        <div class="flex items-center gap-2.5">
          <BaseSkeleton class="hidden h-9 w-20 rounded-xl sm:block" />
          <BaseSkeleton class="h-9 w-24 rounded-xl" />
        </div>
      </div>
    </header>

    <!-- Hero Section Skeleton -->
    <section class="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 lg:px-8">
      <!-- Centered Headline & CTA Skeleton -->
      <div class="mx-auto flex max-w-2xl flex-col items-center text-center">
        <BaseSkeleton variant="pill" class="h-6 w-48" />
        <BaseSkeleton class="mt-5 h-10 w-4/5 rounded-2xl sm:h-12" />
        <BaseSkeleton class="mt-3 h-4 w-3/5 rounded-full" />

        <div class="mt-7 flex items-center justify-center gap-3">
          <BaseSkeleton class="h-11 w-36 rounded-xl" />
          <BaseSkeleton class="h-11 w-32 rounded-xl" />
        </div>
      </div>

      <!-- Coverflow Capture Cards Carousel Skeleton -->
      <div class="relative mx-auto mt-12 flex max-w-5xl items-center justify-center gap-5 overflow-hidden py-4">
        <!-- Left Side Card (desktop) -->
        <div
          class="hidden w-[290px] shrink-0 -rotate-3 scale-90 rounded-3xl border border-slate-200/80 bg-white p-4 opacity-70 lg:block"
        >
          <div class="flex items-center justify-between">
            <BaseSkeleton variant="pill" class="h-5 w-20" />
            <BaseSkeleton class="h-3 w-12 rounded-full" />
          </div>
          <BaseSkeleton class="mt-3 aspect-[16/10] w-full rounded-2xl" />
          <BaseSkeleton class="mt-3.5 h-4 w-3/4 rounded-full" />
          <BaseSkeleton variant="text" :lines="2" class="mt-2" />
        </div>

        <!-- Center Active Hero Card -->
        <div
          class="w-full max-w-[420px] shrink-0 rounded-3xl border border-indigo-200/70 bg-white p-4 shadow-[0_24px_60px_-24px_rgba(79,70,229,0.18)] sm:p-5"
        >
          <div class="flex items-center justify-between">
            <BaseSkeleton variant="pill" class="h-5 w-24" />
            <BaseSkeleton variant="pill" class="h-5 w-28" />
          </div>
          <BaseSkeleton class="mt-3.5 aspect-[16/10] w-full rounded-2xl" />
          <BaseSkeleton class="mt-4 h-5 w-3/4 rounded-full" />
          <BaseSkeleton class="mt-2 h-3.5 w-1/2 rounded-full" />
          <BaseSkeleton variant="text" :lines="2" class="mt-3" />
          <div class="mt-4 flex gap-2">
            <BaseSkeleton variant="pill" class="h-5 w-14" />
            <BaseSkeleton variant="pill" class="h-5 w-16" />
            <BaseSkeleton variant="pill" class="h-5 w-14" />
          </div>
        </div>

        <!-- Right Side Card (desktop) -->
        <div
          class="hidden w-[290px] shrink-0 rotate-3 scale-90 rounded-3xl border border-slate-200/80 bg-white p-4 opacity-70 lg:block"
        >
          <div class="flex items-center justify-between">
            <BaseSkeleton variant="pill" class="h-5 w-20" />
            <BaseSkeleton class="h-3 w-12 rounded-full" />
          </div>
          <BaseSkeleton class="mt-3 aspect-[16/10] w-full rounded-2xl" />
          <BaseSkeleton class="mt-3.5 h-4 w-3/4 rounded-full" />
          <BaseSkeleton variant="text" :lines="2" class="mt-2" />
        </div>
      </div>

      <!-- Carousel Controls Skeleton -->
      <div class="mt-6 flex items-center justify-center gap-4">
        <BaseSkeleton variant="circle" class="h-9 w-9" />
        <div class="flex items-center gap-2">
          <BaseSkeleton variant="pill" class="h-2 w-7" />
          <BaseSkeleton variant="circle" class="h-2 w-2" />
          <BaseSkeleton variant="circle" class="h-2 w-2" />
          <BaseSkeleton variant="circle" class="h-2 w-2" />
        </div>
        <BaseSkeleton variant="circle" class="h-9 w-9" />
      </div>

      <!-- Below-the-fold Section Teaser Skeleton -->
      <div class="mt-16 grid gap-5 sm:grid-cols-3">
        <div
          v-for="i in 3"
          :key="`lsec-${i}`"
          class="rounded-3xl border border-slate-200/80 bg-white p-5"
        >
          <BaseSkeleton class="h-10 w-10 rounded-2xl" />
          <BaseSkeleton class="mt-4 h-4 w-2/3 rounded-full" />
          <BaseSkeleton variant="text" :lines="2" class="mt-2.5" />
        </div>
      </div>
    </section>
  </div>
</template>
