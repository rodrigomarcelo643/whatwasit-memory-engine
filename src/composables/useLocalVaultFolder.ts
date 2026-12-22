import { computed, ref } from 'vue'
import type { DemoMemory } from '@/composables/useVaultStore'

interface WritableStreamLike {
  write: (data: Blob | string | ArrayBuffer) => Promise<void>
  close: () => Promise<void>
}

interface FileHandleLike {
  createWritable: () => Promise<WritableStreamLike>
}

interface DirectoryHandleLike {
  name: string
  getDirectoryHandle: (name: string, options?: { create?: boolean }) => Promise<DirectoryHandleLike>
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<FileHandleLike>
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'prompt' | 'denied'>
}

type ShowDirPickerFn = (options?: {
  id?: string
  mode?: 'read' | 'readwrite'
  startIn?: string
}) => Promise<DirectoryHandleLike>

const META_STORAGE_KEY = 'whatwasit_local_folder_meta'
const IDB_NAME = 'whatwasit_fs_handles'
const IDB_STORE = 'handles'
const IDB_KEY = 'local_vault_root'

const isConnected = ref(false)
const needsPermissionResume = ref(false)
const folderName = ref<string | null>(null)
const isSyncingFolder = ref(false)
const lastSyncedAt = ref<string | null>(null)
const syncedFileCount = ref(0)
const folderError = ref<string | null>(null)

let rootDirHandle: DirectoryHandleLike | null = null
let hydrated = false

// ==================== IndexedDB Handle Persistence ====================
function openHandleDb(): Promise<IDBDatabase> {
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

async function saveHandleToIdb(handle: DirectoryHandleLike): Promise<void> {
  try {
    const db = await openHandleDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(handle, IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // Ignore IDB errors in restricted/private tabs
  }
}

async function loadHandleFromIdb(): Promise<DirectoryHandleLike | null> {
  try {
    const db = await openHandleDb()
    return await new Promise<DirectoryHandleLike | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => resolve((req.result as DirectoryHandleLike) || null)
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}

async function clearHandleFromIdb(): Promise<void> {
  try {
    const db = await openHandleDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // Ignore
  }
}

function saveMetaToLocalStorage() {
  try {
    localStorage.setItem(
      META_STORAGE_KEY,
      JSON.stringify({
        folderName: folderName.value,
        lastSyncedAt: lastSyncedAt.value,
        syncedFileCount: syncedFileCount.value,
      }),
    )
  } catch {
    // Ignore
  }
}

function clearMetaFromLocalStorage() {
  try {
    localStorage.removeItem(META_STORAGE_KEY)
  } catch {
    // Ignore
  }
}

async function hydrateSavedFolder() {
  if (hydrated || typeof window === 'undefined') return
  hydrated = true

  try {
    const raw = localStorage.getItem(META_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed.folderName) folderName.value = parsed.folderName
      if (parsed.lastSyncedAt) lastSyncedAt.value = parsed.lastSyncedAt
      if (typeof parsed.syncedFileCount === 'number') syncedFileCount.value = parsed.syncedFileCount
    }
  } catch {
    // Ignore
  }

  const savedHandle = await loadHandleFromIdb()
  if (!savedHandle) return

  rootDirHandle = savedHandle
  folderName.value = savedHandle.name

  try {
    const perm = savedHandle.queryPermission
      ? await savedHandle.queryPermission({ mode: 'readwrite' })
      : 'granted'

    if (perm === 'granted') {
      isConnected.value = true
      needsPermissionResume.value = false
    } else if (perm === 'prompt') {
      // Browser remembered the folder across refresh; needs 1-click user gesture to resume writing
      isConnected.value = false
      needsPermissionResume.value = true
    } else {
      isConnected.value = false
      needsPermissionResume.value = false
    }
  } catch {
    needsPermissionResume.value = true
  }
}

// ==================== File Helpers ====================
function sanitizeFileName(raw: string, fallback = 'Untitled'): string {
  const cleaned = raw
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
  return cleaned || fallback
}

async function dataUrlOrSrcToBlob(src: string): Promise<{ blob: Blob; ext: string } | null> {
  try {
    const res = await fetch(src)
    if (!res.ok) return null
    const blob = await res.blob()
    const type = (blob.type || 'image/png').toLowerCase()
    const ext = type.includes('jpeg') || type.includes('jpg')
      ? 'jpg'
      : type.includes('webp')
        ? 'webp'
        : type.includes('gif')
          ? 'gif'
          : 'png'
    return { blob, ext }
  } catch {
    return null
  }
}

async function writeTextFile(dir: DirectoryHandleLike, fileName: string, content: string) {
  const handle = await dir.getFileHandle(fileName, { create: true })
  const writable = await handle.createWritable()
  await writable.write(content)
  await writable.close()
}

async function writeBlobFile(dir: DirectoryHandleLike, fileName: string, blob: Blob) {
  const handle = await dir.getFileHandle(fileName, { create: true })
  const writable = await handle.createWritable()
  await writable.write(blob)
  await writable.close()
}

async function writeMemoryIntoRoot(root: DirectoryHandleLike, memory: DemoMemory): Promise<number> {
  const spaceFolderName = sanitizeFileName(memory.category || 'Personal', 'Personal')
  const spaceDir = await root.getDirectoryHandle(spaceFolderName, { create: true })
  const baseName = sanitizeFileName(memory.title || memory.id, memory.id)

  // Save only the actual image file (no .json sidecars)
  if (memory.image) {
    const imgData = await dataUrlOrSrcToBlob(memory.image)
    if (imgData) {
      await writeBlobFile(spaceDir, `${baseName}.${imgData.ext}`, imgData.blob)
      return 1
    }
  }

  // For text-only memories without an image, save a clean plain-text note (.txt)
  const noteLines = [
    memory.title,
    memory.price ? `Detail: ${memory.price}` : '',
    memory.location ? `Location: ${memory.location}` : '',
    memory.notes ? `\n${memory.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  await writeTextFile(spaceDir, `${baseName}.txt`, noteLines)
  return 1
}

export function useLocalVaultFolder() {
  void hydrateSavedFolder()

  const isSupported = computed(
    () => typeof window !== 'undefined' && 'showDirectoryPicker' in window,
  )

  async function syncAllToLocalFolder(spaces: string[], memories: DemoMemory[]): Promise<boolean> {
    if (!rootDirHandle) return false
    isSyncingFolder.value = true
    folderError.value = null
    try {
      for (const space of spaces) {
        await rootDirHandle.getDirectoryHandle(sanitizeFileName(space, 'Personal'), { create: true })
      }

      let count = 0
      for (const mem of memories) {
        count += await writeMemoryIntoRoot(rootDirHandle, mem)
      }

      syncedFileCount.value = count
      lastSyncedAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      saveMetaToLocalStorage()
      return true
    } catch (err) {
      folderError.value =
        err instanceof Error ? err.message : 'Failed to write organized files to local folder.'
      return false
    } finally {
      isSyncingFolder.value = false
    }
  }

  async function resumeLocalVaultFolder(spaces: string[], memories: DemoMemory[]): Promise<boolean> {
    folderError.value = null
    if (!rootDirHandle) {
      return connectLocalVaultFolder(spaces, memories)
    }
    try {
      const perm = rootDirHandle.requestPermission
        ? await rootDirHandle.requestPermission({ mode: 'readwrite' })
        : 'granted'
      if (perm !== 'granted') {
        folderError.value = 'Folder write permission was not granted.'
        return false
      }
      isConnected.value = true
      needsPermissionResume.value = false
      await syncAllToLocalFolder(spaces, memories)
      return true
    } catch {
      return connectLocalVaultFolder(spaces, memories)
    }
  }

  async function connectLocalVaultFolder(spaces: string[], memories: DemoMemory[]): Promise<boolean> {
    folderError.value = null
    const picker = (window as unknown as { showDirectoryPicker?: ShowDirPickerFn })
      .showDirectoryPicker
    if (!picker) {
      folderError.value =
        'Local folder sync requires Chrome, Edge, or Brave on desktop (File System Access API).'
      return false
    }

    try {
      const handle = await picker({
        id: 'whatwasit-local-vault-storage',
        mode: 'readwrite',
        startIn: 'documents',
      })

      rootDirHandle = handle
      folderName.value = handle.name
      isConnected.value = true
      needsPermissionResume.value = false
      await saveHandleToIdb(handle)
      saveMetaToLocalStorage()

      await syncAllToLocalFolder(spaces, memories)
      return true
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return false
      }
      folderError.value =
        err instanceof Error ? err.message : 'Unable to connect to the selected local folder.'
      return false
    }
  }

  async function saveMemoryToLocalFolder(memory: DemoMemory): Promise<void> {
    if (!rootDirHandle || !isConnected.value) return
    try {
      const written = await writeMemoryIntoRoot(rootDirHandle, memory)
      syncedFileCount.value += written
      lastSyncedAt.value = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      saveMetaToLocalStorage()
    } catch {
      // Ignore if permission needs re-grant
    }
  }

  function disconnectLocalVaultFolder() {
    rootDirHandle = null
    isConnected.value = false
    needsPermissionResume.value = false
    folderName.value = null
    lastSyncedAt.value = null
    syncedFileCount.value = 0
    clearMetaFromLocalStorage()
    void clearHandleFromIdb()
  }

  return {
    isSupported,
    isConnected,
    needsPermissionResume,
    folderName,
    isSyncingFolder,
    lastSyncedAt,
    syncedFileCount,
    folderError,
    connectLocalVaultFolder,
    resumeLocalVaultFolder,
    syncAllToLocalFolder,
    saveMemoryToLocalFolder,
    disconnectLocalVaultFolder,
  }
}
