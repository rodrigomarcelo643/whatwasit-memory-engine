<script setup lang="ts">
import { computed } from 'vue'
import { Loader2 } from 'lucide-vue-next'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'inverse' | 'icon'
export type ButtonSize = 'sm' | 'md' | 'lg'

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant
    size?: ButtonSize
    type?: 'button' | 'submit' | 'reset'
    href?: string
    fullWidth?: boolean
    loading?: boolean
    disabled?: boolean
    sheen?: boolean
  }>(),
  {
    variant: 'primary',
    size: 'md',
    type: 'button',
    href: undefined,
    fullWidth: false,
    loading: false,
    disabled: false,
    sheen: false,
  },
)

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'relative overflow-hidden bg-gradient-to-r from-[var(--color-btn-primary-from)] via-[var(--color-btn-primary-via)] to-[var(--color-btn-primary-to)] text-white shadow-[0_6px_16px_-4px_rgba(59,130,246,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] ring-1 ring-brand-indigo/20 hover:-translate-y-[1px] hover:shadow-[0_10px_22px_-6px_rgba(124,58,237,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-[1.04] active:translate-y-0 focus-visible:ring-brand-purple/60 focus-visible:ring-offset-2',
  secondary:
    'border border-[var(--color-btn-secondary-border)] bg-[var(--color-btn-secondary-bg)] text-[var(--color-btn-secondary-text)] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-[var(--color-btn-secondary-hover-border)] hover:bg-[var(--color-btn-secondary-hover-bg)]/50 hover:text-[var(--color-btn-secondary-hover-text)] focus-visible:ring-brand-indigo/40',
  ghost:
    'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-950 focus-visible:ring-brand-indigo/40',
  inverse:
    'bg-white text-slate-950 shadow-md hover:-translate-y-0.5 hover:bg-indigo-50 active:translate-y-0 focus-visible:ring-white/70',
  icon:
    'border border-[var(--color-btn-secondary-border)] bg-[var(--color-btn-secondary-bg)] text-slate-600 shadow-2xs hover:border-[var(--color-btn-secondary-hover-border)] hover:bg-[var(--color-btn-secondary-hover-bg)]/50 hover:text-[var(--color-btn-secondary-hover-text)] focus-visible:ring-brand-indigo/40',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
}

const iconSizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 w-8 p-0',
  md: 'h-9 w-9 p-0',
  lg: 'h-10 w-10 p-0',
}

const computedClasses = computed(() => [
  'group inline-flex cursor-pointer items-center justify-center rounded-[var(--radius-btn)] font-semibold transition-all duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0',
  variantClasses[props.variant],
  props.variant === 'icon' ? iconSizeClasses[props.size] : sizeClasses[props.size],
  props.fullWidth ? 'w-full' : '',
])
</script>

<template>
  <a
    v-if="href"
    :href="href"
    :class="computedClasses"
  >
    <slot />
  </a>

  <button
    v-else
    :type="type"
    :disabled="disabled || loading"
    :class="computedClasses"
  >
    <!-- Optional glossy hover sheen for primary buttons -->
    <span
      v-if="sheen && variant === 'primary'"
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
    />

    <Loader2 v-if="loading" class="relative h-4 w-4 animate-spin" />
    <slot />
  </button>
</template>
