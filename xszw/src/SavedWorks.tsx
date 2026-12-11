import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { BookmarkSimple, Trash } from '@phosphor-icons/react'
import { designStore } from './studio'
import type { SavedDesign } from './studio'
import type { SavedWave } from './wave/collections'
import type { SavedTexture } from './texture/collections'
import { COLLECTIONS_CHANGED } from './collection-events'
import { StudioBrand, StudioRail } from './StudioNavigation'
import type { StudioView } from './StudioNavigation'

export type SavedWork = { kind: 'image'; work: SavedDesign } | { kind: 'wave'; work: SavedWave } | { kind: 'texture'; work: SavedTexture }
type SavedWorksState = ReturnType<typeof useSavedWorks>
const keyOf = (item: SavedWork) => item.kind + ':' + item.work.id

export function useSavedWorks() {
  const [items, setItems] = useState<SavedWork[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState<string | null>(null)
  const sequence = useRef(0)
  const refresh = useCallback(async () => {
    const request = ++sequence.current
    const results = await Promise.allSettled([
      designStore('list'), import('./wave/collections').then(module => module.waveCollections()),
      import('./texture/collections').then(module => module.textureCollections()),
    ])
    if (request !== sequence.current) return
    const images: SavedWork[] = results[0].status === 'fulfilled' ? results[0].value.map(work => ({kind:'image', work})) : []
    const waves: SavedWork[] = results[1].status === 'fulfilled' ? results[1].value.map(work => ({kind:'wave', work})) : []
    const textures: SavedWork[] = results[2].status === 'fulfilled' ? results[2].value.map(work => ({kind:'texture', work})) : []
    setItems([...images, ...waves, ...textures].sort((a,b) => b.work.created - a.work.created || keyOf(a).localeCompare(keyOf(b))))
    setError(results.some(result => result.status === 'rejected') ? '部分收藏暂时无法读取，请重试。' : '')
    setLoading(false)
  }, [])
  useEffect(() => {
    const update = () => { void refresh() }
    update()
    window.addEventListener(COLLECTIONS_CHANGED, update)
    window.addEventListener('focus', update)
    return () => { sequence.current++; window.removeEventListener(COLLECTIONS_CHANGED, update); window.removeEventListener('focus', update) }
  }, [refresh])
  const remove = async (item: SavedWork) => {
    setRemoving(keyOf(item)); setError('')
    try {
      if (item.kind === 'image') await designStore('delete', item.work.id)
      else if (item.kind === 'wave') await (await import('./wave/collections')).waveCollections({type:'remove', id:item.work.id})
      else await (await import('./texture/collections')).textureCollections({remove:item.work.id})
      await refresh()
    } catch { setError('移除失败，请重试。') }
    finally { setRemoving(null) }
  }
  return {items, loading, error, removing, refresh, remove}
}

export default function SavedWorks({state, onRestore, onSelect, scrollPosition}: {
  state: SavedWorksState; onRestore: (item: SavedWork) => void
  onSelect: (view: StudioView) => void; scrollPosition: RefObject<number>
}) {
  const viewport = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!state.loading && viewport.current) viewport.current.scrollTop = scrollPosition.current
  }, [scrollPosition, state.loading])

  return <div className="app-shell">
    <a className="skip-link" href="#saved-gallery">跳到收藏作品库</a>
    <header className="app-header"><StudioBrand/></header>
    <div className="studio-layout">
      <StudioRail active="saved" hasSaved={state.items.length > 0} onSelect={onSelect}/>
      <main ref={viewport} id="saved-gallery" className="saved-gallery" aria-labelledby="saved-gallery-title"
        onScroll={event => { scrollPosition.current = event.currentTarget.scrollTop }}>
        <header className="saved-gallery-heading">
          <h1 id="saved-gallery-title">收藏作品</h1>
          {!state.loading && <span>{state.items.length} 件</span>}
        </header>
        {state.error && <div className="collection-error" role="status">
          <p>{state.error}</p><button className="button quiet" onClick={() => void state.refresh()}>重试</button>
        </div>}
        <div className="saved-list" aria-label="全部收藏" aria-busy={state.loading}>
          {state.loading && <p className="collection-loading" role="status">正在读取收藏…</p>}
          {!state.loading && !state.items.length && <div className="empty-state"><BookmarkSimple size={36}/><h2>暂无收藏</h2></div>}
          {!state.loading && state.items.map(item => {
            const { work } = item
            const kind = { image: '图像', wave: '音波', texture: '纹理' }[item.kind]
            const date = new Date(Number.isFinite(work.created) ? work.created : 0)
            return <article className="saved-card" key={keyOf(item)} data-work-key={keyOf(item)} data-kind={item.kind}>
              <button onClick={() => {
                if (viewport.current) scrollPosition.current = viewport.current.scrollTop
                onRestore(item)
              }} aria-label={`恢复${kind}收藏：${work.name}`}>
                <img src={work.thumbnail} alt={work.name} width={240} height={160} loading="lazy" decoding="async"/>
                <strong>{work.name}</strong>
                <span className="collection-meta"><span className="collection-kind">{kind}</span>
                  <time dateTime={date.toISOString()}>{date.toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
                </span>
              </button>
              <button className="icon-button delete-design" aria-label={`移除${kind}收藏：${work.name}`}
                disabled={state.removing !== null} onClick={() => void state.remove(item)}><Trash size={17}/></button>
            </article>
          })}
        </div>
      </main>
    </div>
  </div>
}
