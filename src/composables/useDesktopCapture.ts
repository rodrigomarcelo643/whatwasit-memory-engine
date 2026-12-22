import { computed, ref } from 'vue'
import { useVaultStore } from '@/composables/useVaultStore'

export type DesktopCaptureSource =
  | 'Snipping Tool (Desktop)'
  | 'Screenshots Folder'
  | 'Screen Capture'
  | 'Clipboard Paste'

export type AccessPermissionState = 'granted' | 'prompt' | 'denied' | 'unsupported'

export interface DetectedDesktopScreenshot {
  id: string
  fingerprint: string
  dataUrl: string
  fileName: string
  source: DesktopCaptureSource
  detectedAt: string
  sizeKb: number
}

interface FileSystemFileHandleLike {
  kind: 'file'
  name: string
  getFile: () => Promise<File>
}

interface FileSystemDirectoryHandleLike {
  kind: 'directory'
  name: string
  values: () => AsyncIterable<FileSystemFileHandleLike | { kind: 'directory'; name: string }>
}

type ShowDirectoryPickerFn = (options?: {
  id?: string
  mode?: 'read' | 'readwrite'
  startIn?: string
}) => Promise<FileSystemDirectoryHandleLike>

const CLIPBOARD_OPT_IN_KEY = 'whatwasit_desktop_clipboard_watch'
const AUTO_SAVE_OS_KEY = 'whatwasit_desktop_autosave_os'
const IGNORED_FINGERPRINTS_KEY = 'whatwasit_ignored_screenshots'

function loadIgnoredFingerprints(): Set<string> {
  try {
    const raw = localStorage.getItem(IGNORED_FINGERPRINTS_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set()
  } catch {
    return new Set()
  }
}

function rememberHandledFingerprint(fingerprint: string) {
  if (!fingerprint) return
  const set = loadIgnoredFingerprints()
  set.add(fingerprint)
  // Keep only the most recent 60 handled/ignored screenshots
  const trimmed = Array.from(set).slice(-60)
  try {
    localStorage.setItem(IGNORED_FINGERPRINTS_KEY, JSON.stringify(trimmed))
  } catch {
    // Ignore storage quota errors
  }
}

function isFingerprintHandled(fingerprint: string): boolean {
  if (!fingerprint) return false
  return loadIgnoredFingerprints().has(fingerprint)
}

// Shared singleton state across Dashboard, QuickCaptureModal & Settings
const clipboardWatchEnabled = ref(false)
const clipboardPermission = ref<AccessPermissionState>('prompt')
const notificationPermission = ref<NotificationPermission | 'unsupported'>(
  typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
)
const autoSaveOsScreenshots = ref(false)
const folderWatchConnected = ref(false)
const folderWatchName = ref<string | null>(null)
const folderAccessLevel = ref<'read-only' | 'none'>('none')
const lastWatcherError = ref<string | null>(null)

const pendingDetectedCapture = ref<DetectedDesktopScreenshot | null>(null)
const pendingPermissionPrompt = ref(false)
const queuedCaptureForModal = ref<{
  dataUrl: string
  source: DesktopCaptureSource
  suggestedTitle: string
} | null>(null)

let directoryHandle: FileSystemDirectoryHandleLike | null = null
let folderPollTimer: ReturnType<typeof setInterval> | null = null
let knownFolderFiles = new Set<string>()
let lastClipboardFingerprint = ''
let listenersAttached = false
let electronCleanups: Array<() => void> = []

function hydrateClipboardPreference() {
  try {
    clipboardWatchEnabled.value = localStorage.getItem(CLIPBOARD_OPT_IN_KEY) === 'true'
    autoSaveOsScreenshots.value = localStorage.getItem(AUTO_SAVE_OS_KEY) === 'true'
  } catch {
    clipboardWatchEnabled.value = false
    autoSaveOsScreenshots.value = false
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    notificationPermission.value = Notification.permission
  }
}

function sendNativeOsNotification(
  title: string,
  body: string,
  iconDataUrl?: string,
  onClick?: () => void,
) {
  if (typeof window === 'undefined' || !('Notification' in window)) return
  if (Notification.permission !== 'granted') return

  try {
    const notif = new Notification(title, {
      body,
      icon: iconDataUrl,
      tag: 'whatwasit-os-screenshot',
    })
    notif.onclick = () => {
      window.focus()
      onClick?.()
      notif.close()
    }
  } catch {
    // Ignore notification errors in restricted contexts
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to read image data.'))
    reader.readAsDataURL(blob)
  })
}

async function computeBlobFingerprint(blob: Blob): Promise<string> {
  const head = await blob.slice(0, 4096).arrayBuffer()
  const bytes = new Uint8Array(head)
  let hash = blob.size
  for (let i = 0; i < bytes.length; i += 16) {
    hash = ((hash << 5) - hash + (bytes[i] ?? 0)) | 0
  }
  return `${blob.type}:${blob.size}:${hash}`
}

async function queryClipboardPermissionState(): Promise<AccessPermissionState> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.read) {
    clipboardPermission.value = 'unsupported'
    return 'unsupported'
  }
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({
        name: 'clipboard-read' as PermissionName,
      })
      clipboardPermission.value = status.state as AccessPermissionState
      return clipboardPermission.value
    }
  } catch {
    // Firefox / Safari may not support querying clipboard-read
  }
  clipboardPermission.value = 'prompt'
  return 'prompt'
}

async function inspectClipboardForScreenshot(silent = true): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.clipboard?.read) {
    return false
  }
  try {
    const items = await navigator.clipboard.read()
    clipboardPermission.value = 'granted'
    for (const item of items) {
      const imageType = item.types.find((t) => t.startsWith('image/'))
      if (!imageType) continue

      const blob = await item.getType(imageType)
      const fingerprint = await computeBlobFingerprint(blob)
      if (fingerprint === lastClipboardFingerprint || isFingerprintHandled(fingerprint)) {
        lastClipboardFingerprint = fingerprint
        return false
      }
      lastClipboardFingerprint = fingerprint

      const dataUrl = await blobToDataUrl(blob)
      const detected: DetectedDesktopScreenshot = {
        id: `snip-${Date.now()}`,
        fingerprint,
        dataUrl,
        fileName: `Snip_${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.png`,
        source: 'Snipping Tool (Desktop)',
        detectedAt: 'Just now',
        sizeKb: Math.max(1, Math.round(blob.size / 1024)),
      }
      pendingDetectedCapture.value = detected
      lastWatcherError.value = null

      // Also fire a clickable native browser/OS notification when authorized
      sendNativeOsNotification(
        'WhatWasIT? — Screenshot Ready',
        `Click here to save "${detected.fileName}" (${detected.sizeKb} KB) to your Memory Vault.`,
        dataUrl,
        () => {
          const { openCaptureModal } = useVaultStore()
          rememberHandledFingerprint(detected.fingerprint)
          queuedCaptureForModal.value = {
            dataUrl: detected.dataUrl,
            source: detected.source,
            suggestedTitle: detected.fileName.replace(/\.(png|jpe?g|webp)$/i, ''),
          }
          pendingDetectedCapture.value = null
          openCaptureModal()
        },
      )
      return true
    }
    return false
  } catch (err) {
    if (!silent) {
      clipboardPermission.value = 'denied'
      lastWatcherError.value =
        err instanceof Error
          ? err.message
          : 'Clipboard access was blocked by the browser. Allow Clipboard Read in site settings.'
    }
    return false
  }
}

async function pollScreenshotsFolder() {
  if (!directoryHandle) return
  try {
    const newestCandidates: Array<{ file: File; key: string }> = []
    for await (const entry of directoryHandle.values()) {
      if (entry.kind !== 'file') continue
      if (!/\.(png|jpe?g|webp)$/i.test(entry.name)) continue
      const file = await entry.getFile()
      const key = `${entry.name}:${file.size}:${file.lastModified}`
      if (!knownFolderFiles.has(key)) {
        knownFolderFiles.add(key)
        newestCandidates.push({ file, key })
      }
    }

    if (newestCandidates.length === 0) return
    newestCandidates.sort((a, b) => b.file.lastModified - a.file.lastModified)
    const latest = newestCandidates[0]!.file
    const fingerprint = await computeBlobFingerprint(latest)
    if (isFingerprintHandled(fingerprint)) {
      return
    }
    const dataUrl = await blobToDataUrl(latest)
    const detected: DetectedDesktopScreenshot = {
      id: `folder-${Date.now()}`,
      fingerprint,
      dataUrl,
      fileName: latest.name,
      source: 'Screenshots Folder',
      detectedAt: 'Just now',
      sizeKb: Math.max(1, Math.round(latest.size / 1024)),
    }

    // Background Auto-Save Mode: save directly into Vault even while user is in another OS app/tab
    if (autoSaveOsScreenshots.value) {
      const { addMemory, spaces } = useVaultStore()
      const cleanTitle = latest.name
        .replace(/\.(png|jpe?g|webp)$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim() || 'Desktop Screenshot'

      addMemory({
        title: cleanTitle,
        category: spaces.value[0] || 'Personal',
        source: 'Screenshots Folder',
        notes: 'Auto-captured in background from Windows Screenshots folder.',
        image: dataUrl,
      })

      sendNativeOsNotification(
        'Saved to WhatWasIT? Vault',
        `"${cleanTitle}" was automatically captured from your Screenshots folder.`,
        dataUrl,
      )
      return
    }

    pendingDetectedCapture.value = detected

    // If user is currently on another tab or desktop app, trigger a native OS notification
    if (document.visibilityState !== 'visible' || !document.hasFocus()) {
      sendNativeOsNotification(
        'WhatWasIT? — Screenshot Detected',
        `Click to save "${latest.name}" (${detected.sizeKb} KB) to your Memory Vault.`,
        dataUrl,
        () => {
          const { openCaptureModal } = useVaultStore()
          const cleanTitle = detected.fileName
            .replace(/\.(png|jpe?g|webp)$/i, '')
            .replace(/[_-]+/g, ' ')
            .trim()
          queuedCaptureForModal.value = {
            dataUrl: detected.dataUrl,
            source: detected.source,
            suggestedTitle: cleanTitle || 'Desktop Screenshot',
          }
          pendingDetectedCapture.value = null
          openCaptureModal()
        },
      )
    }
  } catch (err) {
    lastWatcherError.value =
      err instanceof Error ? err.message : 'Lost read-only access to Screenshots folder.'
    disconnectScreenshotsFolder()
  }
}

function disconnectScreenshotsFolder() {
  if (folderPollTimer) {
    clearInterval(folderPollTimer)
    folderPollTimer = null
  }
  directoryHandle = null
  knownFolderFiles = new Set<string>()
  folderWatchConnected.value = false
  folderWatchName.value = null
  folderAccessLevel.value = 'none'
}

function handleWindowFocus() {
  if (clipboardWatchEnabled.value && document.visibilityState === 'visible') {
    // Small delay so Windows Snipping Tool finishes writing the PNG to the clipboard
    setTimeout(() => {
      void inspectClipboardForScreenshot(true)
    }, 300)
  }
}

function handlePrintScreenKey(e: KeyboardEvent) {
  if (e.key !== 'PrintScreen') return
  if (clipboardWatchEnabled.value) {
    setTimeout(() => {
      void inspectClipboardForScreenshot(true)
    }, 350)
  } else {
    pendingPermissionPrompt.value = true
  }
}

function handleGlobalPaste(e: ClipboardEvent) {
  // Ignore if user is typing in an input/textarea or if a modal is already handling paste
  const target = e.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
    return
  }
  const items = e.clipboardData?.items
  if (!items) return

  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (!file) continue
      e.preventDefault()
      void Promise.all([computeBlobFingerprint(file), blobToDataUrl(file)]).then(
        ([fingerprint, dataUrl]) => {
          pendingDetectedCapture.value = {
            id: `paste-${Date.now()}`,
            fingerprint,
            dataUrl,
            fileName: file.name || 'Pasted Screenshot.png',
            source: 'Snipping Tool (Desktop)',
            detectedAt: 'Just now',
            sizeKb: Math.max(1, Math.round(file.size / 1024)),
          }
        },
      )
      break
    }
  }
}

export function useDesktopCapture() {
  hydrateClipboardPreference()

  const isFolderPickerSupported = computed(
    () => typeof window !== 'undefined' && 'showDirectoryPicker' in window,
  )

  const isScreenCaptureSupported = computed(
    () =>
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia),
  )

  const isClipboardReadSupported = computed(
    () => typeof navigator !== 'undefined' && Boolean(navigator.clipboard?.read),
  )

  const activeAccessSummary = computed(() => {
    if (folderWatchConnected.value && clipboardWatchEnabled.value) {
      return 'Clipboard + Read-Only Folder'
    }
    if (folderWatchConnected.value) {
      return `Read-Only Folder (${folderWatchName.value})`
    }
    if (clipboardWatchEnabled.value) {
      return 'Snipping Tool Clipboard Watch'
    }
    return 'Manual Paste (Ctrl+V)'
  })

  function startDesktopListeners() {
    if (listenersAttached || typeof window === 'undefined') return
    listenersAttached = true
    window.addEventListener('focus', handleWindowFocus)
    document.addEventListener('visibilitychange', handleWindowFocus)
    window.addEventListener('paste', handleGlobalPaste)
    window.addEventListener('keyup', handlePrintScreenKey)
    void queryClipboardPermissionState()

    // Native Electron Desktop App IPC bridge (works even when app is in System Tray)
    const bridge = window.whatwasitElectron
    if (bridge?.isElectron) {
      electronCleanups.push(
        bridge.onScreenshotCaptured((payload) => {
          if (isFingerprintHandled(payload.fingerprint)) return
          pendingDetectedCapture.value = {
            id: `electron-${Date.now()}`,
            fingerprint: payload.fingerprint,
            dataUrl: payload.dataUrl,
            fileName: payload.fileName,
            source: 'Snipping Tool (Desktop)',
            detectedAt: 'Just now',
            sizeKb: payload.sizeKb,
          }
        }),
        bridge.onOpenCapturedModal((payload) => {
          rememberHandledFingerprint(payload.fingerprint)
          queuedCaptureForModal.value = {
            dataUrl: payload.dataUrl,
            source: 'Snipping Tool (Desktop)',
            suggestedTitle: payload.fileName.replace(/\.(png|jpe?g|webp)$/i, ''),
          }
          pendingDetectedCapture.value = null
          useVaultStore().openCaptureModal()
        }),
        bridge.onOpenQuickCapture(() => {
          useVaultStore().openCaptureModal()
        }),
      )
    }
  }

  function stopDesktopListeners() {
    if (!listenersAttached || typeof window === 'undefined') return
    listenersAttached = false
    window.removeEventListener('focus', handleWindowFocus)
    document.removeEventListener('visibilitychange', handleWindowFocus)
    window.removeEventListener('paste', handleGlobalPaste)
    window.removeEventListener('keyup', handlePrintScreenKey)
    electronCleanups.forEach((fn) => fn())
    electronCleanups = []
  }

  async function enableClipboardWatch(): Promise<boolean> {
    lastWatcherError.value = null
    pendingPermissionPrompt.value = false
    if (!isClipboardReadSupported.value) {
      clipboardPermission.value = 'unsupported'
      lastWatcherError.value = 'Your browser does not support automatic Clipboard Read. Use Ctrl+V paste instead.'
      return false
    }

    // Trigger browser permission prompt on explicit user gesture
    try {
      await navigator.clipboard.read()
      clipboardPermission.value = 'granted'
      clipboardWatchEnabled.value = true
      try {
        localStorage.setItem(CLIPBOARD_OPT_IN_KEY, 'true')
      } catch {
        // Ignore storage error
      }
      // Immediately check if a Snipping Tool image is already sitting on the clipboard
      await inspectClipboardForScreenshot(true)
      return true
    } catch {
      clipboardPermission.value = 'denied'
      clipboardWatchEnabled.value = false
      lastWatcherError.value =
        'Clipboard permission was denied. Click the lock/tune icon in your browser address bar to allow Clipboard access.'
      return false
    }
  }

  function disableClipboardWatch() {
    clipboardWatchEnabled.value = false
    try {
      localStorage.setItem(CLIPBOARD_OPT_IN_KEY, 'false')
    } catch {
      // Ignore storage error
    }
  }

  async function connectScreenshotsFolder(): Promise<boolean> {
    lastWatcherError.value = null
    const picker = (window as unknown as { showDirectoryPicker?: ShowDirectoryPickerFn })
      .showDirectoryPicker
    if (!picker) {
      lastWatcherError.value =
        'Folder watching requires Chrome, Edge, or Brave on desktop (File System Access API).'
      return false
    }

    try {
      const handle = await picker({
        id: 'whatwasit-screenshots',
        mode: 'read', // Strict READ-ONLY access level — cannot edit or delete local files
        startIn: 'pictures',
      })

      // Snapshot existing files so we only alert on NEW screenshots taken after connecting
      const initialSet = new Set<string>()
      for await (const entry of handle.values()) {
        if (entry.kind === 'file' && /\.(png|jpe?g|webp)$/i.test(entry.name)) {
          const file = await entry.getFile()
          initialSet.add(`${entry.name}:${file.size}:${file.lastModified}`)
        }
      }

      disconnectScreenshotsFolder()
      directoryHandle = handle
      knownFolderFiles = initialSet
      folderWatchConnected.value = true
      folderWatchName.value = handle.name
      folderAccessLevel.value = 'read-only'

      folderPollTimer = setInterval(() => {
        void pollScreenshotsFolder()
      }, 4000)

      return true
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return false
      }
      lastWatcherError.value =
        err instanceof Error ? err.message : 'Unable to connect to the selected folder.'
      return false
    }
  }

  async function captureLiveScreenWindow(): Promise<string | null> {
    lastWatcherError.value = null
    if (!isScreenCaptureSupported.value) {
      lastWatcherError.value = 'Screen capture is not supported in this browser.'
      return null
    }

    let stream: MediaStream | null = null
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'never' } as MediaTrackConstraints,
        audio: false,
      })

      const video = document.createElement('video')
      video.srcObject = stream
      video.muted = true
      await video.play()

      // Wait a single frame so videoWidth/videoHeight are populated
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))

      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth || 1280
      canvas.height = video.videoHeight || 720
      const ctx = canvas.getContext('2d')
      if (!ctx) return null
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      return canvas.toDataURL('image/png')
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        return null
      }
      lastWatcherError.value =
        err instanceof Error ? err.message : 'Screen capture was cancelled or failed.'
      return null
    } finally {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop())
      }
    }
  }

  function queueDetectedForQuickCapture(capture: DetectedDesktopScreenshot) {
    rememberHandledFingerprint(capture.fingerprint)
    const cleanTitle = capture.fileName
      .replace(/\.(png|jpe?g|webp)$/i, '')
      .replace(/[_-]+/g, ' ')
      .trim()

    queuedCaptureForModal.value = {
      dataUrl: capture.dataUrl,
      source: capture.source,
      suggestedTitle: cleanTitle || 'Desktop Snip',
    }
    pendingDetectedCapture.value = null
  }

  function consumeQueuedCapture() {
    const item = queuedCaptureForModal.value
    queuedCaptureForModal.value = null
    return item
  }

  function dismissDetectedCapture() {
    if (pendingDetectedCapture.value) {
      rememberHandledFingerprint(pendingDetectedCapture.value.fingerprint)
    }
    pendingDetectedCapture.value = null
    pendingPermissionPrompt.value = false
  }

  async function requestOsNotificationPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      notificationPermission.value = 'unsupported'
      return false
    }
    try {
      const result = await Notification.requestPermission()
      notificationPermission.value = result
      if (result === 'granted') {
        sendNativeOsNotification(
          'WhatWasIT? OS Alerts Active',
          'Take a screenshot anytime — click notifications like this to save straight to your Vault.',
        )
      }
      return result === 'granted'
    } catch {
      return false
    }
  }

  function setAutoSaveOsScreenshots(enabled: boolean) {
    autoSaveOsScreenshots.value = enabled
    try {
      localStorage.setItem(AUTO_SAVE_OS_KEY, enabled ? 'true' : 'false')
    } catch {
      // Ignore storage error
    }
  }

  return {
    clipboardWatchEnabled,
    clipboardPermission,
    notificationPermission,
    autoSaveOsScreenshots,
    folderWatchConnected,
    folderWatchName,
    folderAccessLevel,
    lastWatcherError,
    pendingDetectedCapture,
    pendingPermissionPrompt,
    queuedCaptureForModal,
    isFolderPickerSupported,
    isScreenCaptureSupported,
    isClipboardReadSupported,
    activeAccessSummary,
    startDesktopListeners,
    stopDesktopListeners,
    enableClipboardWatch,
    disableClipboardWatch,
    inspectClipboardForScreenshot,
    connectScreenshotsFolder,
    disconnectScreenshotsFolder,
    requestOsNotificationPermission,
    setAutoSaveOsScreenshots,
    captureLiveScreenWindow,
    queueDetectedForQuickCapture,
    consumeQueuedCapture,
    dismissDetectedCapture,
  }
}
