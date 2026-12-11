import { ArrowCounterClockwiseIcon as Undo } from '@phosphor-icons/react/ArrowCounterClockwise'
import { ArrowUpRightIcon as ArrowUpRight } from '@phosphor-icons/react/ArrowUpRight'
import { BoundingBoxIcon as BoundingBox } from '@phosphor-icons/react/BoundingBox'
import { GridNineIcon as GridNine } from '@phosphor-icons/react/GridNine'
import { ImageSquareIcon as ImageSquare } from '@phosphor-icons/react/ImageSquare'
import { PaletteIcon as Palette } from '@phosphor-icons/react/Palette'
import { SlidersHorizontalIcon as Sliders } from '@phosphor-icons/react/SlidersHorizontal'
import { TimerIcon as Timer } from '@phosphor-icons/react/Timer'
import { UploadSimpleIcon as Upload } from '@phosphor-icons/react/UploadSimple'
import { XIcon as X } from '@phosphor-icons/react/X'
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { fitWithin } from '../canvas-settings'
import { MissingSavedWorkError } from '../collection-update'
import { StudioActions, StudioBrand, StudioRail } from '../StudioNavigation'
import type { StudioView } from '../StudioNavigation'
import { getTextureCollection, textureCollections } from './collections'
import type { SavedTexture } from './collections'
import { imageFormats, loadImageSource } from './image-source'
import type { ImageSource } from './image-source'
import { defaultPerspective } from './perspective'
import { resizeBoard } from './model'
import type { ImageView, Point, ResizeMode, TextureDocument } from './model'
import { makeTextureProject, readTextureProject } from './project'
import { activeMorphShapes } from './field'
import { presetField, presetFieldId } from './preset-gradient'
import { TextureCanvasBar, TextureCanvasTools } from './TextureCanvasBar'
import { TextureExport, textureThumbnail } from './TextureExport'
import { ColorPanel, FieldsPanel, GeometryPanel, ImagePanel, InspectorSection, MotionPanel, RandomPanel, RegionPanel } from './TextureInspector'
import type { InspectorTab, OnEdit } from './TextureInspector'
import { LargePreview, PresetGallery, TextureLibrary } from './TextureLibrary'
import type { Category } from './TextureLibrary'
import { TextureStage } from './TextureStage'
import { Timeline, useTextureTime } from './Timeline'
import { imageSample, textureSamples } from './samples'
import type { TextureSample } from './samples'
import '../wave/style.css'
import './texture.css'

type History = { current: TextureDocument; past: TextureDocument[]; future: TextureDocument[]; start?: TextureDocument }
const historyLimit = 40
const imageBoard = (source: ImageSource) => {
  const { width, height } = fitWithin(source, 1200)
  return { width: Math.max(width, 64), height: Math.max(height, 64) }
}
const uniqueSourceHistory = (doc: TextureDocument, past: TextureDocument[]) => {
  const source = past.find(item => item.image !== doc.image)?.image
  return past.filter(item => !item.image || item.image === doc.image || item.image === source).slice(-historyLimit)
}

export default function TextureStudio({ active, onSelect, hasSaved, onBackToSaved, restoreProject, savedWorkId, onRestoreComplete }: {
  active: boolean; onSelect: (view: StudioView) => void; hasSaved: boolean; onBackToSaved?: () => void
  restoreProject?: SavedTexture; savedWorkId?: string; onRestoreComplete: (success: boolean) => void
}) {
  const [selected, setSelected] = useState(textureSamples[0])
  const [histories, setHistories] = useState<Record<string, History>>({})
  const [expanded, setExpanded] = useState<Partial<Record<InspectorTab, boolean>>>({ geometry: true })
  const [focus, setFocus] = useState<InspectorTab>('geometry')
  const [panel, setPanel] = useState<'presets' | 'properties' | null>(null)
  const [dialog, setDialog] = useState<'gallery' | 'preview' | 'export' | null>(null)
  const [selectedField, setSelectedField] = useState<string>()
  const [heatmap, setHeatmap] = useState(false)
  const [showHandles, setShowHandles] = useState(true)
  const [perspectiveEditing, setPerspectiveEditing] = useState(false)
  const [mode, setMode] = useState<ResizeMode>('range')
  const [lock, setLock] = useState(false)
  const [snap, setSnap] = useState(true)
  const [pointer, setPointer] = useState<Point>()
  const [zoom, setZoom] = useState(100)
  const [imageView, setImageView] = useState<ImageView>('matrix')
  const [busy, setBusy] = useState(false)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [uploadError, setUploadError] = useState('')
  const drop = useRef(0)
  const input = useRef<HTMLInputElement>(null)
  const projectInput = useRef<HTMLInputElement>(null)
  const uploadVersion = useRef(0)
  const [dragging, setDragging] = useState(false)
  const id = selected.id
  const history = histories[id]
  const doc = history?.current ?? selected.document
  const isImage = selected.design.family === 'image'
  const builtIn = presetField(selected.design, doc)
  const addedField = doc.fields.find(field => field.id === selectedField)
  const field = addedField ?? builtIn ?? doc.fields.at(-1)
  const clock = useTextureTime(doc.motion, active && !dialog)
  const { stop } = clock

  function track(update: (record: History) => History) {
    setHistories(previous => {
      const record = previous[id] ?? { current: selected.document, past: [], future: [] }
      const next = update(record)
      return next === record ? previous : { ...previous, [id]: next }
    })
  }
  const edit: OnEdit = update => track(record => {
    const current = update(record.current)
    if (current === record.current) return record
    return { ...record, current, past: record.start ? record.past : [...record.past, record.current].slice(-historyLimit), future: [] }
  })
  const gesture = {
    onBegin: () => track(record => record.start ? record : { ...record, start: record.current }),
    onEnd: () => track(record => !record.start ? record : {
      current: record.current, future: record.future,
      past: record.start === record.current ? record.past : [...record.past, record.start].slice(-historyLimit),
    }),
  }
  const undo = () => track(record => !record.past.length || record.start ? record : {
    current: record.past.at(-1)!, past: record.past.slice(0, -1), future: [record.current, ...record.future],
  })
  const redo = () => track(record => !record.future.length || record.start ? record : {
    current: record.future[0], past: [...record.past, record.current].slice(-historyLimit), future: record.future.slice(1),
  })
  const reset = () => {
    stop()
    edit(doc => doc.image ? { ...resizeBoard(imageSample.document, imageBoard(doc.image)), image: doc.image } : selected.document)
    setSelectedField(undefined)
    setHeatmap(false)
  }

  const keyboard = useEffectEvent((event: KeyboardEvent) => {
    if (!active || event.defaultPrevented) return
    if ((event.target as Element)?.closest('input, select, textarea, dialog, [contenteditable]')) return
    if (event.key === 'Escape' && !dialog) { setPerspectiveEditing(false); setPanel(null) }
    const key = event.key.toLowerCase()
    if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
      event.preventDefault()
      if (key === 'y' || event.shiftKey) redo()
      else undo()
    }
    if (!event.repeat && event.code === 'Space' && !(event.target as Element)?.closest('button, [role=button]')) {
      event.preventDefault()
      clock.toggle()
    }
  })
  useEffect(() => {
    const handle = (event: KeyboardEvent) => keyboard(event)
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [])
  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(() => setNotice(''), 3500)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const pick = useCallback((sample: TextureSample) => {
    if (selected === sample) return
    stop()
    setSelected(sample)
    setPointer(undefined)
    setSelectedField(undefined)
    setHeatmap(false)
    setImageView('matrix')
    setZoom(100)
    if (sample.design.family === 'image' || selected.design.family === 'image') {
      const next = sample.design.family === 'image' ? 'image' : 'geometry'
      setExpanded({ [next]: true })
      setFocus(next)
    }
  }, [selected, stop])
  const chooseSample = useCallback((sample: TextureSample) => {
    pick(sample)
    setPanel(null)
    setDialog(null)
  }, [pick])
  const chooseCategory = useCallback((category: Category) => {
    if (category === selected.design.family) return
    const first = category === 'image' ? imageSample : textureSamples.find(sample => sample.design.family === category)
    if (first) pick(first)
  }, [pick, selected.design.family])
  const openGallery = useCallback(() => setDialog('gallery'), [])
  const closePanel = useCallback(() => setPanel(null), [])
  const togglePresets = () => setPanel(current => current === 'presets' ? null : 'presets')
  const openFile = useCallback(() => input.current?.click(), [])

  async function loadProject(load: () => Promise<unknown>, success: string) {
    const version = ++uploadVersion.current
    setBusy(true)
    setUploadError('')
    try {
      const { sample, doc } = await readTextureProject(await load())
      if (version !== uploadVersion.current) return
      setHistories(previous => {
        const history = previous[sample.id]
        const past = uniqueSourceHistory(doc, [...(history?.past ?? []), history?.current ?? sample.document])
        return { ...previous, [sample.id]: { current: doc, past, future: [] } }
      })
      stop()
      setSelected(sample)
      setPanel(null)
      setDialog(null)
      setPointer(undefined)
      setSelectedField(undefined)
      setHeatmap(false)
      setZoom(100)
      setImageView('matrix')
      const section = sample === imageSample ? 'image' : 'geometry'
      setExpanded({ [section]: true })
      setFocus(section)
      setNotice(success)
      return true
    } catch (error) {
      if (version === uploadVersion.current) {
        setUploadError(error instanceof SyntaxError || error instanceof DOMException
          ? '无法读取纹理项目，请检查 JSON 文件。' : (error as Error).message)
      }
    } finally {
      if (version === uploadVersion.current) setBusy(false)
    }
  }

  const restoreSaved = useEffectEvent((id: string) => {
    void loadProject(() => getTextureCollection(id), '已恢复纹理收藏').then(success => onRestoreComplete(success === true))
  })
  useEffect(() => {
    if (restoreProject) restoreSaved(restoreProject.id)
  }, [restoreProject])

  async function saveWork(updateId?: string) {
    if (busy || saving) return
    setSaving(true)
    setUploadError('')
    try {
      const snapshot = { id: updateId ?? crypto.randomUUID(), name: selected.title,
        created: Date.now(), thumbnail: textureThumbnail(selected, doc) }
      const project = makeTextureProject(selected, doc)
      await textureCollections(updateId ? { update: snapshot, project } : { save: snapshot, project })
      setNotice(updateId ? '已更新收藏' : '已收藏纹理作品')
    } catch (error) {
      setUploadError(error instanceof MissingSavedWorkError ? error.message : '保存收藏失败，请检查浏览器本地存储。')
    }
    finally { setSaving(false) }
  }

  async function upload(file: File) {
    const version = ++uploadVersion.current
    setBusy(true)
    setUploadError('')
    try {
      const image = await loadImageSource(file)
      if (version !== uploadVersion.current) return
      setHistories(previous => {
        const history = previous[imageSample.id]
        const prior = history?.current ?? imageSample.document
        const board = prior.image ? prior.board : imageBoard(image)
        const current = { ...resizeBoard(prior, board), image }
        const past = uniqueSourceHistory(current, [...(history?.past ?? []), prior])
        return { ...previous, [imageSample.id]: { current, past, future: [] } }
      })
      setSelected(imageSample)
      closePanel()
      stop()
      setPointer(undefined)
      setSelectedField(undefined)
      setHeatmap(false)
      setZoom(100)
      setImageView('matrix')
      setExpanded({ image: true })
      setFocus('image')
    } catch (error) {
      if (version === uploadVersion.current) setUploadError((error as Error).message)
    } finally {
      if (version === uploadVersion.current) setBusy(false)
    }
  }

  function section(id: InspectorTab, title: string, icon: React.ReactNode, body: React.ReactNode) {
    return <InspectorSection title={title} icon={icon} open={!!expanded[id]} onToggle={() => {
      setExpanded(previous => ({ ...previous, [id]: !previous[id] }))
      setFocus(id)
      if (id !== 'region') setPerspectiveEditing(false)
    }}>{body}</InspectorSection>
  }

  const hasImage = isImage && !!doc.image
  const view = hasImage ? imageView : 'matrix'
  const live = clock.active || (doc.motion.kind === 'pointer' && pointer)
  const preview = live ? { progress: clock.time / doc.motion.duration, pointer } : undefined
  const fieldEditing = focus === 'fields' && expanded.fields
  const perspectiveActive = perspectiveEditing && !!doc.region.perspective?.enabled
  const canEditPerspective = !isImage || hasImage
  const openPerspective = () => {
    if (!canEditPerspective) return
    if (!doc.region.perspective?.enabled) edit(doc => ({
      ...doc, region: { ...doc.region, perspective: { enabled: true, corners: doc.region.perspective?.corners ?? defaultPerspective } },
    }))
    setImageView('matrix')
    setPanel(null)
    setPerspectiveEditing(true)
  }
  useEffect(() => { setPerspectiveEditing(false) }, [selected.id])
  const dirty = doc !== selected.document
  return <div className="app-shell texture-shell">
    <a className="skip-link" href="#texture-workspace">跳到纹理工作区</a>
    <input ref={input} type="file" accept={imageFormats} hidden aria-label="选择矩阵图片" onChange={event => {
      const file = event.currentTarget.files?.[0]
      event.currentTarget.value = ''
      if (file) void upload(file)
    }}/>
    <input ref={projectInput} type="file" accept=".json,application/json" hidden aria-label="选择纹理项目 JSON 文件" onChange={event => {
      const file = event.currentTarget.files?.[0]
      event.currentTarget.value = ''
      if (file) void loadProject(async () => {
        if (file.size > 26 * 1024 * 1024) throw new Error('纹理项目文件最多支持 26 MB。')
        return JSON.parse(await file.text())
      }, '已导入纹理项目')
    }}/>
    <div className="wave-mode texture-header-shell"><header className="app-header wave-header">
      <StudioBrand/>
      <StudioActions onBackToSaved={onBackToSaved} onImport={() => projectInput.current?.click()} onSave={() => void saveWork()}
        onUpdate={onBackToSaved ? () => { if (savedWorkId) void saveWork(savedWorkId) } : undefined} updateDisabled={!savedWorkId}
        onExport={() => setDialog('export')} disabled={busy || saving || !!restoreProject || (isImage && !hasImage)}/>
    </header></div>
    <div className="studio-layout">
      <StudioRail active="texture" hasSaved={hasSaved} onSelect={next => {
        if (next === 'texture') togglePresets()
        else { closePanel(); onSelect(next) }
      }}/>
      <TextureLibrary selected={selected} documents={histories} mobileOpen={panel === 'presets'}
        onClose={closePanel} onGallery={openGallery} onSample={chooseSample} onCategory={chooseCategory}/>
      <main className="workspace texture-workspace" id="texture-workspace" aria-label="纹理编辑工作区" onDragEnter={e => {
        if (!e.dataTransfer.types.includes('Files')) return
        e.preventDefault()
        drop.current++
        setDragging(true)
      }} onDragOver={e => {
        if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' }
      }} onDragLeave={() => {
        drop.current = Math.max(0, drop.current - 1)
        if (drop.current === 0) setDragging(false)
      }} onDrop={e => {
        if (!e.dataTransfer.files.length) return
        e.preventDefault()
        drop.current = 0
        setDragging(false)
        void upload(e.dataTransfer.files[0])
      }}>
        <TextureCanvasBar sample={selected} doc={doc} onEdit={edit} panel={panel}
          canUndo={!!history?.past.length && !history.start} canRedo={!!history?.future.length && !history.start}
          onUndo={undo} onRedo={redo} onPresets={togglePresets}
          perspectiveActive={perspectiveActive} onPerspective={canEditPerspective ? () => {
            if (perspectiveActive) setPerspectiveEditing(false)
            else openPerspective()
          } : undefined}
          onProperties={() => setPanel(current => current === 'properties' ? null : 'properties')}/>
        <div className="texture-stage-area">
          {isImage && !doc.image ? <div className="canvas-viewport texture-image-empty">
            <button type="button" className="upload-card" onClick={openFile} disabled={busy}>
              <ImageSquare size={24}/><strong>{busy ? '正在读取图片…' : '上传或拖入图片'}</strong><small>JPG、PNG、WebP · 20 MB 以内</small>
            </button>
          </div> : <>
            <TextureStage sample={selected} doc={doc} field={field} heatmap={!perspectiveActive && !!fieldEditing && heatmap && field?.id !== presetFieldId}
              tool={perspectiveActive ? 'perspective' : !showHandles || view === 'original' || (doc.seamless && view === 'split') ? 'clean' : fieldEditing ? 'field' : 'region'} mode={mode} lock={lock} snap={snap}
              preview={preview} view={view} zoom={zoom} onPointer={setPointer} onChange={next => edit(() => next)} {...gesture}/>
            <span className="texture-render-status"><i/>实时预览</span>
          </>}
          {dragging && <div className="texture-drop-overlay"><Upload size={24}/>放开以生成图片矩阵</div>}
          {uploadError && <div className="texture-upload-error" role="alert">{uploadError}
            <button className="icon-button" type="button" aria-label="关闭上传提示" onClick={() => setUploadError('')}><X size={16}/></button>
          </div>}
        </div>
        {(!isImage || hasImage) && <TextureCanvasTools zoom={zoom} onZoom={setZoom} handles={showHandles} onHandles={() => setShowHandles(!showHandles)}
          onPreview={() => setDialog('preview')} seamless={doc.seamless} view={view} hasImage={hasImage} onView={next => { setPerspectiveEditing(false); setImageView(next) }}/>}
        <Timeline motion={doc.motion} defaults={selected.document.motion} clock={clock} onEdit={edit} gesture={gesture}/>
      </main>
      <aside className={'properties texture-properties' + (panel === 'properties' ? ' mobile-visible' : '')}
        id="texture-properties" aria-label="纹理参数">
        <div className="properties-header">
          <div className="wave-inspector-heading"><GridNine size={18}/><h2>{selected.title}</h2></div>
          <button className="icon-button texture-reset" aria-label="重置当前样张" title="重置当前样张" disabled={!dirty} onClick={reset}><Undo size={16}/></button>
          <button className="icon-button mobile-close" aria-label="关闭纹理参数" onClick={closePanel}><X size={19}/></button>
        </div>
        <div className="wave-mode texture-inspector-body">
          <div className="properties-scroll" onFocusCapture={event => {
            if ((event.target as HTMLElement).closest('.texture-fields-section')) setFocus('fields')
          }}>
            <button type="button" className="upload-card texture-source-card" aria-label={hasImage ? '替换素材' : '上传素材'}
              onClick={openFile} disabled={busy} onDragOver={event => {
                if (event.dataTransfer.types.includes('Files')) event.preventDefault()
              }} onDrop={event => {
                const file = event.dataTransfer.files[0]
                if (file) { event.preventDefault(); void upload(file) }
              }}>
              <div className="upload-card-top"><span><Upload size={20}/></span><ArrowUpRight size={17}/></div>
              <strong>{busy ? '正在读取…' : hasImage ? '替换素材' : '上传素材'}</strong>
              <small>{doc.image ? doc.image.name : 'JPG、PNG、WebP · 20 MB 以内'}</small>
            </button>
            <RandomPanel sample={selected} onEdit={edit} onReset={reset} dirty={dirty}/>
            {isImage && section('image', '图片采样', <ImageSquare size={16}/>,
              <ImagePanel doc={doc} onEdit={edit} gesture={gesture}/>)}
            {section('geometry', '基础造型', <GridNine size={16}/>, <GeometryPanel sample={selected} doc={doc} onEdit={edit} gesture={gesture}/>)}
            {section('color', '色彩', <Palette size={16}/>, <ColorPanel doc={doc} onEdit={edit} gesture={gesture}/>)}
            {section('region', '范围与遮罩', <BoundingBox size={16}/>, <RegionPanel doc={doc} board={doc.board} defaultPitch={selected.document.params.pitch} mode={mode} lock={lock} snap={snap}
              onPerspectiveEdit={canEditPerspective ? openPerspective : undefined} onPerspectiveExit={() => setPerspectiveEditing(false)}
              onMode={setMode} onLock={setLock} onSnap={setSnap} onEdit={edit} gesture={gesture}/>)}
            <div className="texture-fields-section">{section('fields', '渐变场', <Sliders size={16}/>,
              <FieldsPanel sample={selected} doc={doc} field={field} builtIn={builtIn} onField={setSelectedField} heatmap={heatmap} onHeatmap={setHeatmap}
                onEdit={edit} gesture={gesture} fusion={selected.design.family === 'fusion' && doc.shape === 'preset' && !activeMorphShapes(doc)}/>)}</div>
            {section('motion', '动画', <Timer size={16}/>, <MotionPanel motion={doc.motion} defaults={selected.document.motion} onEdit={edit} gesture={gesture}/>)}
          </div>
        </div>
      </aside>
    </div>
    {notice && active && <div className="toast" role="status">{notice}</div>}
    {dialog === 'export' && active && <TextureExport sample={selected} doc={doc} preview={preview}
      onClose={() => setDialog(null)} onDone={format => setNotice('已导出 ' + format)}/>}
    {dialog === 'preview' && active && (!isImage || hasImage) && <LargePreview sample={selected} doc={doc} preview={preview} view={view} onClose={() => setDialog(null)}/>}
    {dialog === 'gallery' && active && <PresetGallery selected={selected} documents={histories} onSample={chooseSample} onClose={() => setDialog(null)}/>}
  </div>
}
