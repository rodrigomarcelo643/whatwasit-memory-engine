<script setup lang="ts">
import { computed, onErrorCaptured, ref } from 'vue'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  RotateCcw,
} from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    propagate?: boolean
    showDetails?: boolean
  }>(),
  {
    title: 'Something went wrong',
    description:
      'An unexpected error occurred in this section. Your locally saved memories remain safe.',
    propagate: false,
    showDetails: import.meta.env.DEV,
  },
)

const emit = defineEmits<{
  (e: 'error', payload: { error: Error; info: string }): void
  (e: 'reset'): void
}>()

const capturedError = ref<Error | null>(null)
const errorInfo = ref<string>('')
const retryKey = ref(0)
const detailsOpen = ref(false)
const copied = ref(false)

const errorMessage = computed(() => capturedError.value?.message || 'Unknown application error')
const errorStack = computed(() => capturedError.value?.stack || '')

onErrorCaptured((err, _instance, info) => {
  const normalized = err instanceof Error ? err : new Error(String(err))
  capturedError.value = normalized
  errorInfo.value = info
  emit('error', { error: normalized, info })

  if (import.meta.env.DEV) {
    console.error('[ErrorBoundary]', normalized, { info })
  }

  return props.propagate
})

function reset() {
  capturedError.value = null
  errorInfo.value = ''
  detailsOpen.value = false
  retryKey.value += 1
  emit('reset')
}

if (import.meta.hot) {
  import.meta.hot.on('vite:beforeUpdate', () => {
    if (capturedError.value) {
      reset()
    }
  })
}

function reloadPage() {
  window.location.reload()
}

async function copyErrorDetails() {
  const text = [
    `Error: ${errorMessage.value}`,
    errorInfo.value ? `Vue Info: ${errorInfo.value}` : '',
    errorStack.value ? `\nStack:\n${errorStack.value}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    copied.value = false
  }
}

defineExpose({ reset })
</script>

<template>
  <template v-if="capturedError">
    <slot
      name="fallback"
      :error="capturedError"
      :info="errorInfo"
      :reset="reset"
    >
      <section
        role="alert"
        aria-live="assertive"
        class="mx-auto my-10 max-w-xl px-4"
      >
        <div
          class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.12)] sm:p-8"
        >
          <!-- Header -->
          <div class="flex items-start gap-4">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-50 to-indigo-50 text-rose-600 ring-1 ring-rose-200/70"
            >
              <AlertTriangle class="h-5 w-5" />
            </div>

            <div class="min-w-0 flex-1">
              <h2 class="font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {{ title }}
              </h2>
              <p class="mt-1 text-sm leading-relaxed text-slate-600">
                {{ description }}
              </p>
            </div>
          </div>

          <!-- Actions -->
          <div class="mt-6 flex flex-wrap items-center gap-2.5">
            <BaseButton variant="primary" size="md" @click="reset">
              <RotateCcw class="h-4 w-4" />
              <span>Try Again</span>
            </BaseButton>

            <BaseButton variant="secondary" size="md" @click="reloadPage">
              <RefreshCw class="h-4 w-4 text-slate-500" />
              <span>Reload Page</span>
            </BaseButton>
          </div>

          <!-- Optional Technical Details -->
          <div v-if="showDetails" class="mt-6 border-t border-slate-100 pt-4">
            <div class="flex items-center justify-between gap-2">
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800"
                @click="detailsOpen = !detailsOpen"
              >
                <ChevronUp v-if="detailsOpen" class="h-4 w-4" />
                <ChevronDown v-else class="h-4 w-4" />
                <span>Technical details</span>
              </button>

              <button
                v-if="detailsOpen"
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                @click="copyErrorDetails"
              >
                <Check v-if="copied" class="h-3.5 w-3.5 text-emerald-600" />
                <Copy v-else class="h-3.5 w-3.5" />
                <span>{{ copied ? 'Copied' : 'Copy' }}</span>
              </button>
            </div>

            <div
              v-if="detailsOpen"
              class="mt-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3.5 font-mono text-xs text-slate-700"
            >
              <p class="font-semibold text-rose-700">{{ errorMessage }}</p>
              <p v-if="errorInfo" class="mt-1 text-slate-500">Lifecycle: {{ errorInfo }}</p>
              <pre
                v-if="errorStack"
                class="mt-2 max-h-48 overflow-auto whitespace-pre-wrap break-words text-[11px] leading-relaxed text-slate-600"
              >{{ errorStack }}</pre>
            </div>
          </div>
        </div>
      </section>
    </slot>
  </template>

  <div v-else :key="retryKey" class="contents">
    <slot />
  </div>
</template>
