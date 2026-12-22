<script setup lang="ts">
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-vue-next'
import { useToast, type ToastVariant } from '@/composables/useToast'

const { toasts, dismissToast } = useToast()

const variantConfig: Record<
  ToastVariant,
  {
    icon: typeof CheckCircle2
    containerClass: string
    iconClass: string
  }
> = {
  success: {
    icon: CheckCircle2,
    containerClass: 'border-emerald-200/90 bg-white/95 text-slate-900',
    iconClass: 'bg-emerald-50 text-emerald-600',
  },
  error: {
    icon: XCircle,
    containerClass: 'border-rose-200/90 bg-white/95 text-slate-900',
    iconClass: 'bg-rose-50 text-rose-600',
  },
  warning: {
    icon: AlertTriangle,
    containerClass: 'border-amber-200/90 bg-white/95 text-slate-900',
    iconClass: 'bg-amber-50 text-amber-600',
  },
  info: {
    icon: Info,
    containerClass: 'border-indigo-200/90 bg-white/95 text-slate-900',
    iconClass: 'bg-indigo-50 text-brand-indigo',
  },
}
</script>

<template>
  <Teleport to="body">
    <div
      aria-live="polite"
      class="pointer-events-none fixed top-4 right-4 z-[120] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:top-5 sm:right-5"
    >
      <TransitionGroup
        enter-active-class="transition duration-250 ease-out"
        enter-from-class="-translate-y-2 opacity-0 scale-95"
        enter-to-class="translate-y-0 opacity-100 scale-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="translate-y-0 opacity-100 scale-100"
        leave-to-class="translate-x-4 opacity-0 scale-95"
      >
        <div
          v-for="toast in toasts"
          :key="toast.id"
          role="status"
          class="pointer-events-auto flex items-start gap-3 rounded-2xl border px-3.5 py-3 shadow-[0_18px_45px_-16px_rgba(15,23,42,0.28)] backdrop-blur-xl"
          :class="variantConfig[toast.variant].containerClass"
        >
          <span
            class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
            :class="variantConfig[toast.variant].iconClass"
          >
            <component :is="variantConfig[toast.variant].icon" class="h-4 w-4" />
          </span>

          <div class="min-w-0 flex-1">
            <p v-if="toast.title" class="text-xs font-extrabold tracking-tight text-slate-950">
              {{ toast.title }}
            </p>
            <p class="text-xs font-medium leading-snug text-slate-700">
              {{ toast.message }}
            </p>
          </div>

          <button
            type="button"
            aria-label="Dismiss notification"
            class="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            @click="dismissToast(toast.id)"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
