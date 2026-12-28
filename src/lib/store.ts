import type { Draw, GameId } from './games'

export type Saved = { draws: Draw[]; checkedAt: number }

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('loterias', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('resultados')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('resultados', mode)
      const request = action(transaction.objectStore('resultados'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

// Storage can be blocked or full. The app then works from memory and downloads again next time.
export const readSaved = (id: GameId) => run<Saved | undefined>('readonly', (store) => store.get(id)).catch(() => undefined)
export const writeSaved = (id: GameId, saved: Saved) => run('readwrite', (store) => store.put(saved, id)).catch(() => undefined)
