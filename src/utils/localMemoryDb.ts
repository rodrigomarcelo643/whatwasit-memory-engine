import type { DemoMemory } from '@/composables/useVaultStore'

const DB_NAME = 'whatwasit_offline_vault'
const STORE_NAME = 'kv'
const MEMORIES_KEY = 'offline_memories_v1'

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function saveOfflineMemories(list: DemoMemory[]): Promise<void> {
  try {
    const db = await openVaultDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      // Clone plain data cleanly for IndexedDB structured clone
      const plain = list.map((m) => ({
        id: m.id,
        title: m.title,
        category: m.category,
        source: m.source,
        savedAgo: m.savedAgo,
        savedDaysAgo: m.savedDaysAgo,
        createdAtMs: m.createdAtMs,
        price: m.price,
        detailKind: m.detailKind,
        location: m.location,
        ocrText: m.ocrText,
        notes: m.notes,
        tags: [...m.tags],
        image: m.image,
      }))
      tx.objectStore(STORE_NAME).put(plain, MEMORIES_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    // Ignore IDB errors in private browsing
  }
}

export async function loadOfflineMemories(): Promise<DemoMemory[] | null> {
  try {
    const db = await openVaultDb()
    return await new Promise<DemoMemory[] | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(MEMORIES_KEY)
      req.onsuccess = () => {
        const val = req.result
        resolve(Array.isArray(val) ? (val as DemoMemory[]) : null)
      }
      req.onerror = () => reject(req.error)
    })
  } catch {
    return null
  }
}
