<script setup lang="ts">
import type { Component } from 'vue'

export interface BaseTabItem {
  id: string
  label: string
  icon?: Component
  count?: number
}

defineProps<{
  modelValue: string
  tabs: BaseTabItem[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', id: string): void
}>()
</script>

<template>
  <div
    role="tablist"
    class="inline-flex items-center gap-6 border-b border-slate-200/90"
  >
    <button
      v-for="tab in tabs"
      :key="tab.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === tab.id"
      class="group relative inline-flex cursor-pointer items-center gap-1.5 pb-2.5 text-sm font-semibold transition-colors duration-200"
      :class="
        modelValue === tab.id
          ? 'text-slate-950'
          : 'text-slate-500 hover:text-slate-900'
      "
      @click="emit('update:modelValue', tab.id)"
    >
      <component
        :is="tab.icon"
        v-if="tab.icon"
        class="h-4 w-4 shrink-0 transition-colors"
        :class="
          modelValue === tab.id
            ? 'text-brand-indigo'
            : 'text-slate-400 group-hover:text-slate-600'
        "
      />
      <span>{{ tab.label }}</span>
      <span
        v-if="tab.count !== undefined"
        class="text-xs font-medium"
        :class="modelValue === tab.id ? 'text-brand-indigo' : 'text-slate-400'"
      >
        {{ tab.count }}
      </span>

      <!-- Active / hover bottom underline -->
      <span
        aria-hidden="true"
        class="pointer-events-none absolute right-0 -bottom-px left-0 h-[2.5px] origin-center rounded-full bg-gradient-to-r from-[var(--color-btn-primary-from)] via-[var(--color-btn-primary-via)] to-[var(--color-btn-primary-to)] transition-all duration-300"
        :class="
          modelValue === tab.id
            ? 'scale-x-100 opacity-100'
            : 'scale-x-0 opacity-0 group-hover:scale-x-75 group-hover:opacity-40'
        "
      />
    </button>
  </div>
</template>
