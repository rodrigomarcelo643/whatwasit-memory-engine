<script setup lang="ts">
import { computed, ref, type Component } from 'vue'
import { Eye, EyeOff } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    modelValue: string
    label: string
    id?: string
    type?: 'text' | 'email' | 'password' | 'search' | 'tel' | 'url'
    icon?: Component
    required?: boolean
    autocomplete?: string
    disabled?: boolean
    error?: string | null
    digitsOnly?: boolean
    maxlength?: number
    inputmode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search'
  }>(),
  {
    id: undefined,
    type: 'text',
    icon: undefined,
    required: false,
    autocomplete: undefined,
    disabled: false,
    error: null,
    digitsOnly: false,
    maxlength: undefined,
    inputmode: undefined,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'enter', event: KeyboardEvent): void
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const isFocused = ref(false)
const showPassword = ref(false)

const isFloating = computed(() => isFocused.value || props.modelValue.length > 0)
const resolvedType = computed(() =>
  props.type === 'password' ? (showPassword.value ? 'text' : 'password') : props.type,
)

function focus() {
  inputRef.value?.focus()
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    emit('enter', event)
    return
  }
  if (!props.digitsOnly) return
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const allowed = ['Backspace', 'Delete', 'Tab', 'Escape', 'ArrowLeft', 'ArrowRight', 'Home', 'End']
  if (allowed.includes(event.key)) return
  if (!/^\d$/.test(event.key)) {
    event.preventDefault()
  }
}

function handleInput(event: Event) {
  const target = event.target as HTMLInputElement
  let val = target.value
  if (props.digitsOnly) {
    val = val.replace(/\D/g, '')
  }
  if (props.maxlength !== undefined && val.length > props.maxlength) {
    val = val.slice(0, props.maxlength)
  }
  if (target.value !== val) {
    target.value = val
  }
  emit('update:modelValue', val)
}

defineExpose({ focus })
</script>

<template>
  <div class="w-full">
    <div
      class="group relative flex items-end border-b pb-2 pt-5 transition-colors duration-200"
      :class="
        error
          ? 'border-rose-400'
          : isFocused
            ? 'border-transparent'
            : 'border-[var(--color-input-border)] hover:border-slate-300'
      "
    >
      <!-- Left Icon -->
      <div
        v-if="icon"
        class="mr-3 mb-0.5 flex h-5 w-5 shrink-0 items-center justify-center transition-colors duration-200"
        :class="
          error
            ? 'text-rose-500'
            : isFocused
              ? 'text-[var(--color-input-focus)]'
              : 'text-[var(--color-input-icon)]'
        "
      >
        <component :is="icon" class="h-4.5 w-4.5" />
      </div>

      <!-- Input + Floating Label -->
      <div class="relative min-w-0 flex-1">
        <label
          :for="id"
          class="pointer-events-none absolute left-0 max-w-full origin-left truncate whitespace-nowrap font-medium transition-all duration-200 ease-out"
          :class="[
            isFloating
              ? '-top-4 text-xs font-semibold'
              : 'top-0.5 text-sm',
            error
              ? 'text-rose-600'
              : isFocused
                ? 'text-[var(--color-input-focus)]'
                : 'text-[var(--color-input-label)]',
          ]"
        >
          <span>{{ label }}</span>
          <span
            v-if="required"
            aria-hidden="true"
            class="ml-0.5 text-[var(--color-input-required)]"
          >
            *
          </span>
        </label>

        <input
          :id="id"
          ref="inputRef"
          :type="resolvedType"
          :value="modelValue"
          :autocomplete="autocomplete"
          :disabled="disabled"
          :required="required"
          :maxlength="maxlength"
          :inputmode="inputmode ?? (digitsOnly ? 'numeric' : undefined)"
          :pattern="digitsOnly ? '[0-9]*' : undefined"
          class="w-full bg-transparent text-sm font-medium text-[var(--color-input-text)] outline-none placeholder:text-transparent disabled:cursor-not-allowed disabled:opacity-60"
          @focus="isFocused = true"
          @blur="isFocused = false"
          @input="handleInput"
          @keydown="handleKeydown"
        />
      </div>

      <!-- Password Eye Toggle -->
      <button
        v-if="type === 'password'"
        type="button"
        :aria-label="showPassword ? 'Hide password' : 'Show password'"
        class="ml-2 mb-0.5 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-700 focus:outline-none"
        @click="showPassword = !showPassword"
      >
        <EyeOff v-if="showPassword" class="h-4.5 w-4.5" />
        <Eye v-else class="h-4.5 w-4.5" />
      </button>

      <!-- Animated Bottom Focus Line -->
      <span
        aria-hidden="true"
        class="pointer-events-none absolute right-0 -bottom-px left-0 h-[2px] origin-center rounded-full bg-gradient-to-r from-[var(--color-btn-primary-from)] via-[var(--color-btn-primary-via)] to-[var(--color-btn-primary-to)] transition-transform duration-300 ease-out"
        :class="isFocused && !error ? 'scale-x-100' : 'scale-x-0'"
      />
    </div>

    <p v-if="error" class="mt-1.5 text-xs font-medium text-rose-600">
      {{ error }}
    </p>
  </div>
</template>
