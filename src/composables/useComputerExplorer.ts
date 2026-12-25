import { computed, ref } from 'vue'
import { useToast } from '@/composables/useToast'

export interface ExplorerRoot {
  id: string
  label: string
  path: string
  kind: 'quick' | 'drive' | 'mounted'
}

export interface ExplorerEntry {
  id: string
  name: string
  path: string
  isDirectory: boolean
  sizeBytes: number
  modifiedMs: number
  ext: string
  kind: 'folder' | 'image' | 'document' | 'video' | 'audio' | 'archive' | 'code' | 'other'
}

export interface ExplorerPreview {
  kind: 'image' | 'text' | 'pdf' | 'meta'
  dataUrl?: string
  objectUrl?: string
  text?: string
  truncated?: boolean
}

export interface ExplorerBreadcrumb {
  label: string
  path: string
}

interface FsFileHandle {
  kind: 'file'
  name: string
  getFile: () => Promise<File>
}

interface FsDirHandle {
  kind: 'directory'
  name: string
  values: () => AsyncIterable<FsFileHandle | FsDirHandle>
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
}

const IDB_NAME = 'whatwasit_computer_explorer_v1'
const IDB_STORE = 'roots'
const IDB_KEY = 'mounted_dirs'

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp', 'heic', 'ico'])
const DOC_EXTS = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'csv', 'rtf'])
const VIDEO_EXTS = new Set(['mp4', 'mov', 'mkv', 'webm', 'avi', 'wmv'])
const AUDIO_EXTS = new Set(['mp3', 'wav', 'm4a', 'flac', 'ogg', 'aac'])
const ARCHIVE_EXTS = new Set(['zip', 'rar', '7z', 'tar', 'gz', 'exe', 'msi', 'dmg', 'apk'])
const CODE_EXTS = new Set(['js', 'ts', 'tsx', 'jsx', 'vue', 'html', 'css', 'scss', 'json', 'php', 'py', 'sql', 'xml', 'yml', 'yaml', 'sh', 'ps1'])

function classifyKind(isDirectory: boolean, ext: string): ExplorerEntry['kind'] {
  if (isDirectory) return 'folder'
  if (IMAGE_EXTS.has(ext)) return 'image'
  if (DOC_EXTS.has(ext)) return 'document'
  if (VIDEO_EXTS.has(ext)) return 'video'
  if (AUDIO_EXTS.has(ext)) return 'audio'
  if (ARCHIVE_EXTS.has(ext)) return 'archive'
  if (CODE_EXTS.has(ext)) return 'code'
  return 'other'
}

export function formatExplorerSize(bytes: number): string {
  if (bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function formatExplorerDate(ms: number): string {
  if (!ms) return '—'
  try {
    return new Date(ms).toLocaleDateString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return '—'
  }
}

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

async function saveMountedHandles(handles: FsDirHandle[]) {
  try {
    const db = await openIdb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(handles, IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // Ignore IDB storage errors
  }
}

async function loadMountedHandles(): Promise<FsDirHandle[]> {
  try {
    const db = await openIdb()
    return await new Promise<FsDirHandle[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => resolve(Array.isArray(req.result) ? (req.result as FsDirHandle[]) : [])
      req.onerror = () => reject(req.error)
    })
  } catch {
    return []
  }
}

// Singleton state across dashboard views
const initialized = ref(false)
const permissionGranted = ref(false)
const needsBrowserResume = ref(false)
const isLoading = ref(false)
const explorerError = ref<string | null>(null)
const roots = ref<ExplorerRoot[]>([])
const currentPath = ref('')
const parentPath = ref<string | null>(null)
const entries = ref<ExplorerEntry[]>([])
const selectedEntry = ref<ExplorerEntry | null>(null)
const preview = ref<ExplorerPreview | null>(null)
const isLoadingPreview = ref(false)
const historyStack = ref<string[]>([])

// Browser handle lookup maps
let mountedBrowserRoots: FsDirHandle[] = []
const browserDirMap = new Map<string, FsDirHandle>()
const browserFileMap = new Map<string, FsFileHandle>()
let activeObjectUrl: string | null = null

function revokeActiveObjectUrl() {
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl)
    activeObjectUrl = null
  }
}

function buildBreadcrumbsFromPath(pathStr: string, isElectron: boolean): ExplorerBreadcrumb[] {
  if (!pathStr) return []
  if (!isElectron) {
    const segs = pathStr.split('/').filter(Boolean)
    const crumbs: ExplorerBreadcrumb[] = []
    let acc = ''
    for (const seg of segs) {
      acc = acc ? `${acc}/${seg}` : seg
      crumbs.push({ label: seg, path: acc })
    }
    return crumbs
  }

  // Windows path e.g. C:\Users\admin\Downloads
  if (/^[A-Za-z]:\\/.test(pathStr)) {
    const drive = pathStr.slice(0, 3)
    const rest = pathStr.slice(3).split('\\').filter(Boolean)
    const crumbs: ExplorerBreadcrumb[] = [{ label: drive.replace(/\\$/, ''), path: drive }]
    let acc = drive
    for (const seg of rest) {
      acc = acc.endsWith('\\') ? `${acc}${seg}` : `${acc}\\${seg}`
      crumbs.push({ label: seg, path: acc })
    }
    return crumbs
  }

  // POSIX path e.g. /Users/admin/Downloads
  const rest = pathStr.split('/').filter(Boolean)
  const crumbs: ExplorerBreadcrumb[] = [{ label: '/', path: '/' }]
  let acc = ''
  for (const seg of rest) {
    acc = `${acc}/${seg}`
    crumbs.push({ label: seg, path: acc })
  }
  return crumbs
}

export function useComputerExplorer() {
  const toast = useToast()

  const isElectronApp = computed(() => Boolean(window.whatwasitElectron?.isElectron))
  const isBrowserFsSupported = computed(
    () => typeof window !== 'undefined' && 'showDirectoryPicker' in window,
  )

  const breadcrumbs = computed<ExplorerBreadcrumb[]>(() =>
    buildBreadcrumbsFromPath(currentPath.value, isElectronApp.value),
  )

  async function initExplorer() {
    if (initialized.value) return
    initialized.value = true

    if (isElectronApp.value && window.whatwasitElectron?.fsExplorerGetStatus) {
      const status = await window.whatwasitElectron.fsExplorerGetStatus()
      permissionGranted.value = status.granted
      roots.value = status.roots.map((r) => ({ ...r }))
      if (status.granted && status.roots.length > 0) {
        await navigateTo(status.roots[0]!.path, false)
      }
      return
    }

    // Browser mode: check if previously mounted folders exist in IndexedDB
    if (isBrowserFsSupported.value) {
      const saved = await loadMountedHandles()
      if (saved.length > 0) {
        mountedBrowserRoots = saved
        let allGranted = true
        for (const h of saved) {
          const perm = await h.queryPermission?.({ mode: 'read' })
          if (perm !== 'granted') {
            allGranted = false
            break
          }
        }
        if (allGranted) {
          syncBrowserRootsState()
          permissionGranted.value = true
          if (roots.value.length > 0) {
            await navigateTo(roots.value[0]!.path, false)
          }
        } else {
          needsBrowserResume.value = true
        }
      }
    }
  }

  function syncBrowserRootsState() {
    browserDirMap.clear()
    roots.value = mountedBrowserRoots.map((h, idx) => {
      const rootPath = h.name
      browserDirMap.set(rootPath, h)
      return {
        id: `mounted-${idx}-${h.name}`,
        label: h.name,
        path: rootPath,
        kind: 'mounted',
      }
    })
  }

  async function grantPermission() {
    explorerError.value = null
    if (isElectronApp.value && window.whatwasitElectron?.fsExplorerGrantPermission) {
      const res = await window.whatwasitElectron.fsExplorerGrantPermission()
      permissionGranted.value = res.granted
      roots.value = res.roots.map((r) => ({ ...r }))
      if (res.granted && res.roots.length > 0) {
        toast.success('Local laptop file access granted — strictly on this device.')
        await navigateTo(res.roots[0]!.path, false)
      }
      return
    }

    await mountBrowserFolder()
  }

  async function resumeBrowserPermission() {
    explorerError.value = null
    if (mountedBrowserRoots.length === 0) return
    const grantedHandles: FsDirHandle[] = []
    for (const h of mountedBrowserRoots) {
      try {
        const perm = await h.requestPermission?.({ mode: 'read' })
        if (perm === 'granted') grantedHandles.push(h)
      } catch {
        // Skip denied handle
      }
    }
    if (grantedHandles.length === 0) {
      explorerError.value = 'Permission was not granted. Connect a folder to browse locally.'
      return
    }
    mountedBrowserRoots = grantedHandles
    await saveMountedHandles(mountedBrowserRoots)
    syncBrowserRootsState()
    needsBrowserResume.value = false
    permissionGranted.value = true
    if (roots.value.length > 0) {
      await navigateTo(roots.value[0]!.path, false)
    }
    toast.success('Local folder access resumed.')
  }

  async function mountBrowserFolder() {
    explorerError.value = null
    if (isElectronApp.value && window.whatwasitElectron?.fsExplorerPickFolders) {
      const picked = await window.whatwasitElectron.fsExplorerPickFolders()
      if (picked.length === 0) return
      const wasAlreadyOpen = permissionGranted.value && Boolean(currentPath.value)
      const existingPaths = new Set(roots.value.map((r) => r.path))
      const added = picked.filter((p) => !existingPaths.has(p.path))
      if (added.length > 0) {
        roots.value = [...roots.value, ...added]
      }
      permissionGranted.value = true
      if (!wasAlreadyOpen) {
        await navigateTo(picked[0]!.path, false)
      }
      toast.success(`Added ${picked.length} ${picked.length === 1 ? 'folder' : 'folders'} to sidebar.`)
      return
    }

    if (!isBrowserFsSupported.value) {
      explorerError.value = 'Your browser does not support local folder browsing. Use Chrome, Edge, or the Desktop app.'
      return
    }
    try {
      const picker = (window as unknown as {
        showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FsDirHandle>
      }).showDirectoryPicker
      const handle = await picker({ mode: 'read' })
      const wasAlreadyOpen = permissionGranted.value && Boolean(currentPath.value)
      const exists = mountedBrowserRoots.some((h) => h.name === handle.name)
      if (!exists) {
        mountedBrowserRoots = [...mountedBrowserRoots, handle]
        await saveMountedHandles(mountedBrowserRoots)
      }
      syncBrowserRootsState()
      needsBrowserResume.value = false
      permissionGranted.value = true
      if (!wasAlreadyOpen) {
        await navigateTo(handle.name, false)
      }
      toast.success(`Added "${handle.name}" to Connected Folders.`)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      explorerError.value =
        err instanceof Error
          ? err.message
          : 'Could not connect that folder. Try selecting a subfolder or use the Desktop app for full drive access.'
    }
  }

  async function mountDroppedFolders(dataTransfer: DataTransfer | null) {
    explorerError.value = null
    if (!dataTransfer?.items || dataTransfer.items.length === 0) return

    const items = Array.from(dataTransfer.items)
    const droppedHandles: FsDirHandle[] = []

    for (const item of items) {
      const withHandle = item as DataTransferItem & {
        getAsFileSystemHandle?: () => Promise<FsDirHandle | FsFileHandle | null>
      }
      if (typeof withHandle.getAsFileSystemHandle === 'function') {
        try {
          const handle = await withHandle.getAsFileSystemHandle()
          if (handle && handle.kind === 'directory') {
            droppedHandles.push(handle)
          }
        } catch {
          // Skip unreadable dropped item
        }
      }
    }

    if (droppedHandles.length === 0) {
      explorerError.value = 'Drop one or more folders (not individual files) to mount them.'
      return
    }

    const existingNames = new Set(mountedBrowserRoots.map((h) => h.name))
    const newlyAdded = droppedHandles.filter((h) => !existingNames.has(h.name))
    if (newlyAdded.length > 0) {
      mountedBrowserRoots = [...mountedBrowserRoots, ...newlyAdded]
      await saveMountedHandles(mountedBrowserRoots)
    }

    syncBrowserRootsState()
    needsBrowserResume.value = false
    permissionGranted.value = true
    await navigateTo(droppedHandles[0]!.name, false)
    toast.success(`Mounted ${droppedHandles.length} ${droppedHandles.length === 1 ? 'folder' : 'folders'} locally.`)
  }
  async function pinSelectedFolders(items: ExplorerEntry[]) {
    const folders = items.filter((item) => item.isDirectory)
    if (folders.length === 0) return

    if (isElectronApp.value) {
      const existing = new Set(roots.value.map((r) => r.path))
      const added: ExplorerRoot[] = folders
        .filter((f) => !existing.has(f.path))
        .map((f) => ({
          id: `pinned-${f.path}`,
          label: f.name,
          path: f.path,
          kind: 'mounted',
        }))
      if (added.length > 0) {
        roots.value = [...roots.value, ...added]
        toast.success(`Pinned ${added.length} ${added.length === 1 ? 'folder' : 'folders'} to sidebar.`)
      }
      return
    }

    const existingNames = new Set(mountedBrowserRoots.map((h) => h.name))
    let addedCount = 0
    for (const folder of folders) {
      const handle = browserDirMap.get(folder.path)
      if (handle && !existingNames.has(handle.name)) {
        mountedBrowserRoots = [...mountedBrowserRoots, handle]
        existingNames.add(handle.name)
        addedCount++
      }
    }
    if (addedCount > 0) {
      await saveMountedHandles(mountedBrowserRoots)
      syncBrowserRootsState()
      toast.success(`Pinned ${addedCount} ${addedCount === 1 ? 'folder' : 'folders'} to sidebar.`)
    } else {
      toast.info('Selected folders are already pinned in your sidebar.')
    }
  }

  async function removeMountedRoot(targetPath: string) {
    if (isElectronApp.value) {
      roots.value = roots.value.filter((r) => !(r.kind === 'mounted' && r.path === targetPath))
      return
    }
    mountedBrowserRoots = mountedBrowserRoots.filter((h) => h.name !== targetPath)
    await saveMountedHandles(mountedBrowserRoots)
    syncBrowserRootsState()
    if (currentPath.value === targetPath || currentPath.value.startsWith(`${targetPath}/`)) {
      if (roots.value.length > 0) {
        await navigateTo(roots.value[0]!.path, false)
      } else {
        entries.value = []
        currentPath.value = ''
        permissionGranted.value = false
      }
    }
  }

  async function revokePermission() {
    revokeActiveObjectUrl()
    selectedEntry.value = null
    preview.value = null
    entries.value = []
    currentPath.value = ''
    parentPath.value = null
    historyStack.value = []

    if (isElectronApp.value && window.whatwasitElectron?.fsExplorerRevokePermission) {
      await window.whatwasitElectron.fsExplorerRevokePermission()
    } else {
      mountedBrowserRoots = []
      browserDirMap.clear()
      browserFileMap.clear()
      await saveMountedHandles([])
    }

    roots.value = []
    permissionGranted.value = false
    needsBrowserResume.value = false
    toast.info('Local computer file access revoked.')
  }

  async function navigateTo(targetPath: string, pushHistory = true) {
    if (!permissionGranted.value || !targetPath) return
    explorerError.value = null
    isLoading.value = true
    revokeActiveObjectUrl()
    selectedEntry.value = null
    preview.value = null

    if (pushHistory && currentPath.value && currentPath.value !== targetPath) {
      historyStack.value.push(currentPath.value)
    }

    try {
      if (isElectronApp.value && window.whatwasitElectron?.fsExplorerListDir) {
        const res = await window.whatwasitElectron.fsExplorerListDir(targetPath)
        if (res.error) {
          explorerError.value = res.error
        }
        currentPath.value = res.path
        parentPath.value = res.parentPath
        entries.value = res.entries.map((e) => ({
          id: e.path,
          name: e.name,
          path: e.path,
          isDirectory: e.isDirectory,
          sizeBytes: e.sizeBytes,
          modifiedMs: e.modifiedMs,
          ext: e.ext,
          kind: classifyKind(e.isDirectory, e.ext),
        }))
        return
      }

      // Browser File System Access mode
      const dirHandle = browserDirMap.get(targetPath)
      if (!dirHandle) {
        explorerError.value = 'Folder handle not found. Select a mounted root on the left.'
        return
      }

      const list: ExplorerEntry[] = []
      browserFileMap.clear()

      for await (const child of dirHandle.values()) {
        if (list.length >= 400) break
        const childPath = `${targetPath}/${child.name}`
        if (child.kind === 'directory') {
          browserDirMap.set(childPath, child)
          list.push({
            id: childPath,
            name: child.name,
            path: childPath,
            isDirectory: true,
            sizeBytes: 0,
            modifiedMs: 0,
            ext: '',
            kind: 'folder',
          })
        } else {
          browserFileMap.set(childPath, child)
          let sizeBytes = 0
          let modifiedMs = 0
          try {
            const f = await child.getFile()
            sizeBytes = f.size
            modifiedMs = f.lastModified
          } catch {
            // Skip unreadable metadata
          }
          const parts = child.name.split('.')
          const ext = parts.length > 1 ? (parts.pop() || '').toLowerCase() : ''
          list.push({
            id: childPath,
            name: child.name,
            path: childPath,
            isDirectory: false,
            sizeBytes,
            modifiedMs,
            ext,
            kind: classifyKind(false, ext),
          })
        }
      }

      list.sort((a, b) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      })

      const parentSegs = targetPath.split('/').filter(Boolean)
      parentSegs.pop()
      currentPath.value = targetPath
      parentPath.value = parentSegs.length > 0 ? parentSegs.join('/') : null
      entries.value = list
    } finally {
      isLoading.value = false
    }
  }

  async function goBack() {
    const prev = historyStack.value.pop()
    if (prev) {
      await navigateTo(prev, false)
    }
  }

  async function goUp() {
    if (parentPath.value) {
      await navigateTo(parentPath.value, true)
    }
  }

  async function selectEntry(entry: ExplorerEntry) {
    if (entry.isDirectory) {
      await navigateTo(entry.path, true)
      return
    }

    selectedEntry.value = entry
    revokeActiveObjectUrl()
    preview.value = null
    isLoadingPreview.value = true

    try {
      if (isElectronApp.value && window.whatwasitElectron?.fsExplorerReadPreview) {
        const res = await window.whatwasitElectron.fsExplorerReadPreview(entry.path)
        preview.value = res ?? { kind: 'meta' }
        return
      }

      const fileHandle = browserFileMap.get(entry.path)
      if (!fileHandle) {
        preview.value = { kind: 'meta' }
        return
      }
      const file = await fileHandle.getFile()
      if (entry.kind === 'image' && file.size <= 8 * 1024 * 1024) {
        const url = URL.createObjectURL(file)
        activeObjectUrl = url
        preview.value = { kind: 'image', objectUrl: url }
      } else if (entry.ext === 'pdf' && file.size <= 25 * 1024 * 1024) {
        const url = URL.createObjectURL(file)
        activeObjectUrl = url
        preview.value = { kind: 'pdf', objectUrl: url }
      } else if ((entry.kind === 'code' || entry.ext === 'txt' || entry.ext === 'md' || entry.ext === 'csv') && file.size <= 512 * 1024) {
        const raw = await file.text()
        preview.value = {
          kind: 'text',
          text: raw.slice(0, 14000),
          truncated: raw.length > 14000,
        }
      } else {
        preview.value = { kind: 'meta' }
      }
    } finally {
      isLoadingPreview.value = false
    }
  }

  async function openWithOsApp(entry: ExplorerEntry) {
    if (isElectronApp.value && window.whatwasitElectron?.fsExplorerOpenItem) {
      await window.whatwasitElectron.fsExplorerOpenItem(entry.path)
      return
    }
    const fileHandle = browserFileMap.get(entry.path)
    if (fileHandle) {
      const file = await fileHandle.getFile()
      const url = URL.createObjectURL(file)
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  async function revealInOs(entry: ExplorerEntry) {
    if (isElectronApp.value && window.whatwasitElectron?.fsExplorerRevealItem) {
      await window.whatwasitElectron.fsExplorerRevealItem(entry.path)
    }
  }

  async function getImageDataUrlForVault(entry: ExplorerEntry): Promise<string | undefined> {
    if (preview.value?.dataUrl) return preview.value.dataUrl
    const fileHandle = browserFileMap.get(entry.path)
    if (!fileHandle || entry.kind !== 'image') return undefined
    const file = await fileHandle.getFile()
    return await new Promise<string | undefined>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined)
      reader.onerror = () => resolve(undefined)
      reader.readAsDataURL(file)
    })
  }

  void initExplorer()

  return {
    isElectronApp,
    isBrowserFsSupported,
    permissionGranted,
    needsBrowserResume,
    isLoading,
    explorerError,
    roots,
    currentPath,
    parentPath,
    breadcrumbs,
    entries,
    selectedEntry,
    preview,
    isLoadingPreview,
    canGoBack: computed(() => historyStack.value.length > 0),
    grantPermission,
    resumeBrowserPermission,
    mountBrowserFolder,
    mountDroppedFolders,
    pinSelectedFolders,
    removeMountedRoot,
    revokePermission,
    navigateTo,
    goBack,
    goUp,
    selectEntry,
    openWithOsApp,
    revealInOs,
    getImageDataUrlForVault,
  }
}
