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

export interface FileSystemFileHandleLike {
  kind: 'file'
  name: string
  getFile: () => Promise<File>
}

export interface FileSystemDirectoryHandleLike {
  kind: 'directory'
  name: string
  values: () => AsyncIterable<FileSystemFileHandleLike | { kind: 'directory'; name: string }>
}

export type ShowDirectoryPickerFn = (options?: {
  id?: string
  mode?: 'read' | 'readwrite'
  startIn?: string
}) => Promise<FileSystemDirectoryHandleLike>

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export interface GoogleTokenResponse {
  access_token?: string
  error?: string
  error_description?: string
}

export interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string
    scope: string
    callback: (response: GoogleTokenResponse) => void
    error_callback?: (err: { type?: string; message?: string }) => void
  }) => {
    requestAccessToken: (overrideConfig?: { prompt?: string }) => void
  }
}
