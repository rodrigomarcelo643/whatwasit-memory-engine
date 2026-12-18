<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'

const props = withDefaults(
  defineProps<{
    currentPage: number
    totalItems: number
    pageSize?: number
  }>(),
  {
    pageSize: 6,
  },
)

const emit = defineEmits<{
  (e: 'update:currentPage', page: number): void
}>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.totalItems / props.pageSize)))

const rangeStart = computed(() =>
  props.totalItems === 0 ? 0 : (props.currentPage - 1) * props.pageSize + 1,
)

const rangeEnd = computed(() =>
  Math.min(props.currentPage * props.pageSize, props.totalItems),
)

const pages = computed(() =>
  Array.from({ length: totalPages.value }, (_, i) => i + 1),
)

function goToPage(page: number) {
  if (page < 1 || page > totalPages.value || page === props.currentPage) return
  emit('update:currentPage', page)
}
</script>

<template>
  <nav
    v-if="totalItems > 0"
    aria-label="Pagination"
    class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4"
  >
    <p class="text-xs font-medium text-slate-500">
      Showing <strong class="text-slate-800">{{ rangeStart }}–{{ rangeEnd }}</strong> of
      <strong class="text-slate-800">{{ totalItems }}</strong>
    </p>

    <div class="flex items-center gap-1.5">
      <BaseButton
        variant="icon"
        size="sm"
        aria-label="Previous page"
        :disabled="currentPage <= 1"
        @click="goToPage(currentPage - 1)"
      >
        <ChevronLeft class="h-4 w-4" />
      </BaseButton>

      <button
        v-for="page in pages"
        :key="page"
        type="button"
        :aria-current="page === currentPage ? 'page' : undefined"
        class="inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-[var(--radius-btn)] px-2.5 text-xs font-bold transition-all"
        :class="
          page === currentPage
            ? 'bg-gradient-to-r from-[var(--color-btn-primary-from)] via-[var(--color-btn-primary-via)] to-[var(--color-btn-primary-to)] text-white shadow-xs'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
        "
        @click="goToPage(page)"
      >
        {{ page }}
      </button>

      <BaseButton
        variant="icon"
        size="sm"
        aria-label="Next page"
        :disabled="currentPage >= totalPages"
        @click="goToPage(currentPage + 1)"
      >
        <ChevronRight class="h-4 w-4" />
      </BaseButton>
    </div>
  </nav>
</template>
