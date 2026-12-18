<script setup lang="ts">
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'

export type SkeletonVariant =
  | 'sidebar'
  | 'navbar'
  | 'library'
  | 'board'
  | 'recall'
  | 'collections'
  | 'connections'
  | 'resurfacing'
  | 'settings'

defineProps<{
  variant: SkeletonVariant
  collapsed?: boolean
}>()
</script>

<template>
  <!-- ==================== SIDEBAR SKELETON ==================== -->
  <aside
    v-if="variant === 'sidebar'"
    aria-label="Loading navigation"
    class="hidden h-screen shrink-0 flex-col justify-between border-r border-slate-200/85 bg-white lg:sticky lg:top-0 lg:flex"
    :class="collapsed ? 'w-[76px] items-center py-4' : 'w-[264px] p-4'"
  >
    <div class="w-full space-y-6">
      <!-- Brand Header -->
      <div class="flex items-center gap-2.5" :class="collapsed ? 'justify-center' : 'px-1'">
        <BaseSkeleton class="h-9 w-9 shrink-0 rounded-xl" />
        <BaseSkeleton v-if="!collapsed" class="h-5 w-28 rounded-lg" />
      </div>

      <!-- Quick Capture Button -->
      <div :class="collapsed ? 'flex justify-center' : ''">
        <BaseSkeleton :class="collapsed ? 'h-10 w-10 rounded-xl' : 'h-10 w-full rounded-xl'" />
      </div>

      <!-- Primary Nav Rows -->
      <div class="space-y-2">
        <div
          v-for="i in 6"
          :key="`snav-${i}`"
          class="flex items-center gap-2.5"
          :class="collapsed ? 'justify-center' : 'px-1'"
        >
          <BaseSkeleton class="h-8 w-8 shrink-0 rounded-xl" />
          <BaseSkeleton v-if="!collapsed" class="h-3.5 flex-1 rounded-full" />
        </div>
      </div>

      <!-- Vault Spaces -->
      <div v-if="!collapsed" class="space-y-2.5 pt-2">
        <BaseSkeleton class="ml-1 h-2.5 w-20 rounded-full" />
        <div v-for="i in 4" :key="`sspace-${i}`" class="flex items-center gap-2.5 px-1">
          <BaseSkeleton variant="circle" class="h-4 w-4 shrink-0" />
          <BaseSkeleton class="h-3 w-28 rounded-full" />
        </div>
      </div>
    </div>

    <!-- Bottom Sync + Profile Footer Card -->
    <div
      class="w-full rounded-2xl border border-slate-200/75 bg-slate-50/70"
      :class="collapsed ? 'flex flex-col items-center gap-2 p-2' : 'p-2.5'"
    >
      <div
        class="flex items-center border-b border-slate-200/60 pb-2"
        :class="collapsed ? 'justify-center' : 'justify-between'"
      >
        <BaseSkeleton :class="collapsed ? 'h-6 w-6 rounded-lg' : 'h-4 w-20 rounded-full'" />
        <BaseSkeleton v-if="!collapsed" class="h-3 w-14 rounded-full" />
      </div>
      <div class="mt-2 flex items-center gap-2.5" :class="collapsed ? 'justify-center' : ''">
        <BaseSkeleton class="h-8 w-8 shrink-0 rounded-xl" />
        <div v-if="!collapsed" class="flex-1 space-y-1.5">
          <BaseSkeleton class="h-3 w-24 rounded-full" />
          <BaseSkeleton class="h-2.5 w-32 rounded-full" />
        </div>
      </div>
    </div>
  </aside>

  <!-- ==================== NAVBAR SKELETON ==================== -->
  <header
    v-else-if="variant === 'navbar'"
    aria-label="Loading header"
    class="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8"
  >
    <div class="flex items-center gap-3">
      <BaseSkeleton class="h-8 w-8 rounded-xl lg:hidden" />
      <BaseSkeleton class="h-4 w-32 rounded-full sm:w-44" />
    </div>

    <div class="hidden max-w-md flex-1 md:block">
      <BaseSkeleton class="h-9 w-full rounded-xl" />
    </div>

    <div class="flex items-center gap-2.5">
      <BaseSkeleton variant="pill" class="hidden h-8 w-24 sm:block" />
      <BaseSkeleton class="h-8 w-8 rounded-xl" />
      <BaseSkeleton class="h-8 w-8 rounded-xl sm:w-28" />
    </div>
  </header>

  <!-- ==================== LIBRARY / SPACE VIEW SKELETON ==================== -->
  <div v-else-if="variant === 'library'" class="mx-auto w-full max-w-[1480px]" role="status" aria-label="Loading vault">
    <div class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-4">
        <BaseSkeleton class="h-7 w-48 rounded-lg" />
        <div class="flex gap-5">
          <BaseSkeleton class="h-5 w-16 rounded-full" />
          <BaseSkeleton class="h-5 w-16 rounded-full" />
          <BaseSkeleton class="h-5 w-24 rounded-full" />
        </div>
      </div>
      <div class="grid w-full grid-cols-2 gap-4 sm:w-[340px]">
        <BaseSkeleton class="h-10 w-full rounded-xl" />
        <BaseSkeleton class="h-10 w-full rounded-xl" />
      </div>
    </div>

    <div class="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="i in 6"
        :key="`lib-${i}`"
        class="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5"
      >
        <BaseSkeleton class="aspect-[16/10] w-full rounded-xl" />
        <div class="mt-3.5 flex items-center justify-between">
          <BaseSkeleton variant="pill" class="h-5 w-20" />
          <BaseSkeleton class="h-3 w-12 rounded-full" />
        </div>
        <BaseSkeleton class="mt-3 h-4 w-3/4 rounded-full" />
        <BaseSkeleton variant="text" :lines="2" class="mt-2.5" />
      </div>
    </div>
  </div>

  <!-- ==================== VAULT BOARD SKELETON ==================== -->
  <div v-else-if="variant === 'board'" class="mx-auto w-full max-w-[1440px]" role="status" aria-label="Loading vault board">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-2">
        <BaseSkeleton class="h-7 w-40 rounded-lg" />
        <BaseSkeleton class="h-3.5 w-64 rounded-full" />
      </div>
      <div class="grid w-full grid-cols-2 gap-4 sm:w-[320px]">
        <BaseSkeleton class="h-10 w-full rounded-xl" />
        <BaseSkeleton class="h-10 w-full rounded-xl" />
      </div>
    </div>

    <div class="mt-6 rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-7">
      <BaseSkeleton class="mb-4 h-4 w-48 rounded-full" />
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="lane in 4"
          :key="`lane-${lane}`"
          class="space-y-3 rounded-2xl border border-slate-200/75 bg-slate-50/60 p-3.5"
        >
          <BaseSkeleton class="h-9 w-full rounded-xl" />
          <div v-for="c in 2" :key="`lc-${lane}-${c}`" class="rounded-2xl border border-slate-200/70 bg-white p-2.5">
            <BaseSkeleton class="aspect-[16/10] w-full rounded-xl" />
            <BaseSkeleton class="mt-2.5 h-3.5 w-3/4 rounded-full" />
            <BaseSkeleton class="mt-1.5 h-2.5 w-1/2 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ==================== RECALL SEARCH SKELETON ==================== -->
  <div v-else-if="variant === 'recall'" class="mx-auto w-full max-w-[1480px]" role="status" aria-label="Loading recall search">
    <BaseSkeleton class="h-7 w-44 rounded-lg" />
    <BaseSkeleton class="mt-5 h-14 w-full rounded-2xl" />
    <div class="mt-6 space-y-3.5">
      <div
        v-for="i in 4"
        :key="`rec-${i}`"
        class="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center"
      >
        <BaseSkeleton class="h-32 w-full shrink-0 rounded-xl sm:h-24 sm:w-32" />
        <div class="flex-1 space-y-2.5">
          <div class="flex gap-2">
            <BaseSkeleton variant="pill" class="h-5 w-20" />
            <BaseSkeleton variant="pill" class="h-5 w-24" />
          </div>
          <BaseSkeleton class="h-5 w-2/3 rounded-full" />
          <BaseSkeleton variant="text" :lines="2" />
        </div>
      </div>
    </div>
  </div>

  <!-- ==================== COLLECTIONS SKELETON ==================== -->
  <div v-else-if="variant === 'collections'" class="mx-auto w-full max-w-[1480px]" role="status" aria-label="Loading collections">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-4">
        <BaseSkeleton class="h-7 w-36 rounded-lg" />
        <div class="flex gap-5">
          <BaseSkeleton class="h-5 w-14 rounded-full" />
          <BaseSkeleton class="h-5 w-20 rounded-full" />
          <BaseSkeleton class="h-5 w-24 rounded-full" />
        </div>
      </div>
      <BaseSkeleton class="h-9 w-36 rounded-xl" />
    </div>

    <div class="mt-7 grid gap-5 sm:grid-cols-2">
      <div
        v-for="i in 4"
        :key="`col-${i}`"
        class="rounded-3xl border border-slate-200/80 bg-white p-4"
      >
        <div class="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100/80 p-1.5">
          <BaseSkeleton class="aspect-[4/3] w-full rounded-xl" />
          <BaseSkeleton class="aspect-[4/3] w-full rounded-xl" />
          <BaseSkeleton class="aspect-[4/3] w-full rounded-xl" />
        </div>
        <div class="mt-4 space-y-2 px-1">
          <BaseSkeleton class="h-5 w-44 rounded-full" />
          <BaseSkeleton class="h-3 w-3/4 rounded-full" />
        </div>
        <div class="mt-4 flex items-center justify-between border-t border-slate-100 px-1 pt-3">
          <BaseSkeleton class="h-3.5 w-20 rounded-full" />
          <BaseSkeleton class="h-3.5 w-24 rounded-full" />
        </div>
      </div>
    </div>
  </div>

  <!-- ==================== CONNECTIONS SKELETON ==================== -->
  <div v-else-if="variant === 'connections'" class="mx-auto w-full max-w-[1480px]" role="status" aria-label="Loading connections">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-4">
        <BaseSkeleton class="h-7 w-52 rounded-lg" />
        <div class="flex gap-5">
          <BaseSkeleton class="h-5 w-24 rounded-full" />
          <BaseSkeleton class="h-5 w-28 rounded-full" />
          <BaseSkeleton class="h-5 w-24 rounded-full" />
        </div>
      </div>
      <BaseSkeleton class="h-9 w-36 rounded-xl" />
    </div>

    <div class="mt-7 space-y-5">
      <div
        v-for="i in 2"
        :key="`conn-${i}`"
        class="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6"
      >
        <div class="flex items-center justify-between gap-3">
          <div class="space-y-2">
            <BaseSkeleton class="h-5 w-48 rounded-full" />
            <BaseSkeleton class="h-3 w-32 rounded-full" />
          </div>
          <BaseSkeleton class="h-8 w-36 rounded-xl" />
        </div>
        <div class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="n in 3"
            :key="`cn-${i}-${n}`"
            class="flex items-center gap-3 rounded-2xl border border-slate-200/75 bg-slate-50/60 p-3"
          >
            <BaseSkeleton class="h-14 w-16 shrink-0 rounded-xl" />
            <div class="flex-1 space-y-2">
              <BaseSkeleton variant="pill" class="h-4 w-16" />
              <BaseSkeleton class="h-3.5 w-3/4 rounded-full" />
              <BaseSkeleton class="h-2.5 w-1/2 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ==================== RESURFACING SKELETON ==================== -->
  <div v-else-if="variant === 'resurfacing'" class="mx-auto w-full max-w-[1480px]" role="status" aria-label="Loading resurfacing">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div class="space-y-4">
        <BaseSkeleton class="h-7 w-52 rounded-lg" />
        <div class="flex gap-5">
          <BaseSkeleton class="h-5 w-16 rounded-full" />
          <BaseSkeleton class="h-5 w-20 rounded-full" />
          <BaseSkeleton class="h-5 w-20 rounded-full" />
        </div>
      </div>
      <BaseSkeleton class="h-10 w-full rounded-xl sm:w-44" />
    </div>

    <div class="mt-7 space-y-3.5">
      <div
        v-for="i in 3"
        :key="`res-${i}`"
        class="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex items-center gap-3.5">
          <BaseSkeleton class="h-14 w-16 shrink-0 rounded-xl" />
          <div class="space-y-2">
            <BaseSkeleton variant="pill" class="h-4 w-28" />
            <BaseSkeleton class="h-4 w-64 rounded-full" />
          </div>
        </div>
        <div class="flex gap-2">
          <BaseSkeleton class="h-8 w-16 rounded-xl" />
          <BaseSkeleton class="h-8 w-20 rounded-xl" />
        </div>
      </div>
    </div>
  </div>

  <!-- ==================== SETTINGS SKELETON ==================== -->
  <div v-else class="mx-auto w-full max-w-6xl space-y-5" role="status" aria-label="Loading settings">
    <BaseSkeleton class="h-7 w-44 rounded-lg" />
    <div
      v-for="i in 3"
      :key="`set-${i}`"
      class="rounded-3xl border border-slate-200/80 bg-white p-6"
    >
      <BaseSkeleton class="h-5 w-40 rounded-full" />
      <BaseSkeleton variant="text" :lines="2" class="mt-3" />
      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <BaseSkeleton class="h-10 w-full rounded-xl" />
        <BaseSkeleton class="h-10 w-full rounded-xl" />
      </div>
    </div>
  </div>
</template>
