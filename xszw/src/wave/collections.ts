import { readProject } from './project'
import type { Project } from './model'

export type SavedWave = { id: string; name: string; created: number; thumbnail: string; project: Project }
const key = 'xiangsu-zaowu:wave-collections:v1'
export function loadCollections(): SavedWave[] {
  try {
    const values: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    if (!Array.isArray(values)) return []
    return values.flatMap(value => {
      try {
        if (!value || typeof value.id !== 'string' || typeof value.thumbnail !== 'string' || !value.thumbnail.startsWith('data:image/')) return []
        return [{ ...value, project: readProject(value.project) } as SavedWave]
      } catch { return [] }
    })
  } catch { return [] }
}
export function storeCollections(values: SavedWave[]) {
  localStorage.setItem(key, JSON.stringify(values))
}
