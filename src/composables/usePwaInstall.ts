import { computed, ref } from 'vue'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const deferredPrompt = ref<BeforeInstallPromptEvent | null>(null)
const isInstalled = ref(false)
let initialized = false

function initPwaInstallListeners() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  isInstalled.value =
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean((navigator as unknown as { standalone?: boolean }).standalone)

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt.value = e as BeforeInstallPromptEvent
  })

  window.addEventListener('appinstalled', () => {
    isInstalled.value = true
    deferredPrompt.value = null
  })
}

export function usePwaInstall() {
  initPwaInstallListeners()

  const canInstall = computed(() => Boolean(deferredPrompt.value) && !isInstalled.value)

  async function triggerInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!deferredPrompt.value) return 'unavailable'
    await deferredPrompt.value.prompt()
    const choice = await deferredPrompt.value.userChoice
    if (choice.outcome === 'accepted') {
      isInstalled.value = true
      deferredPrompt.value = null
    }
    return choice.outcome
  }

  return {
    canInstall,
    isInstalled,
    triggerInstall,
  }
}
