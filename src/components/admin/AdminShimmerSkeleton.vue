<script setup lang="ts">
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'

withDefaults(
  defineProps<{
    variant?: 'analytics' | 'table' | 'pricing' | 'admins' | 'policy'
    summaryCards?: number
    rows?: number
  }>(),
  {
    variant: 'table',
    summaryCards: 0,
    rows: 6,
  },
)
</script>

<template>
  <div class="space-y-6" aria-busy="true" aria-label="Loading content">
    <!-- Analytics Skeleton -->
    <template v-if="variant === 'analytics'">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div
          v-for="n in 6"
          :key="n"
          class="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs"
        >
          <div class="flex items-center justify-between">
            <BaseSkeleton class="h-3 w-20 rounded-md" />
            <BaseSkeleton class="h-4 w-4 rounded-md" />
          </div>
          <BaseSkeleton class="mt-3.5 h-7 w-16 rounded-lg" />
          <BaseSkeleton class="mt-2.5 h-3 w-28 rounded-md" />
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-3">
        <div class="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs lg:col-span-2">
          <BaseSkeleton class="h-4 w-40 rounded-md" />
          <BaseSkeleton class="mt-2 h-3 w-56 rounded-md" />
          <div class="mt-6 grid grid-cols-7 gap-2 sm:gap-3">
            <div v-for="d in 7" :key="d" class="flex flex-col items-center gap-2">
              <BaseSkeleton class="h-36 w-full rounded-xl" />
              <BaseSkeleton class="h-3 w-8 rounded-md" />
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs">
          <BaseSkeleton class="h-4 w-32 rounded-md" />
          <BaseSkeleton class="mt-2 h-3 w-44 rounded-md" />
          <div class="mt-6 space-y-5">
            <div v-for="p in 3" :key="p" class="space-y-2">
              <div class="flex justify-between">
                <BaseSkeleton class="h-3 w-20 rounded-md" />
                <BaseSkeleton class="h-3 w-12 rounded-md" />
              </div>
              <BaseSkeleton class="h-2.5 w-full rounded-full" />
            </div>
          </div>
        </div>
      </div>

      <div class="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-xs">
        <div class="border-b border-slate-100 px-5 py-4">
          <BaseSkeleton class="h-4 w-32 rounded-md" />
          <BaseSkeleton class="mt-2 h-3 w-52 rounded-md" />
        </div>
        <div class="divide-y divide-slate-100 px-5">
          <div v-for="r in 4" :key="r" class="flex items-center justify-between gap-4 py-4">
            <div class="space-y-2">
              <BaseSkeleton class="h-3.5 w-36 rounded-md" />
              <BaseSkeleton class="h-3 w-48 rounded-md" />
            </div>
            <BaseSkeleton class="h-5 w-14 rounded-full" />
            <BaseSkeleton class="hidden h-3.5 w-20 rounded-md sm:block" />
          </div>
        </div>
      </div>
    </template>

    <!-- Pricing Cards Skeleton -->
    <template v-else-if="variant === 'pricing'">
      <div class="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs">
        <BaseSkeleton class="h-4 w-48 rounded-md" />
        <BaseSkeleton class="mt-2 h-3 w-80 max-w-full rounded-md" />
      </div>

      <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="c in 3"
          :key="c"
          class="space-y-4 rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs"
        >
          <div class="flex items-center justify-between">
            <BaseSkeleton class="h-5 w-14 rounded-full" />
            <BaseSkeleton class="h-5 w-20 rounded-full" />
          </div>
          <div v-for="f in 4" :key="f" class="space-y-1.5">
            <BaseSkeleton class="h-2.5 w-20 rounded-md" />
            <BaseSkeleton class="h-9 w-full rounded-xl" />
          </div>
          <div class="border-t border-slate-100 pt-3">
            <BaseSkeleton class="h-10 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </template>

    <!-- Policy Editor Skeleton -->
    <template v-else-if="variant === 'policy'">
      <div class="flex gap-2 rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-xs">
        <BaseSkeleton class="h-9 w-36 rounded-xl" />
        <BaseSkeleton class="h-9 w-32 rounded-xl" />
      </div>
      <div class="space-y-4 rounded-2xl border border-slate-200/85 bg-white p-6 shadow-xs">
        <div class="grid gap-4 sm:grid-cols-3">
          <BaseSkeleton class="h-10 w-full rounded-xl sm:col-span-2" />
          <BaseSkeleton class="h-10 w-full rounded-xl" />
        </div>
        <BaseSkeleton class="h-72 w-full rounded-xl" />
        <div class="flex justify-end">
          <BaseSkeleton class="h-10 w-36 rounded-xl" />
        </div>
      </div>
    </template>

    <!-- Admins Form + Table Skeleton -->
    <template v-else-if="variant === 'admins'">
      <div class="rounded-2xl border border-slate-200/85 bg-white p-6 shadow-xs">
        <BaseSkeleton class="h-4 w-36 rounded-md" />
        <BaseSkeleton class="mt-2 h-3 w-72 max-w-full rounded-md" />
        <div class="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <BaseSkeleton v-for="f in 6" :key="f" class="h-10 w-full rounded-xl" />
        </div>
      </div>

      <div class="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-xs">
        <div class="border-b border-slate-100 px-5 py-4">
          <BaseSkeleton class="h-4 w-40 rounded-md" />
        </div>
        <div class="divide-y divide-slate-100 px-5">
          <div v-for="r in rows" :key="r" class="flex items-center justify-between gap-4 py-4">
            <div class="space-y-2">
              <BaseSkeleton class="h-3.5 w-32 rounded-md" />
              <BaseSkeleton class="h-3 w-44 rounded-md" />
            </div>
            <BaseSkeleton class="hidden h-3.5 w-28 rounded-md sm:block" />
            <BaseSkeleton class="h-5 w-20 rounded-full" />
          </div>
        </div>
      </div>
    </template>

    <!-- Generic Table / Monitoring Skeleton -->
    <template v-else>
      <div
        v-if="summaryCards > 0"
        class="grid gap-4 sm:grid-cols-2"
        :class="summaryCards >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'"
      >
        <div
          v-for="s in summaryCards"
          :key="s"
          class="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-xs"
        >
          <div class="flex items-center justify-between">
            <BaseSkeleton class="h-3 w-24 rounded-md" />
            <BaseSkeleton class="h-4 w-4 rounded-md" />
          </div>
          <BaseSkeleton class="mt-3 h-7 w-16 rounded-lg" />
          <BaseSkeleton class="mt-2 h-3 w-28 rounded-md" />
        </div>
      </div>

      <div class="overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-xs">
        <div class="border-b border-slate-100 px-5 py-4">
          <BaseSkeleton class="h-4 w-40 rounded-md" />
          <BaseSkeleton class="mt-2 h-3 w-64 max-w-full rounded-md" />
        </div>
        <div class="divide-y divide-slate-100 px-5">
          <div v-for="r in rows" :key="r" class="flex items-center justify-between gap-4 py-4">
            <div class="space-y-2">
              <BaseSkeleton class="h-3.5 w-36 rounded-md" />
              <BaseSkeleton class="h-3 w-48 max-w-[60vw] rounded-md" />
            </div>
            <BaseSkeleton class="hidden h-5 w-16 rounded-full sm:block" />
            <BaseSkeleton class="hidden h-3.5 w-28 rounded-md md:block" />
            <BaseSkeleton class="h-7 w-20 rounded-lg" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
