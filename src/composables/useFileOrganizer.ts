import { computed, ref } from 'vue'
import { useToast } from '@/composables/useToast'

export type OrganizedCategory =
  | 'PDFs & Documents'
  | 'Images & Screenshots'
  | 'Videos & Audio'
  | 'Archives & Installers'
  | 'Other Files'

export interface OrganizedFileEntry {
  id: string
  originalName: string
  organizedName: string
  category: OrganizedCategory | string
  monthFolder: string
  dayPrefix: string
  relativePath: string
  fullPath?: string
  sizeBytes: number
  ext: string
  organizedAt: string
  previewUrl?: string
}

interface FsWritable {
  write: (data: Blob | ArrayBuffer | string) => Promise<void>
  close: () => Promise<void>
}
interface FsFileHandle {
  kind: 'file'
  name: string
  getFile: () => Promise<File>
  createWritable: () => Promise<FsWritable>
}
interface FsDirHandle {
  kind: 'directory'
  name: string
  values: () => AsyncIterable<FsFileHandle | FsDirHandle>
  getDirectoryHandle: (name: string, opts?: { create?: boolean }) => Promise<FsDirHandle>
  getFileHandle: (name: string, opts?: { create?: boolean }) => Promise<FsFileHandle>
  removeEntry: (name: string) => Promise<void>
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
}

const IDB_NAME = 'whatwasit_organizer_handles'
const IDB_STORE = 'handles'
const IDB_KEY = 'downloads_source_dir'
const META_KEY = 'whatwasit_organizer_meta'

const EXT_CATEGORY_MAP: Record<string, OrganizedCategory> = {
  pdf: 'PDFs & Documents',
  doc: 'PDFs & Documents',
  docx: 'PDFs & Documents',
  xls: 'PDFs & Documents',
  xlsx: 'PDFs & Documents',
  ppt: 'PDFs & Documents',
  pptx: 'PDFs & Documents',
  txt: 'PDFs & Documents',
  csv: 'PDFs & Documents',
  md: 'PDFs & Documents',
  png: 'Images & Screenshots',
  jpg: 'Images & Screenshots',
  jpeg: 'Images & Screenshots',
  webp: 'Images & Screenshots',
  gif: 'Images & Screenshots',
  svg: 'Images & Screenshots',
  bmp: 'Images & Screenshots',
  heic: 'Images & Screenshots',
  mp4: 'Videos & Audio',
  mov: 'Videos & Audio',
  mkv: 'Videos & Audio',
  webm: 'Videos & Audio',
  mp3: 'Videos & Audio',
  wav: 'Videos & Audio',
  m4a: 'Videos & Audio',
  zip: 'Archives & Installers',
  rar: 'Archives & Installers',
  '7z': 'Archives & Installers',
  tar: 'Archives & Installers',
  gz: 'Archives & Installers',
  exe: 'Archives & Installers',
  msi: 'Archives & Installers',
  dmg: 'Archives & Installers',
  deb: 'Archives & Installers',
  apk: 'Archives & Installers',
}

export const ORGANIZED_CATEGORIES: OrganizedCategory[] = [
  'PDFs & Documents',
  'Images & Screenshots',
  'Videos & Audio',
  'Archives & Installers',
  'Other Files',
]

export function classifyFileName(fileName: string): OrganizedCategory {
  const parts = fileName.split('.')
  const ext = parts.length > 1 ? (parts.pop() || '').toLowerCase() : ''
  return EXT_CATEGORY_MAP[ext] ?? 'Other Files'
}

export function formatBytesCompact(bytes: number): string {
  if (bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function isTempFile(name: string): boolean {
  const lower = name.toLowerCase()
  return (
    lower.endsWith('.crdownload') ||
    lower.endsWith('.part') ||
    lower.endsWith('.tmp') ||
    lower.endsWith('.download') ||
    lower.startsWith('~$') ||
    lower.startsWith('.')
  )
}

function getDateParts(ms: number) {
  const d = new Date(ms || Date.now())
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return { monthFolder: `${yyyy}-${mm}`, dayPrefix: `${yyyy}-${mm}-${dd}` }
}

// Singleton reactive state
const isConnected = ref(false)
const needsResume = ref(false)
const connectionMode = ref<'electron' | 'browser-fs' | 'none'>('none')
const sourceFolderLabel = ref<string | null>(null)
const outputFolderLabel = ref<string | null>(null)
const autoWatchEnabled = ref(false)
const isScanning = ref(false)
const organizedFiles = ref<OrganizedFileEntry[]>([])
const recentActivity = ref<OrganizedFileEntry[]>([])
const lastScanAt = ref<string | null>(null)
const organizerError = ref<string | null>(null)

let browserDirHandle: FsDirHandle | null = null
let browserPollTimer: ReturnType<typeof setInterval> | null = null
let electronUnsub: (() => void) | null = null
let initialized = false

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(IDB_STORE)) {
        req.result.createObjectStore(IDB_STORE)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function saveBrowserHandle(handle: FsDirHandle) {
  try {
    const db = await openIdb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    localStorage.setItem(
      META_KEY,
      JSON.stringify({
        sourceFolderLabel: handle.name,
        outputFolderLabel: `${handle.name}/WhatWasIT-Organized`,
      }),
    )
  } catch {
    // Ignore
  }
}

async function loadBrowserHandle(): Promise<FsDirHandle | null> {
  try {
    const db = await openIdb()
    return await new Promise<FsDirHandle | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => resolve((req.result as FsDirHandle) || null)
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

async function clearBrowserHandle() {
  try {
    const db = await openIdb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    localStorage.removeItem(META_KEY)
  } catch {
    // Ignore
  }
}

async function listBrowserOrganizedTree(root: FsDirHandle): Promise<OrganizedFileEntry[]> {
  const results: OrganizedFileEntry[] = []
  let outRoot: FsDirHandle
  try {
    outRoot = await root.getDirectoryHandle('WhatWasIT-Organized', { create: false })
  } catch {
    return []
  }

  for await (const monthEntry of outRoot.values()) {
    if (monthEntry.kind !== 'directory') continue
    for await (const catEntry of monthEntry.values()) {
      if (catEntry.kind !== 'directory') continue
      for await (const fileEntry of catEntry.values()) {
        if (fileEntry.kind !== 'file') continue
        const file = await fileEntry.getFile()
        const ext = (fileEntry.name.split('.').pop() || '').toLowerCase()
        results.push({
          id: `${monthEntry.name}-${catEntry.name}-${fileEntry.name}`,
          originalName: fileEntry.name.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, ''),
          organizedName: fileEntry.name,
          category: catEntry.name,
          monthFolder: monthEntry.name,
          dayPrefix: fileEntry.name.slice(0, 10),
          relativePath: `${monthEntry.name}/${catEntry.name}/${fileEntry.name}`,
          sizeBytes: file.size,
          ext,
          organizedAt: new Date(file.lastModified).toISOString(),
        })
      }
    }
  }

  return results.sort((a, b) => b.organizedAt.localeCompare(a.organizedAt))
}

async function nextBrowserSequence(catDir: FsDirHandle, dayPrefix: string): Promise<string> {
  let maxSeq = 0
  const regex = new RegExp(`^${dayPrefix}_(\\d{3})_`)
  for await (const entry of catDir.values()) {
    if (entry.kind !== 'file') continue
    const m = entry.name.match(regex)
    if (m) maxSeq = Math.max(maxSeq, Number(m[1]))
  }
  return String(maxSeq + 1).padStart(3, '0')
}

async function scanAndOrganizeBrowserDir(root: FsDirHandle): Promise<OrganizedFileEntry[]> {
  const outRoot = await root.getDirectoryHandle('WhatWasIT-Organized', { create: true })
  const moved: OrganizedFileEntry[] = []

  const looseFiles: FsFileHandle[] = []
  for await (const entry of root.values()) {
    if (entry.kind === 'file' && !isTempFile(entry.name)) {
      looseFiles.push(entry)
    }
  }

  for (const fileHandle of looseFiles) {
    try {
      const file = await fileHandle.getFile()
      const category = classifyFileName(file.name)
      const { monthFolder, dayPrefix } = getDateParts(file.lastModified)

      const monthDir = await outRoot.getDirectoryHandle(monthFolder, { create: true })
      const catDir = await monthDir.getDirectoryHandle(category, { create: true })

      const alreadyDated = /^\d{4}-\d{2}-\d{2}_\d{3}_/.test(file.name)
      const seq = alreadyDated ? '' : `${dayPrefix}_${await nextBrowserSequence(catDir, dayPrefix)}_`
      const finalName = alreadyDated ? file.name : `${seq}${file.name}`

      const destHandle = await catDir.getFileHandle(finalName, { create: true })
      const writable = await destHandle.createWritable()
      await writable.write(await file.arrayBuffer())
      await writable.close()

      // Remove loose original only after writing the organized copy succeeds
      await root.removeEntry(fileHandle.name)

      const ext = (file.name.split('.').pop() || '').toLowerCase()
      const entry: OrganizedFileEntry = {
        id: `org-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        originalName: file.name,
        organizedName: finalName,
        category,
        monthFolder,
        dayPrefix,
        relativePath: `${monthFolder}/${category}/${finalName}`,
        sizeBytes: file.size,
        ext,
        organizedAt: new Date().toISOString(),
      }
      moved.push(entry)
      recentActivity.value.unshift(entry)
      if (recentActivity.value.length > 40) recentActivity.value.pop()
    } catch {
      // Skip locked or unreadable files
    }
  }

  return moved
}

async function hydrateOrganizer() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  const electron = window.whatwasitElectron
  if (electron?.isElectron && electron.organizerListFiles) {
    connectionMode.value = 'electron'
    try {
      const state = await electron.organizerListFiles()
      if (state.sourceDir) {
        isConnected.value = true
        sourceFolderLabel.value = state.sourceDir
        outputFolderLabel.value = state.outputDir
        autoWatchEnabled.value = state.autoWatch
        organizedFiles.value = state.files
      }
      if (!electronUnsub && electron.onFileOrganized) {
        electronUnsub = electron.onFileOrganized((rec) => {
          recentActivity.value.unshift(rec)
          if (recentActivity.value.length > 40) recentActivity.value.pop()
          organizedFiles.value = [rec, ...organizedFiles.value.filter((f) => f.id !== rec.id)]
          lastScanAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        })
      }
    } catch {
      // Ignore
    }
    return
  }

  // Browser File System Access API hydration
  try {
    const metaRaw = localStorage.getItem(META_KEY)
    if (metaRaw) {
      const parsed = JSON.parse(metaRaw)
      if (parsed.sourceFolderLabel) sourceFolderLabel.value = parsed.sourceFolderLabel
      if (parsed.outputFolderLabel) outputFolderLabel.value = parsed.outputFolderLabel
    }
  } catch {
    // Ignore
  }

  const saved = await loadBrowserHandle()
  if (!saved) return
  browserDirHandle = saved
  sourceFolderLabel.value = saved.name
  outputFolderLabel.value = `${saved.name}/WhatWasIT-Organized`
  connectionMode.value = 'browser-fs'

  try {
    const perm = saved.queryPermission
      ? await saved.queryPermission({ mode: 'readwrite' })
      : 'granted'
    if (perm === 'granted') {
      isConnected.value = true
      needsResume.value = false
      organizedFiles.value = await listBrowserOrganizedTree(saved)
    } else {
      isConnected.value = false
      needsResume.value = true
    }
  } catch {
    needsResume.value = true
  }
}

export function useFileOrganizer() {
  void hydrateOrganizer()
  const toast = useToast()

  const isElectronApp = computed(() => Boolean(typeof window !== 'undefined' && window.whatwasitElectron?.isElectron))
  const isBrowserFsSupported = computed(() => typeof window !== 'undefined' && 'showDirectoryPicker' in window)

  const totalSizeBytes = computed(() =>
    organizedFiles.value.reduce((acc, f) => acc + (f.sizeBytes || 0), 0),
  )

  const categoryCounts = computed(() => {
    const map: Record<string, number> = {}
    for (const c of ORGANIZED_CATEGORIES) map[c] = 0
    for (const f of organizedFiles.value) {
      map[f.category] = (map[f.category] ?? 0) + 1
    }
    return map
  })

  const availableMonths = computed(() =>
    Array.from(new Set(organizedFiles.value.map((f) => f.monthFolder))).sort((a, b) =>
      b.localeCompare(a),
    ),
  )

  async function connectDefaultDownloads(): Promise<boolean> {
    organizerError.value = null
    const electron = window.whatwasitElectron
    if (electron?.isElectron && electron.organizerConnectDownloads) {
      const state = await electron.organizerConnectDownloads()
      connectionMode.value = 'electron'
      isConnected.value = true
      needsResume.value = false
      sourceFolderLabel.value = state.sourceDir
      outputFolderLabel.value = state.outputDir
      autoWatchEnabled.value = state.autoWatch
      organizedFiles.value = state.files
      toast.success(`Connected to ${state.sourceDir}`, 'Device Connected')
      return true
    }
    return pickFolderToOrganize()
  }

  async function pickFolderToOrganize(): Promise<boolean> {
    organizerError.value = null
    const electron = window.whatwasitElectron
    if (electron?.isElectron && electron.organizerPickFolder) {
      const state = await electron.organizerPickFolder()
      if (!state) return false
      connectionMode.value = 'electron'
      isConnected.value = true
      needsResume.value = false
      sourceFolderLabel.value = state.sourceDir
      outputFolderLabel.value = state.outputDir
      autoWatchEnabled.value = state.autoWatch
      organizedFiles.value = state.files
      toast.success(`Connected to ${state.sourceDir}`, 'Device Folder Connected')
      return true
    }

    const picker = (
      window as unknown as {
        showDirectoryPicker?: (opts?: { id?: string; mode?: 'read' | 'readwrite'; startIn?: string }) => Promise<FsDirHandle>
      }
    ).showDirectoryPicker
    if (!picker) {
      organizerError.value =
        'Folder auto-organizing requires the WhatWasIT? Desktop App or Chrome/Edge/Brave on desktop.'
      return false
    }

    try {
      const handle = await picker({
        id: 'whatwasit-downloads-organizer',
        mode: 'readwrite',
        startIn: 'downloads',
      })
      browserDirHandle = handle
      connectionMode.value = 'browser-fs'
      isConnected.value = true
      needsResume.value = false
      sourceFolderLabel.value = handle.name
      outputFolderLabel.value = `${handle.name}/WhatWasIT-Organized`
      await saveBrowserHandle(handle)
      organizedFiles.value = await listBrowserOrganizedTree(handle)
      toast.success(`Connected to "${handle.name}"`, 'Device Folder Connected')
      return true
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return false
      organizerError.value = err instanceof Error ? err.message : 'Unable to connect to folder.'
      return false
    }
  }

  async function resumeBrowserFolder(): Promise<boolean> {
    if (!browserDirHandle) return pickFolderToOrganize()
    try {
      const perm = browserDirHandle.requestPermission
        ? await browserDirHandle.requestPermission({ mode: 'readwrite' })
        : 'granted'
      if (perm !== 'granted') return false
      isConnected.value = true
      needsResume.value = false
      organizedFiles.value = await listBrowserOrganizedTree(browserDirHandle)
      toast.success(`Resumed monitoring "${browserDirHandle.name}"`, 'Folder Connected')
      return true
    } catch {
      return pickFolderToOrganize()
    }
  }

  async function scanAndOrganizeNow(): Promise<number> {
    if (!isConnected.value) return 0
    isScanning.value = true
    organizerError.value = null
    try {
      const electron = window.whatwasitElectron
      if (connectionMode.value === 'electron' && electron?.organizerScanNow) {
        const res = await electron.organizerScanNow()
        organizedFiles.value = res.files
        lastScanAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        if (res.movedCount > 0) {
          toast.success(
            `Organized ${res.movedCount} ${res.movedCount === 1 ? 'file' : 'files'} into dated category folders.`,
            'Files Organized',
          )
        } else {
          toast.info('All files are already neatly organized.')
        }
        return res.movedCount
      }

      if (browserDirHandle) {
        const moved = await scanAndOrganizeBrowserDir(browserDirHandle)
        organizedFiles.value = await listBrowserOrganizedTree(browserDirHandle)
        lastScanAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        if (moved.length > 0) {
          toast.success(
            `Organized ${moved.length} ${moved.length === 1 ? 'file' : 'files'} into YYYY-MM / Category folders.`,
            'Files Organized',
          )
        } else {
          toast.info('No loose files to organize right now.')
        }
        return moved.length
      }
      return 0
    } catch (err) {
      organizerError.value = err instanceof Error ? err.message : 'Scan failed.'
      return 0
    } finally {
      isScanning.value = false
    }
  }

  async function toggleAutoWatch() {
    if (!isConnected.value) {
      toast.warning('Connect a device folder first to enable live monitoring.')
      return
    }
    const next = !autoWatchEnabled.value
    const electron = window.whatwasitElectron
    if (connectionMode.value === 'electron' && electron?.organizerSetWatch) {
      const res = await electron.organizerSetWatch(next)
      autoWatchEnabled.value = res.autoWatch
      toast.info(
        autoWatchEnabled.value
          ? 'Live Download Watcher ON — new downloads will auto-organize.'
          : 'Live Download Watcher paused.',
      )
      return
    }

    autoWatchEnabled.value = next
    if (browserPollTimer) {
      clearInterval(browserPollTimer)
      browserPollTimer = null
    }
    if (next && browserDirHandle) {
      browserPollTimer = setInterval(() => {
        if (browserDirHandle && !isScanning.value) {
          void scanAndOrganizeBrowserDir(browserDirHandle).then(async (moved) => {
            if (moved.length > 0 && browserDirHandle) {
              organizedFiles.value = await listBrowserOrganizedTree(browserDirHandle)
              lastScanAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          })
        }
      }, 5000)
      toast.success('Live Watch ON — checking for new PDFs, PNGs & JPGs every 5s.')
    } else {
      toast.info('Live Watch paused.')
    }
  }

  async function openInOsExplorer(targetPath?: string) {
    const electron = window.whatwasitElectron
    const pathToOpen = targetPath || outputFolderLabel.value || sourceFolderLabel.value
    if (electron?.isElectron && electron.organizerOpenPath && pathToOpen) {
      await electron.organizerOpenPath(pathToOpen)
    }
  }

  function disconnectFolder() {
    if (browserPollTimer) {
      clearInterval(browserPollTimer)
      browserPollTimer = null
    }
    if (connectionMode.value === 'electron' && window.whatwasitElectron?.organizerSetWatch) {
      void window.whatwasitElectron.organizerSetWatch(false)
    }
    browserDirHandle = null
    isConnected.value = false
    needsResume.value = false
    autoWatchEnabled.value = false
    sourceFolderLabel.value = null
    outputFolderLabel.value = null
    organizedFiles.value = []
    recentActivity.value = []
    void clearBrowserHandle()
    toast.info('Disconnected local file monitor.')
  }

  return {
    isElectronApp,
    isBrowserFsSupported,
    isConnected,
    needsResume,
    connectionMode,
    sourceFolderLabel,
    outputFolderLabel,
    autoWatchEnabled,
    isScanning,
    organizedFiles,
    recentActivity,
    lastScanAt,
    organizerError,
    totalSizeBytes,
    categoryCounts,
    availableMonths,
    connectDefaultDownloads,
    pickFolderToOrganize,
    resumeBrowserFolder,
    scanAndOrganizeNow,
    toggleAutoWatch,
    openInOsExplorer,
    disconnectFolder,
  }
}
