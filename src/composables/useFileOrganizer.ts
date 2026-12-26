import { computed, ref } from 'vue'
import type {
  FsDirHandle,
  FsFileHandle,
  OrganizedCategory,
  OrganizedFileEntry,
  OrganizeMode,
  OrganizerNameRule,
  OrganizerPreferences,
} from '@/@types/files'
import { useToast } from '@/composables/useToast'

export type {
  OrganizedCategory,
  OrganizedFileEntry,
  OrganizeMode,
  OrganizerNameRule,
  OrganizerPreferences,
}

const IDB_NAME = 'whatwasit_organizer_handles'
const IDB_STORE = 'handles'
const IDB_KEY = 'downloads_source_dir'
const META_KEY = 'whatwasit_organizer_meta'
const PREFS_KEY = 'whatwasit_organizer_prefs_v1'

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

const DEFAULT_PREFS: OrganizerPreferences = {
  mode: 'by-name',
  rootFolderName: 'Organized-Files',
  addDatePrefix: false,
  groupByFirstLetter: true,
  nameRules: [
    { id: 'rule-receipts', keyword: 'receipt, invoice, bill, payment', folderName: 'Receipts' },
    { id: 'rule-work', keyword: 'resume, cv, report, doc, contract', folderName: 'Work & Docs' },
    { id: 'rule-snips', keyword: 'screenshot, snip, capture, img', folderName: 'Screenshots' },
  ],
}

function stripIllegalPathChars(name: string): string {
  const withoutControl = Array.from(name)
    .filter((ch) => ch.charCodeAt(0) >= 32)
    .join('')
  return withoutControl
    .replace(/[<>:"/\\|?*]/g, '')
    .trim()
    .replace(/\.+$/, '')
}

export function sanitizeFolderName(name: string, fallback = 'Download Files'): string {
  return stripIllegalPathChars(name) || fallback
}

export function sanitizeFileName(name: string, fallback: string): string {
  return stripIllegalPathChars(name) || fallback
}

function loadPrefs(): OrganizerPreferences {
  if (typeof window === 'undefined')
    return { ...DEFAULT_PREFS, nameRules: [...DEFAULT_PREFS.nameRules] }
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return { ...DEFAULT_PREFS, nameRules: [...DEFAULT_PREFS.nameRules] }
    const parsed = JSON.parse(raw) as Partial<OrganizerPreferences>
    return {
      mode:
        parsed.mode === 'by-name' || parsed.mode === 'by-type' || parsed.mode === 'by-date-type'
          ? parsed.mode
          : DEFAULT_PREFS.mode,
      rootFolderName: sanitizeFolderName(parsed.rootFolderName || DEFAULT_PREFS.rootFolderName),
      addDatePrefix: Boolean(parsed.addDatePrefix),
      groupByFirstLetter:
        typeof parsed.groupByFirstLetter === 'boolean' ? parsed.groupByFirstLetter : true,
      nameRules: Array.isArray(parsed.nameRules) ? parsed.nameRules : [...DEFAULT_PREFS.nameRules],
    }
  } catch {
    return { ...DEFAULT_PREFS, nameRules: [...DEFAULT_PREFS.nameRules] }
  }
}

function savePrefs(prefs: OrganizerPreferences) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage errors
  }
}

export function classifyFileName(fileName: string): OrganizedCategory {
  const parts = fileName.split('.')
  const ext = parts.length > 1 ? (parts.pop() || '').toLowerCase() : ''
  return EXT_CATEGORY_MAP[ext] ?? 'Other Files'
}

export function resolveFolderForFile(fileName: string, prefs: OrganizerPreferences): string {
  if (prefs.mode === 'by-name') {
    const lower = fileName.toLowerCase()
    for (const rule of prefs.nameRules) {
      const folder = sanitizeFolderName(rule.folderName, '')
      if (!folder) continue
      const keywords = rule.keyword
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter(Boolean)
      if (keywords.some((kw) => lower.includes(kw))) {
        return folder
      }
    }

    if (prefs.groupByFirstLetter) {
      const stripped = fileName.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, '').trim()
      const firstChar = stripped.charAt(0).toUpperCase()
      if (/^[A-Z]$/.test(firstChar)) return firstChar
      return '0-9 & Symbols'
    }
  }

  return classifyFileName(fileName)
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
const organizerPrefs = ref<OrganizerPreferences>(loadPrefs())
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
        outputFolderLabel: `${handle.name}/${organizerPrefs.value.rootFolderName}`,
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
  const rootName = sanitizeFolderName(organizerPrefs.value.rootFolderName)
  let outRoot: FsDirHandle
  try {
    outRoot = await root.getDirectoryHandle(rootName, { create: false })
  } catch {
    // Fallback to legacy folder name if user hasn't migrated yet
    if (rootName !== 'WhatWasIT-Organized') {
      try {
        outRoot = await root.getDirectoryHandle('WhatWasIT-Organized', { create: false })
      } catch {
        return []
      }
    } else {
      return []
    }
  }

  for await (const level1 of outRoot.values()) {
    if (level1.kind === 'file') {
      const file = await level1.getFile()
      const { monthFolder, dayPrefix } = getDateParts(file.lastModified)
      const ext = (level1.name.split('.').pop() || '').toLowerCase()
      results.push({
        id: `${rootName}-root-${level1.name}`,
        originalName: level1.name.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, ''),
        organizedName: level1.name,
        category: 'Root',
        monthFolder,
        dayPrefix,
        relativePath: level1.name,
        sizeBytes: file.size,
        ext,
        organizedAt: new Date(file.lastModified).toISOString(),
      })
      continue
    }

    if (level1.kind !== 'directory') continue
    const isMonthDir = /^\d{4}-\d{2}$/.test(level1.name)

    for await (const level2 of level1.values()) {
      if (level2.kind === 'file') {
        const file = await level2.getFile()
        const { monthFolder, dayPrefix } = getDateParts(file.lastModified)
        const ext = (level2.name.split('.').pop() || '').toLowerCase()
        results.push({
          id: `${level1.name}-${level2.name}`,
          originalName: level2.name.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, ''),
          organizedName: level2.name,
          category: level1.name,
          monthFolder: isMonthDir ? level1.name : monthFolder,
          dayPrefix,
          relativePath: `${level1.name}/${level2.name}`,
          sizeBytes: file.size,
          ext,
          organizedAt: new Date(file.lastModified).toISOString(),
        })
      } else if (level2.kind === 'directory') {
        for await (const level3 of level2.values()) {
          if (level3.kind !== 'file') continue
          const file = await level3.getFile()
          const { monthFolder, dayPrefix } = getDateParts(file.lastModified)
          const ext = (level3.name.split('.').pop() || '').toLowerCase()
          results.push({
            id: `${level1.name}-${level2.name}-${level3.name}`,
            originalName: level3.name.replace(/^\d{4}-\d{2}-\d{2}_\d{3}_/, ''),
            organizedName: level3.name,
            category: level2.name,
            monthFolder: isMonthDir ? level1.name : monthFolder,
            dayPrefix,
            relativePath: `${level1.name}/${level2.name}/${level3.name}`,
            sizeBytes: file.size,
            ext,
            organizedAt: new Date(file.lastModified).toISOString(),
          })
        }
      }
    }
  }

  return results.sort((a, b) => b.organizedAt.localeCompare(a.organizedAt))
}

// Adding Next Browser Sequence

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

async function ensureUniqueBrowserFileName(dir: FsDirHandle, desiredName: string): Promise<string> {
  const existing = new Set<string>()
  for await (const entry of dir.values()) {
    if (entry.kind === 'file') existing.add(entry.name.toLowerCase())
  }
  if (!existing.has(desiredName.toLowerCase())) return desiredName

  const dotIdx = desiredName.lastIndexOf('.')
  const base = dotIdx > 0 ? desiredName.slice(0, dotIdx) : desiredName
  const ext = dotIdx > 0 ? desiredName.slice(dotIdx) : ''
  let n = 2
  while (existing.has(`${base} (${n})${ext}`.toLowerCase())) {
    n++
  }
  return `${base} (${n})${ext}`
}

async function scanAndOrganizeBrowserDir(root: FsDirHandle): Promise<OrganizedFileEntry[]> {
  const prefs = organizerPrefs.value
  const rootName = sanitizeFolderName(prefs.rootFolderName)
  const outRoot = await root.getDirectoryHandle(rootName, { create: true })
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
      const targetFolder = resolveFolderForFile(file.name, prefs)
      const { monthFolder, dayPrefix } = getDateParts(file.lastModified)

      let destDir: FsDirHandle
      let relPrefix: string
      if (prefs.mode === 'by-date-type') {
        const monthDir = await outRoot.getDirectoryHandle(monthFolder, { create: true })
        destDir = await monthDir.getDirectoryHandle(targetFolder, { create: true })
        relPrefix = `${monthFolder}/${targetFolder}`
      } else {
        destDir = await outRoot.getDirectoryHandle(targetFolder, { create: true })
        relPrefix = targetFolder
      }

      const alreadyDated = /^\d{4}-\d{2}-\d{2}_\d{3}_/.test(file.name)
      const rawFinalName =
        prefs.addDatePrefix && !alreadyDated
          ? `${dayPrefix}_${await nextBrowserSequence(destDir, dayPrefix)}_${file.name}`
          : file.name
      const finalName = await ensureUniqueBrowserFileName(destDir, rawFinalName)

      const destHandle = await destDir.getFileHandle(finalName, { create: true })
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
        category: targetFolder,
        monthFolder,
        dayPrefix,
        relativePath: `${relPrefix}/${finalName}`,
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

async function syncPrefsToElectron() {
  const electron = typeof window !== 'undefined' ? window.whatwasitElectron : undefined
  if (electron?.isElectron && electron.organizerSetConfig) {
    try {
      const state = await electron.organizerSetConfig({
        mode: organizerPrefs.value.mode,
        rootFolderName: sanitizeFolderName(organizerPrefs.value.rootFolderName),
        addDatePrefix: organizerPrefs.value.addDatePrefix,
        groupByFirstLetter: organizerPrefs.value.groupByFirstLetter,
        nameRules: organizerPrefs.value.nameRules.map((r) => ({ ...r })),
      })
      if (state.outputDir) outputFolderLabel.value = state.outputDir
      if (Array.isArray(state.files)) organizedFiles.value = state.files
    } catch {
      // Ignore if not connected yet
    }
  }
}

async function hydrateOrganizer() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  const electron = window.whatwasitElectron
  if (electron?.isElectron && electron.organizerListFiles) {
    connectionMode.value = 'electron'
    try {
      await syncPrefsToElectron()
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
          lastScanAt.value = new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })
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
  outputFolderLabel.value = `${saved.name}/${organizerPrefs.value.rootFolderName}`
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

  const isElectronApp = computed(() =>
    Boolean(typeof window !== 'undefined' && window.whatwasitElectron?.isElectron),
  )
  const isBrowserFsSupported = computed(
    () => typeof window !== 'undefined' && 'showDirectoryPicker' in window,
  )

  const totalSizeBytes = computed(() =>
    organizedFiles.value.reduce((acc, f) => acc + (f.sizeBytes || 0), 0),
  )

  const categoryCounts = computed(() => {
    const map: Record<string, number> = {}
    for (const f of organizedFiles.value) {
      map[f.category] = (map[f.category] ?? 0) + 1
    }
    return map
  })

  // Dynamic folder list: includes custom name-rule folders + any folders present on disk
  const availableFolders = computed(() => {
    const set = new Set<string>()
    for (const f of organizedFiles.value) {
      if (f.category) set.add(f.category)
    }
    if (set.size === 0) {
      if (organizerPrefs.value.mode === 'by-name') {
        for (const r of organizerPrefs.value.nameRules) {
          if (r.folderName.trim()) set.add(r.folderName.trim())
        }
      } else {
        for (const c of ORGANIZED_CATEGORIES) set.add(c)
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  })

  const availableMonths = computed(() =>
    Array.from(new Set(organizedFiles.value.map((f) => f.monthFolder))).sort((a, b) =>
      b.localeCompare(a),
    ),
  )

  async function updateOrganizerPrefs(patch: Partial<OrganizerPreferences>) {
    const next: OrganizerPreferences = {
      ...organizerPrefs.value,
      ...patch,
      rootFolderName: sanitizeFolderName(
        patch.rootFolderName ?? organizerPrefs.value.rootFolderName,
      ),
      nameRules: patch.nameRules ?? organizerPrefs.value.nameRules,
    }
    organizerPrefs.value = next
    savePrefs(next)

    if (sourceFolderLabel.value && connectionMode.value === 'browser-fs') {
      outputFolderLabel.value = `${sourceFolderLabel.value}/${next.rootFolderName}`
      if (browserDirHandle) {
        await saveBrowserHandle(browserDirHandle)
        organizedFiles.value = await listBrowserOrganizedTree(browserDirHandle)
      }
    } else if (connectionMode.value === 'electron') {
      await syncPrefsToElectron()
    }
    toast.success('Organization rules updated.', 'Local Vault Settings')
  }

  async function addNameRule(keyword: string, folderName: string) {
    const kw = keyword.trim()
    const folder = sanitizeFolderName(folderName, '')
    if (!kw || !folder) return
    const nextRules: OrganizerNameRule[] = [
      ...organizerPrefs.value.nameRules,
      { id: `rule-${Date.now()}`, keyword: kw, folderName: folder },
    ]
    await updateOrganizerPrefs({ nameRules: nextRules })
  }

  async function removeNameRule(id: string) {
    const nextRules = organizerPrefs.value.nameRules.filter((r) => r.id !== id)
    await updateOrganizerPrefs({ nameRules: nextRules })
  }

  /**
   * Renames and/or moves an organized file directly on disk (Browser FS or Electron).
   */
  async function editOrganizedFile(
    file: OrganizedFileEntry,
    patch: { newName: string; newFolder: string },
  ): Promise<boolean> {
    const safeName = sanitizeFileName(patch.newName, file.organizedName)
    const safeFolder = sanitizeFolderName(patch.newFolder, file.category)
    if (safeName === file.organizedName && safeFolder === file.category) {
      return true
    }

    const electron = window.whatwasitElectron
    if (connectionMode.value === 'electron' && electron?.organizerEditFile && file.fullPath) {
      try {
        const res = await electron.organizerEditFile({
          fullPath: file.fullPath,
          newName: safeName,
          newFolder: safeFolder,
        })
        if (!res.ok) {
          toast.error(res.error || 'Could not update file on disk.')
          return false
        }
        organizedFiles.value = res.files
        toast.success(`Updated "${safeName}" in ${safeFolder}.`, 'File Updated')
        return true
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to edit file.')
        return false
      }
    }

    if (browserDirHandle) {
      try {
        const rootName = sanitizeFolderName(organizerPrefs.value.rootFolderName)
        let outRoot: FsDirHandle
        try {
          outRoot = await browserDirHandle.getDirectoryHandle(rootName, { create: false })
        } catch {
          outRoot = await browserDirHandle.getDirectoryHandle('WhatWasIT-Organized', {
            create: true,
          })
        }

        // Locate the source parent directory from relativePath
        const parts = file.relativePath.split('/').filter(Boolean)
        const oldFileName = parts.pop() || file.organizedName
        let srcDir = outRoot
        for (const seg of parts) {
          srcDir = await srcDir.getDirectoryHandle(seg, { create: false })
        }

        const srcHandle = await srcDir.getFileHandle(oldFileName, { create: false })
        const srcBlob = await srcHandle.getFile()

        // Resolve destination folder directly under outRoot
        const destDir = await outRoot.getDirectoryHandle(safeFolder, { create: true })
        const uniqueDestName =
          srcDir === destDir && safeName.toLowerCase() === oldFileName.toLowerCase()
            ? safeName
            : await ensureUniqueBrowserFileName(destDir, safeName)

        const destHandle = await destDir.getFileHandle(uniqueDestName, { create: true })
        const writable = await destHandle.createWritable()
        await writable.write(await srcBlob.arrayBuffer())
        await writable.close()

        // Delete old entry after copy succeeds
        await srcDir.removeEntry(oldFileName)

        organizedFiles.value = await listBrowserOrganizedTree(browserDirHandle)
        toast.success(`Updated "${uniqueDestName}" in ${safeFolder}.`, 'File Updated')
        return true
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to edit file on device.')
        return false
      }
    }

    return false
  }

  async function connectDefaultDownloads(): Promise<boolean> {
    organizerError.value = null
    const electron = window.whatwasitElectron
    if (electron?.isElectron && electron.organizerConnectDownloads) {
      await syncPrefsToElectron()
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
      await syncPrefsToElectron()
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
        showDirectoryPicker?: (opts?: {
          id?: string
          mode?: 'read' | 'readwrite'
          startIn?: string
        }) => Promise<FsDirHandle>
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
      outputFolderLabel.value = `${handle.name}/${organizerPrefs.value.rootFolderName}`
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
        await syncPrefsToElectron()
        const res = await electron.organizerScanNow()
        organizedFiles.value = res.files
        lastScanAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        if (res.movedCount > 0) {
          toast.success(
            `Organized ${res.movedCount} ${res.movedCount === 1 ? 'file' : 'files'} into ${organizerPrefs.value.rootFolderName}.`,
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
            `Organized ${moved.length} ${moved.length === 1 ? 'file' : 'files'} into ${organizerPrefs.value.rootFolderName}.`,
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
              lastScanAt.value = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })
            }
          })
        }
      }, 5000)
      toast.success('Live Watch ON — checking for new files every 5s.')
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
    organizerPrefs,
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
    availableFolders,
    availableMonths,
    updateOrganizerPrefs,
    addNameRule,
    removeNameRule,
    editOrganizedFile,
    connectDefaultDownloads,
    pickFolderToOrganize,
    resumeBrowserFolder,
    scanAndOrganizeNow,
    toggleAutoWatch,
    openInOsExplorer,
    disconnectFolder,
  }
}
