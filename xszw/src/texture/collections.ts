import { updateSavedRecord } from '../collection-update'
import { collectionsChanged } from '../collection-events'
import type { TextureProject } from './project'

export type SavedTexture = { id: string; name: string; created: number; thumbnail: string }
type Change = { save: SavedTexture; project: TextureProject } | { update: SavedTexture; project: TextureProject } | { remove: string }

function openTextureCollections() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('xiangsu-zaowu-textures', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('works', { keyPath: 'id' })
      request.result.createObjectStore('projects')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function textureCollections(change?: Change): Promise<SavedTexture[]> {
  const db = await openTextureCollections()
  try {
    return await new Promise<SavedTexture[]>((resolve, reject) => {
      const tx = db.transaction(change ? ['works', 'projects'] : ['works'], change ? 'readwrite' : 'readonly')
      const store = tx.objectStore('works')
      let updateError: (() => Error | undefined) | undefined
      if (change) {
        const projects = tx.objectStore('projects')
        if ('save' in change) {
          store.put(change.save)
          projects.put(change.project, change.save.id)
        } else if ('update' in change) {
          updateError = updateSavedRecord(store, change.update, () => { projects.put(change.project, change.update.id) })
        } else {
          store.delete(change.remove)
          projects.delete(change.remove)
        }
      }
      const list = change ? undefined : store.getAll()
      tx.oncomplete = () => {
        if (change) collectionsChanged()
        resolve(list?.result ?? [])
      }
      tx.onabort = () => reject(updateError?.() ?? tx.error ?? new Error('纹理收藏暂时无法读取。'))
    })
  } finally {
    db.close()
  }
}

export async function getTextureCollection(id: string): Promise<TextureProject> {
  const db = await openTextureCollections()
  try {
    return await new Promise<TextureProject>((resolve, reject) => {
      const tx = db.transaction('projects', 'readonly')
      const request = tx.objectStore('projects').get(id)
      tx.oncomplete = () => request.result ? resolve(request.result) : reject(new Error('这项纹理收藏已被移除。'))
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}
