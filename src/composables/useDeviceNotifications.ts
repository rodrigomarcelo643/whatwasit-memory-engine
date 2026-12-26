import { computed, ref } from 'vue'
import type { Router } from 'vue-router'
import mainLogo from '@/assets/logo/main_logo.png'
import { useToast } from '@/composables/useToast'
import { useVaultStore } from '@/composables/useVaultStore'

const PREF_KEY = 'whatwasit_device_notifications_v1'
const LAST_NOTIFIED_KEY = 'whatwasit_resurfacing_notified_v1'

const isElectron = () => Boolean(typeof window !== 'undefined' && window.whatwasitElectron?.isElectron)

function loadEnabledPref(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const raw = localStorage.getItem(PREF_KEY)
    if (raw === '1') return true
    if (raw === '0') return false
    // Default ON for native Electron desktop app, opt-in on Web/Mobile browser
    return isElectron()
  } catch {
    return isElectron()
  }
}

function saveEnabledPref(val: boolean) {
  try {
    localStorage.setItem(PREF_KEY, val ? '1' : '0')
  } catch {
    // Ignore
  }
}

function getNotifiedMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LAST_NOTIFIED_KEY)
    return raw ? (JSON.parse(raw) as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function markReminderNotified(id: string) {
  try {
    const map = getNotifiedMap()
    map[id] = Date.now()
    localStorage.setItem(LAST_NOTIFIED_KEY, JSON.stringify(map))
  } catch {
    // Ignore
  }
}

function getCadenceCooldownMs(cadence: string): number | null {
  const lower = cadence.toLowerCase()
  if (lower.includes('manual') || lower === 'off') return null
  if (lower.includes('daily')) return 24 * 60 * 60 * 1000
  if (lower.includes('month')) return 30 * 24 * 60 * 60 * 1000
  // Weekly default
  return 7 * 24 * 60 * 60 * 1000
}

const notificationsEnabled = ref<boolean>(loadEnabledPref())
const permissionState = ref<'granted' | 'denied' | 'default' | 'unsupported'>(
  typeof window === 'undefined'
    ? 'unsupported'
    : isElectron()
      ? 'granted'
      : 'Notification' in window
        ? Notification.permission
        : 'unsupported',
)

let checkTimer: ReturnType<typeof setInterval> | null = null
let electronNavUnsub: (() => void) | null = null
let activeRouter: Router | null = null

export function useDeviceNotifications() {
  const toast = useToast()
  const { activeReminders, resurfacingFrequency } = useVaultStore()

  const isSupported = computed(
    () => isElectron() || (typeof window !== 'undefined' && 'Notification' in window),
  )

  async function notifyDevice(payload: {
    title: string
    body: string
    route?: string
    tag?: string
  }): Promise<boolean> {
    const electron = typeof window !== 'undefined' ? window.whatwasitElectron : undefined
    if (electron?.isElectron && electron.notifyDevice) {
      return await electron.notifyDevice({
        title: payload.title,
        body: payload.body,
        route: payload.route || '/dashboard/resurfacing',
      })
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false
    }

    if (Notification.permission !== 'granted') {
      return false
    }

    try {
      const n = new Notification(payload.title, {
        body: payload.body,
        icon: mainLogo,
        tag: payload.tag,
      })
      n.onclick = () => {
        window.focus()
        if (payload.route && activeRouter) {
          void activeRouter.push(payload.route)
        }
        n.close()
      }
      return true
    } catch {
      return false
    }
  }

  async function toggleDeviceNotifications(): Promise<boolean> {
    if (!isSupported.value) {
      toast.warning('Device notifications are not supported in this browser.')
      return false
    }

    if (notificationsEnabled.value) {
      notificationsEnabled.value = false
      saveEnabledPref(false)
      toast.info('On-device resurfacing alerts paused.')
      return false
    }

    // Request browser notification permission if not Electron
    if (!isElectron() && 'Notification' in window) {
      if (Notification.permission === 'denied') {
        permissionState.value = 'denied'
        toast.warning(
          'Notifications are blocked in your browser site settings. Allow them to receive on-device reminders.',
        )
        return false
      }
      if (Notification.permission !== 'granted') {
        const res = await Notification.requestPermission()
        permissionState.value = res
        if (res !== 'granted') {
          toast.info('Permission not granted — reminders will stay inside the app.')
          return false
        }
      }
    }

    notificationsEnabled.value = true
    permissionState.value = 'granted'
    saveEnabledPref(true)
    toast.success('On-device alerts enabled for Memory Resurfacing & Reminders.', 'Device Alerts ON')
    return true
  }

  async function sendTestNotification() {
    if (!notificationsEnabled.value) {
      const enabled = await toggleDeviceNotifications()
      if (!enabled) return
    }

    const first = activeReminders.value[0]
    const ok = await notifyDevice({
      title: 'Memory Resurfacing',
      body: first
        ? `${first.prompt} (${first.meta})`
        : 'Your WhatWasIT? on-device reminders are active and ready.',
      route: first?.targetRoute || '/dashboard/resurfacing',
      tag: 'whatwasit-resurfacing-test',
    })

    if (ok) {
      toast.success('Sent an on-device notification.', 'Test Sent')
    } else {
      toast.warning('Could not trigger OS notification — check your device notification permissions.')
    }
  }

  async function checkAndNotifyResurfacing() {
    if (!notificationsEnabled.value) return
    const cooldownMs = getCadenceCooldownMs(resurfacingFrequency.value)
    if (cooldownMs === null) return

    const list = activeReminders.value
    if (list.length === 0) return

    const notifiedMap = getNotifiedMap()
    const now = Date.now()

    // Find at most 1 due reminder per check so we never spam the user
    const due = list.find((rem) => {
      const last = notifiedMap[rem.id] ?? 0
      return now - last >= cooldownMs
    })

    if (!due) return

    const sent = await notifyDevice({
      title: 'Memory Resurfacing',
      body: `${due.prompt}${due.meta ? ` · ${due.meta}` : ''}`,
      route: due.targetRoute || '/dashboard/resurfacing',
      tag: `whatwasit-rem-${due.id}`,
    })
    if (sent) {
      markReminderNotified(due.id)
    }
  }

  function startResurfacingNotifier(router: Router) {
    activeRouter = router

    const electron = typeof window !== 'undefined' ? window.whatwasitElectron : undefined
    if (electron?.isElectron && electron.onNavigate && !electronNavUnsub) {
      electronNavUnsub = electron.onNavigate((targetRoute) => {
        if (targetRoute && activeRouter) {
          void activeRouter.push(targetRoute)
        }
      })
    }

    if (checkTimer) return
    // Initial check shortly after dashboard loads, then every 30 minutes
    setTimeout(() => {
      void checkAndNotifyResurfacing()
    }, 6000)
    checkTimer = setInterval(() => {
      void checkAndNotifyResurfacing()
    }, 30 * 60 * 1000)
  }

  function stopResurfacingNotifier() {
    if (checkTimer) {
      clearInterval(checkTimer)
      checkTimer = null
    }
    if (electronNavUnsub) {
      electronNavUnsub()
      electronNavUnsub = null
    }
  }

  return {
    isSupported,
    notificationsEnabled,
    permissionState,
    notifyDevice,
    toggleDeviceNotifications,
    sendTestNotification,
    checkAndNotifyResurfacing,
    startResurfacingNotifier,
    stopResurfacingNotifier,
  }
}
