<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { animate } from 'framer-motion/dom'
import { Check, ChevronDown } from 'lucide-vue-next'
import type { BaseSelectOption } from '@/@types/ui'

export type { BaseSelectOption }

const props = withDefaults(
  defineProps<{
    modelValue: string
    options: BaseSelectOption[]
    label?: string
    id?: string
    icon?: Component
    disabled?: boolean
  }>(),
  {
    label: undefined,
    id: undefined,
    icon: undefined,
    disabled: false,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const rootRef = ref<HTMLElement | null>(null)
const menuRef = ref<HTMLElement | null>(null)
const isOpen = ref(false)

const selectedOption = computed(
  () => props.options.find((opt) => opt.value === props.modelValue) ?? props.options[0],
)

function toggleOpen() {
  if (props.disabled) return
  isOpen.value = !isOpen.value
}

function selectOption(value: string) {
  emit('update:modelValue', value)
  isOpen.value = false
}

function handleOutsideClick(event: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value) {
    isOpen.value = false
  }
}

watch(isOpen, async (open) => {
  if (!open) return
  await nextTick()
  if (menuRef.value) {
    animate(
      menuRef.value,
      { opacity: [0, 1], y: [-6, 0], scale: [0.97, 1] },
      { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
    )
  }
})

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideClick)
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleOutsideClick)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="rootRef" class="relative w-full">
    <!-- Clean Bottom-Border Trigger (label always floats above selected option — zero overlap) -->
    <button
      :id="id"
      type="button"
      role="combobox"
      :aria-expanded="isOpen"
      :disabled="disabled"
      class="group relative flex w-full cursor-pointer items-end border-b text-left transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      :class="[
        label ? 'pt-4 pb-1.5' : 'py-1.5',
        isOpen
          ? 'border-transparent'
          : 'border-[var(--color-input-border)] hover:border-slate-300',
      ]"
      @click="toggleOpen"
    >
      <!-- Left Icon -->
      <span
        v-if="icon"
        class="mr-2.5 mb-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center transition-colors"
        :class="isOpen ? 'text-[var(--color-input-focus)]' : 'text-[var(--color-input-icon)]'"
      >
        <component :is="icon" class="h-4 w-4" />
      </span>

      <span class="relative min-w-0 flex-1">
        <!-- Always cleanly floated label when an option is displayed -->
        <span
          v-if="label"
          class="pointer-events-none absolute -top-3.5 left-0 text-[11px] font-semibold transition-colors"
          :class="isOpen ? 'text-[var(--color-input-focus)]' : 'text-[var(--color-input-label)]'"
        >
          {{ label }}
        </span>

        <span class="block truncate pr-6 text-sm font-semibold text-[var(--color-input-text)]">
          {{ selectedOption?.label ?? '' }}
        </span>

        <ChevronDown
          class="pointer-events-none absolute top-1/2 right-0 h-4 w-4 -translate-y-1/2 text-slate-400 transition-transform duration-200"
          :class="isOpen ? 'rotate-180 text-[var(--color-input-focus)]' : ''"
        />
      </span>

      <!-- Animated Bottom Focus Line -->
      <span
        aria-hidden="true"
        class="pointer-events-none absolute right-0 -bottom-px left-0 h-[2px] origin-center rounded-full bg-gradient-to-r from-[var(--color-btn-primary-from)] via-[var(--color-btn-primary-via)] to-[var(--color-btn-primary-to)] transition-transform duration-300 ease-out"
        :class="isOpen ? 'scale-x-100' : 'scale-x-0'"
      />
    </button>

    <!-- Custom Polished Dropdown Menu -->
    <div
      v-if="isOpen"
      ref="menuRef"
      role="listbox"
      class="absolute right-0 left-0 z-50 mt-2 max-h-60 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-[0_18px_42px_-12px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/5"
    >
      <button
        v-for="opt in options"
        :key="opt.value"
        type="button"
        role="option"
        :aria-selected="opt.value === modelValue"
        class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors"
        :class="
          opt.value === modelValue
            ? 'bg-indigo-50/90 text-brand-deep'
            : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-950'
        "
        @click="selectOption(opt.value)"
      >
        <span class="truncate">{{ opt.label }}</span>
        <Check
          v-if="opt.value === modelValue"
          class="h-3.5 w-3.5 shrink-0 text-brand-indigo"
        />
      </button>
    </div>
  </div>
</template>
