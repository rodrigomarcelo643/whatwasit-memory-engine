<script setup lang="ts">
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'

withDefaults(
  defineProps<{
    variant?: 'signup' | 'forgot'
  }>(),
  {
    variant: 'signup',
  },
)
</script>

<template>
  <div
    class="min-h-screen bg-slate-50"
    role="status"
    :aria-label="variant === 'signup' ? 'Loading sign up page' : 'Loading password recovery page'"
  >
    <!-- 3-Column Auth Header Skeleton -->
    <header class="sticky top-0 z-30 border-b border-slate-200/75 bg-white/85 backdrop-blur-md">
      <div class="mx-auto grid h-18 max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6">
        <div class="flex items-center justify-start">
          <BaseSkeleton class="h-8 w-24 rounded-xl sm:w-28" />
        </div>
        <div class="flex items-center justify-center gap-2">
          <BaseSkeleton class="h-8 w-8 rounded-xl" />
          <BaseSkeleton class="h-5 w-24 rounded-lg" />
        </div>
        <div class="flex items-center justify-end gap-3">
          <BaseSkeleton class="hidden h-3.5 w-32 rounded-full md:block" />
          <BaseSkeleton class="h-8 w-20 rounded-xl" />
        </div>
      </div>
    </header>

    <!-- Centered Wide Borderless Form Skeleton -->
    <main
      class="mx-auto px-4 py-10 sm:px-6 sm:py-14"
      :class="variant === 'signup' ? 'max-w-3xl' : 'max-w-2xl'"
    >
      <!-- 3-Step Stepper Skeleton -->
      <div class="mb-8 flex items-center gap-2 sm:gap-3">
        <div class="flex items-center gap-2">
          <BaseSkeleton variant="circle" class="h-7 w-7" />
          <BaseSkeleton class="h-3.5 w-16 rounded-full" />
        </div>
        <BaseSkeleton class="h-0.5 flex-1 rounded-full" />
        <div class="flex items-center gap-2">
          <BaseSkeleton variant="circle" class="h-7 w-7" />
          <BaseSkeleton class="h-3.5 w-16 rounded-full" />
        </div>
        <BaseSkeleton class="h-0.5 flex-1 rounded-full" />
        <div class="flex items-center gap-2">
          <BaseSkeleton variant="circle" class="h-7 w-7" />
          <BaseSkeleton class="h-3.5 w-20 rounded-full" />
        </div>
      </div>

      <!-- Heading & Subtitle -->
      <div class="space-y-3">
        <BaseSkeleton class="h-8 w-64 rounded-xl sm:w-80" />
        <BaseSkeleton class="h-4 w-3/4 rounded-full" />
      </div>

      <!-- Form Fields Skeleton -->
      <div class="mt-8 space-y-6">
        <div class="space-y-2 border-b border-slate-200/80 pb-3">
          <BaseSkeleton class="h-3 w-24 rounded-full" />
          <BaseSkeleton class="h-5 w-2/3 rounded-lg" />
        </div>

        <template v-if="variant === 'signup'">
          <div class="grid gap-6 sm:grid-cols-2">
            <div class="space-y-2 border-b border-slate-200/80 pb-3">
              <BaseSkeleton class="h-3 w-20 rounded-full" />
              <BaseSkeleton class="h-5 w-3/4 rounded-lg" />
            </div>
            <div class="space-y-2 border-b border-slate-200/80 pb-3">
              <BaseSkeleton class="h-3 w-28 rounded-full" />
              <BaseSkeleton class="h-5 w-3/4 rounded-lg" />
            </div>
          </div>

          <!-- Password Strength Bar + Rules Skeleton -->
          <div class="rounded-2xl border border-slate-200/75 bg-white p-4">
            <div class="grid grid-cols-4 gap-1.5">
              <BaseSkeleton v-for="i in 4" :key="`bar-${i}`" class="h-1.5 w-full rounded-full" />
            </div>
            <div class="mt-3.5 grid gap-2 sm:grid-cols-2">
              <BaseSkeleton v-for="i in 4" :key="`rule-${i}`" class="h-3.5 w-40 rounded-full" />
            </div>
          </div>

          <!-- Terms Checkbox Skeleton -->
          <div class="flex items-center gap-3">
            <BaseSkeleton class="h-5 w-5 shrink-0 rounded-md" />
            <BaseSkeleton class="h-3.5 w-3/4 rounded-full" />
          </div>
        </template>

        <!-- Primary CTA Skeleton -->
        <BaseSkeleton class="h-12 w-full rounded-xl" />
      </div>
    </main>
  </div>
</template>
