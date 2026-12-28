<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    page: number
    pageSize: number
    total: number
    itemLabel?: string
  }>(),
  {
    itemLabel: 'items',
  },
)

const emit = defineEmits<{
  (e: 'update:page', value: number): void
}>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

const startItem = computed(() =>
  props.total === 0 ? 0 : (props.page - 1) * props.pageSize + 1,
)

const endItem = computed(() => Math.min(props.total, props.page * props.pageSize))

const visiblePages = computed(() => {
  const total = totalPages.value
  const current = props.page
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages = new Set<number>([1, total, current])
  if (current > 1) pages.add(current - 1)
  if (current < total) pages.add(current + 1)
  return Array.from(pages).sort((a, b) => a - b)
})

function goTo(next: number) {
  const clamped = Math.min(totalPages.value, Math.max(1, next))
  if (clamped !== props.page) {
    emit('update:page', clamped)
  }
}
</script>

<template>
  <div
    v-if="total > 0"
    class="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs sm:flex-row sm:px-5"
  >
    <p class="font-medium text-slate-500">
      Showing
      <span class="font-bold text-slate-800">{{ startItem }}&ndash;{{ endItem }}</span>
      of
      <span class="font-bold text-slate-800">{{ total.toLocaleString() }}</span>
      {{ itemLabel }}
    </p>

    <div class="flex items-center gap-1.5">
      <button
        type="button"
        :disabled="page <= 1"
        aria-label="Previous page"
        class="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45"
        @click="goTo(page - 1)"
      >
        <ChevronLeft class="h-3.5 w-3.5" />
        <span class="hidden sm:inline">Prev</span>
      </button>

      <!-- Mobile compact indicator -->
      <span class="px-2 font-semibold text-slate-600 sm:hidden">
        {{ page }} / {{ totalPages }}
      </span>

      <!-- Desktop page buttons -->
      <div class="hidden items-center gap-1 sm:flex">
        <template v-for="(p, idx) in visiblePages" :key="p">
          <span
            v-if="idx > 0 && p - (visiblePages[idx - 1] ?? 0) > 1"
            class="px-1 text-slate-400"
          >
            &hellip;
          </span>
          <button
            type="button"
            class="inline-flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-lg px-2 font-bold transition-colors"
            :class="
              p === page
                ? 'bg-brand-indigo text-white shadow-2xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            "
            @click="goTo(p)"
          >
            {{ p }}
          </button>
        </template>
      </div>

      <button
        type="button"
        :disabled="page >= totalPages"
        aria-label="Next page"
        class="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-45"
        @click="goTo(page + 1)"
      >
        <span class="hidden sm:inline">Next</span>
        <ChevronRight class="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
</template>
