import { MissingSavedWorkError, updateSavedRecord } from '../collection-update'
import { collectionsChanged } from '../collection-events'
import { readProject } from './project'
import type { Project } from './model'

export type SavedWave = { id: string; name: string; created: number; thumbnail: string; project: Project }
type Change = { type: 'save'; wave: SavedWave } | { type: 'update'; wave: SavedWave } | { type: 'remove'; id: string }

const legacyKey = 'xiangsu-zaowu:wave-collections:v1'
const storeName = 'works'

function readValues(input: unknown): SavedWave[] {
  if (!Array.isArray(input)) return []
  return input.flatMap(value => {
    try {
      if (!value || typeof value.id !== 'string' || typeof value.thumbnail !== 'string' || !value.thumbnail.startsWith('data:image/')) return []
      return [{ ...value, project: readProject(value.project) } as SavedWave]
    } catch { return [] }
  }).sort((a,b)=>b.created-a.created)
}

function readLegacy() {
  try {
    const raw=localStorage.getItem(legacyKey)
    return {raw, waves:readValues(JSON.parse(raw??'[]'))}
  } catch { return {raw:null,waves:[]} }
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open('xiangsu-zaowu-wave',1)
    request.onupgradeneeded=()=>request.result.createObjectStore(storeName,{keyPath:'id'})
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })
}

export async function waveCollections(change?:Change):Promise<SavedWave[]> {
  const legacy=readLegacy()
  let db:IDBDatabase
  try { db=await openDatabase() }
  catch {
    if(!change)return legacy.waves
    let values: SavedWave[]
    if (change.type === 'update') {
      const current = legacy.waves.find(item => item.id === change.wave.id)
      if (!current) throw new MissingSavedWorkError()
      values = legacy.waves.map(item => item.id === current.id
        ? { ...change.wave, name: current.name, created: current.created } : item)
    } else {
      values = change.type === 'save' ? [change.wave, ...legacy.waves] : legacy.waves.filter(item => item.id !== change.id)
    }
    localStorage.setItem(legacyKey,JSON.stringify(values))
    collectionsChanged()
    return values
  }

  try {
    return await new Promise<SavedWave[]>((resolve,reject)=>{
      const writable=Boolean(change||legacy.waves.length)
      const tx=db.transaction(storeName,writable?'readwrite':'readonly')
      const records=tx.objectStore(storeName)
      for(const wave of legacy.waves)records.put(wave)
      if(change?.type==='save')records.put(change.wave)
      if(change?.type==='remove')records.delete(change.id)
      let list: IDBRequest | undefined
      const readAll = () => { list = records.getAll() }
      const updateError = change?.type === 'update' ? updateSavedRecord(records, change.wave, readAll) : undefined
      if (change?.type !== 'update') readAll()
      tx.oncomplete=()=>{
        // Keep an old snapshot if another tab wrote to it while the transaction ran.
        if(legacy.raw&&legacy.waves.length){
          try { if(localStorage.getItem(legacyKey)===legacy.raw)localStorage.removeItem(legacyKey) } catch { /* The migrated copy is already committed. */ }
        }
        if(change)collectionsChanged()
        resolve(readValues(list?.result))
      }
      tx.onabort=()=>reject(updateError?.() ?? tx.error ?? new Error('音波收藏保存失败。'))
    })
  } finally {
    db.close()
  }
}
