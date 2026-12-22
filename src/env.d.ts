/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string
  readonly VITE_BASE_URL?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_API_ORIGIN?: string
  readonly VITE_UPLOAD_BASE_URL?: string
  readonly VITE_USE_BACKEND?: string
  readonly VITE_GOOGLE_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface ElectronScreenshotPayload {
  fingerprint: string
  dataUrl: string
  fileName: string
  source: string
  sizeKb: number
}

interface Window {
  whatwasitElectron?: {
    isElectron: boolean
    platform: string
    onScreenshotCaptured: (cb: (payload: ElectronScreenshotPayload) => void) => () => void
    onOpenCapturedModal: (cb: (payload: ElectronScreenshotPayload) => void) => () => void
    onOpenQuickCapture: (cb: () => void) => () => void
    setAutoWatch: (enabled: boolean) => Promise<boolean>
  }
}
