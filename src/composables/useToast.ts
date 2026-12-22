import { ref } from 'vue'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: string
  variant: ToastVariant
  title?: string
  message: string
  durationMs: number
}

const toasts = ref<ToastItem[]>([])
const timers = new Map<string, ReturnType<typeof setTimeout>>()

function dismissToast(id: string) {
  const timer = timers.get(id)
  if (timer) {
    clearTimeout(timer)
    timers.delete(id)
  }
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

function pushToast(
  message: string,
  variant: ToastVariant = 'info',
  options?: { title?: string; durationMs?: number },
) {
  const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const durationMs = options?.durationMs ?? (variant === 'error' ? 4500 : 3200)

  // Keep stack tidy (max 4 visible at once)
  if (toasts.value.length >= 4) {
    const oldest = toasts.value[0]
    if (oldest) dismissToast(oldest.id)
  }

  toasts.value.push({
    id,
    variant,
    title: options?.title,
    message,
    durationMs,
  })

  const timer = setTimeout(() => dismissToast(id), durationMs)
  timers.set(id, timer)
  return id
}

export function useToast() {
  return {
    toasts,
    dismissToast,
    showToast: pushToast,
    success: (message: string, title?: string) => pushToast(message, 'success', { title }),
    error: (message: string, title?: string) => pushToast(message, 'error', { title }),
    warning: (message: string, title?: string) => pushToast(message, 'warning', { title }),
    info: (message: string, title?: string) => pushToast(message, 'info', { title }),
  }
}
