import { useSavedWorks } from './SavedWorks'
import type { SavedWork } from './SavedWorks'
import type { SavedDesign } from './studio'
import type { SavedWave } from './wave/collections'
import type { SavedTexture } from './texture/collections'
import { lazy, Suspense, useEffect, useState } from 'react'
import ImageStudio from './ImageStudio'
import { StudioBrand, StudioRail } from './StudioNavigation'
import type { StudioView } from './StudioNavigation'

const WaveStudio = lazy(() => import('./wave/App'))
const TextureStudio = lazy(() => import('./texture/TextureStudio'))
const MaterialStudio = lazy(() => import('./material/MaterialStudio'))
type Route = StudioView
const isGenerator = (view: Route) => view !== 'effects' && view !== 'saved'
const viewFromLocation = (): Route => {
  const tool = new URLSearchParams(location.search).get('tool')
  if (!tool && location.hash === '#materials') return 'material'
  return tool === 'wave' || tool === 'texture' || tool === 'material' ? tool : 'effects'
}

export default function App() {
  const collection = useSavedWorks()
  const [restoreImage, setRestoreImage] = useState<SavedDesign>()
  const [restoreWave, setRestoreWave] = useState<SavedWave>()
  const [restoreTexture, setRestoreTexture] = useState<SavedTexture>()
  const [view, setView] = useState<Route>(viewFromLocation)
  const [materialFile, setMaterialFile] = useState<{file: File; asGlass: boolean}>()
  const [materialVisited, setMaterialVisited] = useState(() => view === 'material')
  const [materialActions, setMaterialActions] = useState<HTMLDivElement | null>(null)
  const [materialLibrary, setMaterialLibrary] = useState(false)
  const [openWaveFavorites, setOpenWaveFavorites] = useState(false)
  const [imageVisited, setImageVisited] = useState(() => !isGenerator(view))
  const [textureVisited, setTextureVisited] = useState(() => view === 'texture')
  const activate = (next: Route) => {
    setOpenWaveFavorites(false)
    if (!isGenerator(next)) setImageVisited(true)
    if (next === 'texture') setTextureVisited(true)
    if (next === 'material') setMaterialVisited(true)
    else setMaterialLibrary(false)
    setView(next)
  }
  useEffect(() => {
    const onHistory = () => activate(viewFromLocation())
    addEventListener('popstate', onHistory)
    return () => removeEventListener('popstate', onHistory)
  }, [])
  const select = (next: Route) => {
    const url = new URL(location.href)
    if (isGenerator(next)) url.searchParams.set('tool', next)
    else url.searchParams.delete('tool')
    if (url.hash === '#materials') url.hash = ''
    if (url.href !== location.href) history.pushState(null, '', url)
    activate(next)
  }

  const restoreWork = (item: SavedWork) => {
    if(item.kind === 'image'){ setRestoreImage({...item.work}); select('effects') }
    else if (item.kind === 'wave') { setRestoreWave({...item.work}); select('wave') }
    else { setRestoreTexture({...item.work}); select('texture') }
  }
  return <>
    {imageVisited && <div hidden={isGenerator(view)}><ImageStudio collection={collection} onRestoreWork={restoreWork} restoreImage={restoreImage} onRestoreComplete={()=>setRestoreImage(undefined)} active={!isGenerator(view)} view={view === 'saved' ? 'saved' : 'effects'} onSelect={select} materialFile={materialFile} onMaterialApplied={()=>setMaterialFile(undefined)}/></div>}
    {view === 'wave' && <Suspense fallback={
      <div className="app-shell"><header className="app-header"><StudioBrand/></header>
        <div className="studio-layout"><StudioRail active={openWaveFavorites ? 'saved' : 'wave'} onSelect={next=>{
          if(next!=='wave'&&next!=='saved')select(next)
          else setOpenWaveFavorites(next==='saved')
        }}/><p className="wave-loading" role="status">正在打开程序音波…</p></div>
      </div>
    }><WaveStudio collection={collection} onRestoreWork={restoreWork} restoreWave={restoreWave} onRestoreComplete={()=>setRestoreWave(undefined)} onSelect={select} initialSaved={openWaveFavorites}/></Suspense>}
    {textureVisited && <div hidden={view !== 'texture'}><Suspense fallback={
      <div className="app-shell"><header className="app-header"><StudioBrand/></header>
        <div className="studio-layout"><StudioRail active="texture" onSelect={select}/>
          <div className="workspace-bar"><p role="status">正在打开程序化纹理…</p></div>
        </div>
      </div>
    }><TextureStudio active={view === 'texture'} onSelect={select} hasSaved={collection.items.length > 0}
      restoreProject={restoreTexture} onRestoreComplete={() => setRestoreTexture(undefined)}/></Suspense></div>}
    {materialVisited && <div hidden={view !== 'material'}><div className="app-shell">
      <header className="app-header"><StudioBrand/><div className="header-right studio-actions" ref={setMaterialActions}/></header>
      <div className="studio-layout">
        <StudioRail active="material" hasSaved={collection.items.length > 0} onSelect={next=>{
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
