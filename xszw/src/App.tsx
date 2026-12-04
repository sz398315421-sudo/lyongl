import { useSavedWorks } from './SavedWorks'
import type { SavedWork } from './SavedWorks'
import type { SavedDesign } from './studio'
import type { SavedWave } from './wave/collections'
import { lazy, Suspense, useEffect, useState } from 'react'
import ImageStudio from './ImageStudio'
import { StudioBrand, StudioRail } from './StudioNavigation'
import type { StudioView } from './StudioNavigation'

const WaveStudio = lazy(() => import('./wave/App'))
const viewFromLocation = (): StudioView => new URLSearchParams(location.search).get('tool') === 'wave' ? 'wave' : 'effects'

export default function App() {
  const collection = useSavedWorks()
  const [restoreImage, setRestoreImage] = useState<SavedDesign>()
  const [restoreWave, setRestoreWave] = useState<SavedWave>()
  const [view, setView] = useState<StudioView>(viewFromLocation)
  const [openWaveFavorites, setOpenWaveFavorites] = useState(false)
  const [imageVisited, setImageVisited] = useState(() => viewFromLocation() !== 'wave')
  const activate = (next: StudioView) => {
    setOpenWaveFavorites(false)
    if (next !== 'wave') setImageVisited(true)
    setView(next)
  }
  useEffect(() => {
    const onHistory = () => activate(viewFromLocation())
    addEventListener('popstate', onHistory)
    return () => removeEventListener('popstate', onHistory)
  }, [])
  const select = (next: StudioView) => {
    const url = new URL(location.href)
    if (next === 'wave') url.searchParams.set('tool', 'wave')
    else url.searchParams.delete('tool')
    if (url.href !== location.href) history.pushState(null, '', url)
    activate(next)
  }

  const restoreWork = (item: SavedWork) => {
    if(item.kind === 'image'){ setRestoreImage({...item.work}); select('effects') }
    else { setRestoreWave({...item.work}); select('wave') }
  }
  return <>
    {imageVisited && <div hidden={view === 'wave'}><ImageStudio collection={collection} onRestoreWork={restoreWork} restoreImage={restoreImage} onRestoreComplete={()=>setRestoreImage(undefined)} active={view !== 'wave'} view={view} onSelect={select}/></div>}
    {view === 'wave' && <Suspense fallback={
      <div className="app-shell"><header className="app-header"><StudioBrand/></header>
        <div className="studio-layout"><StudioRail active={openWaveFavorites ? 'saved' : 'wave'} onSelect={next=>{
          if(next==='effects')select(next)
          else setOpenWaveFavorites(next==='saved')
        }}/><p className="wave-loading" role="status">正在打开程序音波…</p></div>
      </div>
    }><WaveStudio collection={collection} onRestoreWork={restoreWork} restoreWave={restoreWave} onRestoreComplete={()=>setRestoreWave(undefined)} onSelect={select} initialSaved={openWaveFavorites}/></Suspense>}
  </>
}
