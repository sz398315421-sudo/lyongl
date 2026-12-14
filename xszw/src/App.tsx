import SavedWorks, { useSavedWorks } from './SavedWorks'
import type { SavedWork } from './SavedWorks'
import { lazy, Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import ImageStudio from './ImageStudio'
import { StudioBrand, StudioRail } from './StudioNavigation'
import type { StudioView } from './StudioNavigation'

const WaveStudio = lazy(() => import('./wave/App'))
const TextureStudio = lazy(() => import('./texture/TextureStudio'))
const MaterialStudio = lazy(() => import('./material/MaterialStudio'))
const viewFromLocation = (): StudioView => {
  const tool = new URLSearchParams(location.search).get('tool')
  if (!tool && location.hash === '#materials') return 'material'
  return tool === 'wave' || tool === 'texture' || tool === 'material' || tool === 'saved' ? tool : 'effects'
}

type SavedOrigin = { kind: SavedWork['kind']; id: string }
type SavedEdit = { origin: SavedOrigin; pending?: SavedWork; ready?: boolean }
const savedView: Record<SavedWork['kind'], StudioView> = { image: 'effects', wave: 'wave', texture: 'texture' }

function editFromHistory(view: StudioView): SavedEdit | undefined {
  const origin = history.state?.savedOrigin
  if (!origin || !Object.hasOwn(savedView, origin.kind) || typeof origin.id !== 'string') return
  const ref = origin as SavedOrigin
  if (savedView[ref.kind] === view) return { origin: ref }
}

export default function App() {
  const collection = useSavedWorks()
  const [view, setView] = useState(viewFromLocation)
  const [savedEdit, setSavedEdit] = useState(() => editFromHistory(view))
  const savedScroll = useRef(0)
  const hasSaved = collection.items.length > 0
  const [materialFile, setMaterialFile] = useState<{file: File; asGlass: boolean}>()
  const [materialVisited, setMaterialVisited] = useState(() => view === 'material')
  const [materialActions, setMaterialActions] = useState<HTMLDivElement | null>(null)
  const [materialLibrary, setMaterialLibrary] = useState(false)
  const [imageVisited, setImageVisited] = useState(() => view === 'effects')
  const [textureVisited, setTextureVisited] = useState(() => view === 'texture')
  const activate = (next: StudioView, edit?: SavedEdit) => {
    setSavedEdit(edit)
    if (next === 'effects') setImageVisited(true)
    if (next === 'texture') setTextureVisited(true)
    if (next === 'material') setMaterialVisited(true)
    else setMaterialLibrary(false)
    setView(next)
  }
  useEffect(() => {
    const onHistory = () => {
      const next = viewFromLocation()
      activate(next, editFromHistory(next))
    }
    addEventListener('popstate', onHistory)
    return () => removeEventListener('popstate', onHistory)
  }, [])
  const savedOrigin = savedEdit?.origin
  const findSaved = useEffectEvent((origin: SavedOrigin) =>
    collection.items.find(item => item.kind === origin.kind && item.work.id === origin.id))
  useEffect(() => {
    if (!savedOrigin || collection.loading) return
    const pending = findSaved(savedOrigin)
    setSavedEdit(current => current?.origin === savedOrigin && !current.pending && !current.ready ? { ...current, pending } : current)
  }, [savedOrigin, collection.loading])

  const select = (next: StudioView, item?: SavedWork) => {
    const url = new URL(location.href)
    if (next === 'effects') url.searchParams.delete('tool')
    else url.searchParams.set('tool', next)
    if (url.hash === '#materials') url.hash = ''
    if (url.href === location.href && next === view) return
    const origin = item ? { kind: item.kind, id: item.work.id } : undefined
    history.pushState({ savedOrigin: origin }, '', url)
    activate(next, origin ? { origin, pending: item } : undefined)
  }
  const returnToSaved = savedOrigin ? () => history.back() : undefined
  const restored = (success: boolean) => {
    setSavedEdit(current => current && current.origin === savedOrigin
      ? { ...current, pending: undefined, ready: success } : current)
  }
  const pending = savedEdit?.pending
  const savedId = (kind: SavedWork['kind']) => savedEdit?.ready && savedOrigin?.kind === kind ? savedOrigin.id : undefined
  const restoreWork = (item: SavedWork) => select(savedView[item.kind], item)
  return <>
    {view === 'saved' && <SavedWorks state={collection} onRestore={restoreWork} onSelect={select} scrollPosition={savedScroll}/>}
    {imageVisited && <div hidden={view !== 'effects'}><ImageStudio hasSaved={hasSaved} onBackToSaved={returnToSaved} restoreImage={pending?.kind === 'image' ? pending.work : undefined} savedWorkId={savedId('image')} onRestoreComplete={restored} active={view === 'effects'} onSelect={select} materialFile={materialFile} onMaterialApplied={()=>setMaterialFile(undefined)}/></div>}
    {view === 'wave' && <Suspense fallback={
      <div className="app-shell"><header className="app-header"><StudioBrand/></header>
        <div className="studio-layout"><StudioRail active="wave" hasSaved={hasSaved} onSelect={select}/><p className="wave-loading" role="status">正在打开程序音波…</p></div>
      </div>
    }><WaveStudio hasSaved={hasSaved} onBackToSaved={returnToSaved} restoreWave={pending?.kind === 'wave' ? pending.work : undefined} savedWorkId={savedId('wave')} onRestoreComplete={restored} onSelect={select}/></Suspense>}
    {textureVisited && <div hidden={view !== 'texture'}><Suspense fallback={
      <div className="app-shell"><header className="app-header"><StudioBrand/></header>
        <div className="studio-layout"><StudioRail active="texture" onSelect={select}/>
          <div className="workspace-bar"><p role="status">正在打开程序化纹理…</p></div>
        </div>
      </div>
    }><TextureStudio active={view === 'texture'} onSelect={select} hasSaved={hasSaved} onBackToSaved={returnToSaved}
      restoreProject={pending?.kind === 'texture' ? pending.work : undefined} savedWorkId={savedId('texture')} onRestoreComplete={restored}/></Suspense></div>}
    {materialVisited && <div hidden={view !== 'material'}><div className="app-shell">
      <header className="app-header"><StudioBrand/><div className="header-right studio-actions" ref={setMaterialActions}/></header>
      <div className="studio-layout">
        <StudioRail active="material" hasSaved={hasSaved} onSelect={next=>{
          if (next === 'material') setMaterialLibrary(show => !show)
          else select(next)
        }}/>
        <Suspense fallback={<p className="wave-loading" role="status">正在打开材质工作台…</p>}>
          <MaterialStudio visible={view === 'material'} headerActions={materialActions} showLibrary={materialLibrary} openLibrary={()=>setMaterialLibrary(true)} closeLibrary={()=>setMaterialLibrary(false)} onUse={(file, asGlass)=>{
            setMaterialFile({file, asGlass})
            select('effects')
          }}/>
        </Suspense>
      </div>
    </div></div>}
  </>
}
