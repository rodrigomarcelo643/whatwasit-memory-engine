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

interface ElectronOrganizedFileRecord {
  id: string
  originalName: string
  organizedName: string
  category: string
  monthFolder: string
  dayPrefix: string
  relativePath: string
  fullPath?: string
  sizeBytes: number
  ext: string
  organizedAt: string
}

interface ElectronOrganizerState {
  sourceDir: string | null
  outputDir: string | null
  autoWatch: boolean
  files: ElectronOrganizedFileRecord[]
}

interface ElectronExplorerRoot {
  id: string
  label: string
  path: string
  kind: 'quick' | 'drive'
}

interface ElectronExplorerEntry {
  name: string
  path: string
  isDirectory: boolean
  sizeBytes: number
  modifiedMs: number
  ext: string
}

interface ElectronExplorerListResult {
  error: string | null
  path: string
  parentPath: string | null
  entries: ElectronExplorerEntry[]
}

interface ElectronExplorerPreview {
  kind: 'image' | 'text' | 'meta'
  dataUrl?: string
  text?: string
  truncated?: boolean
}

interface ElectronUpdaterStatus {
  state: 'checking' | 'available' | 'downloading' | 'downloaded' | 'up-to-date' | 'error'
  currentVersion?: string
  version?: string
  percent?: number
  message?: string
}

interface Window {
  whatwasitElectron?: {
    isElectron: boolean
    platform: string
    onScreenshotCaptured: (cb: (payload: ElectronScreenshotPayload) => void) => () => void
    onOpenCapturedModal: (cb: (payload: ElectronScreenshotPayload) => void) => () => void
    onOpenQuickCapture: (cb: () => void) => () => void
    setAutoWatch: (enabled: boolean) => Promise<boolean>
    notifyDevice?: (payload: { title: string; body: string; route?: string }) => Promise<boolean>
    googleOAuthSignIn?: (
      clientId: string,
    ) => Promise<{ ok: boolean; accessToken?: string; error?: string }>
    onNavigate?: (cb: (route: string) => void) => () => void
    organizerConnectDownloads: () => Promise<ElectronOrganizerState>
    organizerPickFolder: () => Promise<ElectronOrganizerState | null>
    organizerScanNow: () => Promise<{
      movedCount: number
      moved: ElectronOrganizedFileRecord[]
      files: ElectronOrganizedFileRecord[]
    }>
    organizerListFiles: () => Promise<ElectronOrganizerState>
    organizerSetWatch: (enabled: boolean) => Promise<{ autoWatch: boolean }>
    organizerSetConfig?: (config: {
      mode: 'by-name' | 'by-type' | 'by-date-type'
      rootFolderName: string
      addDatePrefix: boolean
      groupByFirstLetter: boolean
      nameRules: Array<{ id: string; keyword: string; folderName: string }>
    }) => Promise<ElectronOrganizerState>
    organizerEditFile?: (payload: {
      fullPath: string
      newName: string
      newFolder: string
    }) => Promise<{ ok: boolean; error?: string; files: ElectronOrganizedFileRecord[] }>
    organizerOpenPath: (targetPath: string) => Promise<boolean>
    onFileOrganized: (cb: (record: ElectronOrganizedFileRecord) => void) => () => void
    fsExplorerGetStatus?: () => Promise<{ granted: boolean; roots: ElectronExplorerRoot[] }>
    fsExplorerGrantPermission?: () => Promise<{ granted: boolean; roots: ElectronExplorerRoot[] }>
    fsExplorerRevokePermission?: () => Promise<{ granted: boolean; roots: ElectronExplorerRoot[] }>
    fsExplorerListDir?: (dirPath?: string) => Promise<ElectronExplorerListResult>
    fsExplorerReadPreview?: (filePath: string) => Promise<ElectronExplorerPreview | null>
    fsExplorerOpenItem?: (targetPath: string) => Promise<boolean>
    fsExplorerRevealItem?: (targetPath: string) => Promise<boolean>
    fsExplorerPickFolders?: () => Promise<Array<{ id: string; label: string; path: string; kind: 'mounted' }>>
    updaterGetVersion?: () => Promise<string>
    updaterCheck?: () => Promise<{ ok: boolean; reason?: string; currentVersion: string }>
    updaterInstallNow?: () => Promise<boolean>
    onUpdaterStatus?: (cb: (status: ElectronUpdaterStatus) => void) => () => void
  }
}
