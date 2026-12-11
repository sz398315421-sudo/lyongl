export class MissingSavedWorkError extends Error {
  constructor() {
    super('原收藏已被移除，可以另存为新收藏。')
  }
}

export function updateSavedRecord<T extends { id: string; name: string; created: number }>(
  store: IDBObjectStore, snapshot: T, afterUpdate?: () => void,
) {
  let missing = false
  const request = store.get(snapshot.id)
  request.onsuccess = () => {
    const existing = request.result as T | undefined
    if (!existing) {
      missing = true
      store.transaction.abort()
      return
    }
    store.put({ ...snapshot, name: existing.name, created: existing.created })
    afterUpdate?.()
  }
  return () => missing ? new MissingSavedWorkError() : undefined
}
