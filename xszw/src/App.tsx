import SavedWorks, { useSavedWorks } from './SavedWorks'
import type { SavedWork } from './SavedWorks'
import type { SavedDesign } from './studio'
import type { SavedWave } from './wave/collections'
import type { SavedTexture } from './texture/collections'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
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

export default function App() {
  const collection = useSavedWorks()
  const [restoreImage, setRestoreImage] = useState<SavedDesign>()
  const [restoreWave, setRestoreWave] = useState<SavedWave>()
  const [restoreTexture, setRestoreTexture] = useState<SavedTexture>()
  const [view, setView] = useState(viewFromLocation)
  const [editingSavedWork, setEditingSavedWork] = useState(false)
  const savedScroll = useRef(0)
  const hasSaved = collection.items.length > 0
  const [materialFile, setMaterialFile] = useState<{file: File; asGlass: boolean}>()
  const [materialVisited, setMaterialVisited] = useState(() => view === 'material')
  const [materialActions, setMaterialActions] = useState<HTMLDivElement | null>(null)
  const [materialLibrary, setMaterialLibrary] = useState(false)
  const [imageVisited, setImageVisited] = useState(() => view === 'effects')
  const [textureVisited, setTextureVisited] = useState(() => view === 'texture')
  const activate = (next: StudioView, fromSaved = false) => {
    setEditingSavedWork(fromSaved)
    if (next === 'effects') setImageVisited(true)
    if (next === 'texture') setTextureVisited(true)
    if (next === 'material') setMaterialVisited(true)
    else setMaterialLibrary(false)
    setView(next)
  }
  useEffect(() => {
    const onHistory = (event: PopStateEvent) => activate(viewFromLocation(), event.state?.fromSaved === true)
    addEventListener('popstate', onHistory)
    return () => removeEventListener('popstate', onHistory)
  }, [])
  const select = (next: StudioView, fromSaved = false) => {
    const url = new URL(location.href)
    if (next === 'effects') url.searchParams.delete('tool')
    else url.searchParams.set('tool', next)
    if (url.hash === '#materials') url.hash = ''
    if (url.href === location.href && next === view) return
    history.pushState({ fromSaved }, '', url)
    activate(next, fromSaved)
  }
  const returnToSaved = editingSavedWork ? () => history.back() : undefined

  const restoreWork = (item: SavedWork) => {
    if (item.kind === 'image') { setRestoreImage({ ...item.work }); select('effects', true) }
    else if (item.kind === 'wave') { setRestoreWave({ ...item.work }); select('wave', true) }
    else { setRestoreTexture({ ...item.work }); select('texture', true) }
  }
  return <>
    {view === 'saved' && <SavedWorks state={collection} onRestore={restoreWork} onSelect={select} scrollPosition={savedScroll}/>}
    {imageVisited && <div hidden={view !== 'effects'}><ImageStudio hasSaved={hasSaved} onBackToSaved={returnToSaved} restoreImage={restoreImage} onRestoreComplete={()=>setRestoreImage(undefined)} active={view === 'effects'} onSelect={select} materialFile={materialFile} onMaterialApplied={()=>setMaterialFile(undefined)}/></div>}
    {view === 'wave' && <Suspense fallback={
      <div className="app-shell"><header className="app-header"><StudioBrand/></header>
        <div className="studio-layout"><StudioRail active="wave" hasSaved={hasSaved} onSelect={select}/><p className="wave-loading" role="status">正在打开程序音波…</p></div>
      </div>
    }><WaveStudio hasSaved={hasSaved} onBackToSaved={returnToSaved} restoreWave={restoreWave} onRestoreComplete={()=>setRestoreWave(undefined)} onSelect={select}/></Suspense>}
    {textureVisited && <div hidden={view !== 'texture'}><Suspense fallback={
      <div className="app-shell"><header className="app-header"><StudioBrand/></header>
        <div className="studio-layout"><StudioRail active="texture" onSelect={select}/>
          <div className="workspace-bar"><p role="status">正在打开程序化纹理…</p></div>
        </div>
      </div>
    }><TextureStudio active={view === 'texture'} onSelect={select} hasSaved={hasSaved} onBackToSaved={returnToSaved}
      restoreProject={restoreTexture} onRestoreComplete={() => setRestoreTexture(undefined)}/></Suspense></div>}
    {materialVisited && <div hidden={view !== 'material'}><div className="app-shell">
      <header className="app-header"><StudioBrand/><div className="header-right studio-actions" ref={setMaterialActions}/></header>
      <div className="studio-layout">
        <StudioRail active="material" hasSaved={hasSaved} onSelect={next=>{
          if (next === 'material') setMaterialLibrary(show => !show)
          else select(next)
        }}/>
        <Suspense fallback={<p className="wave-loading" role="status">正在打开材质工作台…</p>}>
          <MaterialStudio visible={view === 'material'} headerActions={materialActions} showLibrary={materialLibrary} closeLibrary={()=>setMaterialLibrary(false)} onUse={(file, asGlass)=>{
            setMaterialFile({file, asGlass})
            select('effects')
          }}/>
        </Suspense>
      </div>
    </div></div>}
  </>
}
