<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'rect' | 'circle' | 'pill' | 'text'
    lines?: number
  }>(),
  {
    variant: 'rect',
    lines: 1,
  },
)
</script>

<template>
  <div v-if="variant === 'text' && lines > 1" class="space-y-2" aria-hidden="true">
    <div
      v-for="idx in lines"
      :key="idx"
      class="skeleton-shimmer h-3 rounded-full"
      :class="idx === lines ? 'w-2/3' : 'w-full'"
    />
  </div>
  <div
    v-else
    aria-hidden="true"
    class="skeleton-shimmer"
    :class="{
      'rounded-xl': variant === 'rect',
      'rounded-full': variant === 'circle' || variant === 'pill',
      'h-3 rounded-full': variant === 'text',
    }"
  />
</template>
