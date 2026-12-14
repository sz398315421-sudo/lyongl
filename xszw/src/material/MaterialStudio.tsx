import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowBendUpLeft, ArrowBendUpRight, ArrowUpRight, Check, DownloadSimple, File as FileIcon, FloppyDisk, FolderOpen, GridFour, Info, SlidersHorizontal, Sphere, Stack, Trash, X } from '@phosphor-icons/react'
import { numberResetHint } from '../StudioControls'
import { SimpleControls } from './SimpleControls'
import { simplePreset } from './simple-material'
import { NodeLibrary } from './NodeLibrary'
import { GraphCanvas, placeNode } from './GraphCanvas'
import { blankGraph, channelLabels, definitions, exampleProject, examples, orderedNodes, parseGraph, portLabels, type Graph, type Link, type Param } from './graph'
import { renderObject, type MaterialMaps } from './render'
import { bundledEnvironment, environments, HdriPreview, type Environment } from './HdriPreview'
import type { Job, Result, TextureFormat } from './material.worker'
import { optionLabel, parameterLabels } from './zh'
import { svgFromPath, validPath, type VectorPath } from './vector-path'
import './material.css'

const previewSize = 256
const storageKey = 'pixel-material-workspace-v1'
const sizes = [128, 256, 512, 1024, 2048]
const exampleColors = ['#a95636', '#90989a', '#927763', '#68696d', '#946b43', '#657f84', '#b6755c']
type Project = { graph: Graph; name: string; example: string }
type History = { past: Project[]; project: Project; future: Project[] }
const options: Record<string, string[]> = {
  'blend.mode': ['Copy', 'Multiply', 'Overlay', 'Add', 'Subtract', 'Max', 'Min', 'Screen'],
  'tile_generator.layout': ['Brick', 'Herringbone'],
  'material_preset.preset': ['Brick', 'Stainless Steel'],
  'fabric_generator.weave_type': ['Plain Weave', 'Twill'],
  'voronoi.mode': ['F1', 'F2', 'Edges', 'F2-F1'],
  'block_shift.direction': ['Both', 'Horizontal', 'Vertical'],
  'ordered_dither.mode': ['Luminance', 'Per Channel'],
  'ordered_dither.pattern': ['Bayer 4x4', 'Random'],
  'bevel_profile.preset': ['Round', 'Flat'],
}

function initialProject(): Project {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (typeof saved?.name === 'string') return { ...saved, graph: parseGraph(JSON.stringify(saved.graph)) }
  } catch { /* Open the bundled example when restored data cannot be read. */ }
  return { graph: exampleProject(examples[0].graph), name: examples[0].name, example: examples[0].id }
}

function useHistory() {
  const [history, setHistory] = useState<History>(() => ({ past: [], project: initialProject(), future: [] }))
  const group = useRef<string | undefined>(undefined)
  const endGesture = () => { group.current = undefined }
  const commit = (change: Project | ((project: Project) => Project), key?: string) => {
    const merge = key && group.current === key
    group.current = key
    setHistory(prev => {
      const project = typeof change === 'function' ? change(prev.project) : change
      if (project === prev.project) return prev
      return { project, past: merge ? prev.past : [...prev.past.slice(-29), prev.project], future: [] }
    })
  }
  function undo() {
    endGesture()
    setHistory(prev => prev.past.length ? {
      project: prev.past.at(-1)!, past: prev.past.slice(0, -1), future: [prev.project, ...prev.future],
    } : prev)
  }
  function redo() {
    endGesture()
    setHistory(prev => prev.future.length ? {
      project: prev.future[0], past: [...prev.past, prev.project], future: prev.future.slice(1),
    } : prev)
  }
  return { ...history, commit, undo, redo, endGesture }
}

function useThumbnails() {
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({})
  useEffect(() => {
    const worker = new Worker(new URL('./material.worker.ts', import.meta.url), { type: 'module' })
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 72
    const ctx = canvas.getContext('2d')
    worker.onmessage = ({ data }: MessageEvent<Result>) => {
      if (!('maps' in data) || !ctx || !data.maps.base_color) return
      ctx.putImageData(new ImageData(data.maps.base_color, data.size, data.size), 0, 0)
      const url = canvas.toDataURL()
      setThumbnails(prev => ({ ...prev, [examples[data.id].id]: url }))
    }
    examples.forEach((example, id) => worker.postMessage({ id, size: 72, graph: example.graph } satisfies Job))
    return () => worker.terminate()
  }, [])
  return thumbnails
}

function useMaps(graph: Graph, selected: number | null, port: string, visible: boolean, onError: (error: string) => void, simple: boolean, scrubbing: boolean) {
  const size = simple ? Math.min(scrubbing ? 128 : 512, graph.settings.resolution) : Object.values(graph.nodes).some(node => ['fabric_generator', 'thread_shape', 'image_trace'].includes(node.kind))
    ? Math.max(1, Math.min(512, graph.settings.resolution)) : previewSize
  const [result, setResult] = useState<{ maps: MaterialMaps; size: number; revision: Graph; path?: VectorPath; selected?: number | null; engine?: 'gpu' | 'approximate' }>({ maps: {}, size, revision: blankGraph() })
  // While a slider moves keep one render in flight and replace any queued
  // frame with the latest edit. A full preview follows on release.
  const submit = useRef<((graph: Graph, size: number) => void) | null>(null)
  useEffect(() => {
    if (!visible || !simple) return
    const worker = new Worker(new URL('./material.worker.ts', import.meta.url), { type: 'module' })
    let running: Graph | undefined
    let queued: { graph: Graph; size: number } | undefined
    function send(graph: Graph, size: number) {
      if (running) { queued = { graph, size }; return }
      running = graph
      worker.postMessage({ id: 1, graph, size } satisfies Job)
    }
    submit.current = send
    worker.onmessage = ({ data }: MessageEvent<Result>) => {
      if (running && 'maps' in data) setResult({ maps: data.maps, size: data.size, revision: running, engine: data.engine, selected: null })
      if (!queued && 'error' in data) onError(data.error)
      running = undefined
      if (queued) { send(queued.graph, queued.size); queued = undefined }
    }
    worker.onerror = () => { running = undefined; queued = undefined; onError('无法启动材质渲染。') }
    return () => { worker.terminate(); submit.current = null }
  }, [visible, simple, onError])
  useEffect(() => {
    if (!visible) return
    if (simple) { submit.current?.(graph, size); return }
    let worker: Worker | undefined
    const timer = window.setTimeout(() => {
      worker = new Worker(new URL('./material.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<Result>) => {
        if ('maps' in data) setResult({ maps: data.maps, size: data.size, revision: graph, path: data.path, selected, engine: data.engine })
        if ('error' in data) onError(data.error)
      }
      worker.onerror = () => onError('无法启动材质渲染。')
      worker.postMessage({ id: 1, graph, size, selected: selected === null ? undefined : { id: selected, port } } satisfies Job)
    }, 95)
    return () => { window.clearTimeout(timer); worker?.terminate() }
  }, [graph, selected, port, size, visible, onError, simple])
  return result
}

function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 10000)
}

const hex = (color: number[]) => '#' + color.slice(0, 3).map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('')
const rgb = (color: string, alpha: number) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255).concat(alpha)

function ParamField({ name, kind, param, change }: { name: string; kind: string; param: Param; change: (value: unknown) => void }) {
  const metadata = definitions[kind].fields[name]
  const defaultValue = definitions[kind].params[name]?.value
  const label = parameterLabels[name] ?? "参数"
  const value = param.value
  const [error, setError] = useState('')
  if (param.type === 'Image') return <label className="select-label">{label}
    <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp" aria-label="为节点选择图像" onChange={e => {
      const file = e.currentTarget.files?.[0]
      e.currentTarget.value = ''
      if (!file) return
      if (file.size > 6 * 1024 * 1024) { setError('请选择小于 6 兆字节的图像。'); return }
      const reader = new FileReader()
      reader.onload = () => {
        setError('')
        change({ path: file.name, embedded_base64: String(reader.result).split(',', 2)[1] })
      }
      reader.onerror = () => setError('图像读取失败。')
      reader.readAsDataURL(file)
    }}/>
    {value !== null && typeof value === 'object' && 'path' in value && typeof value.path === 'string' && <span>{value.path}</span>}
    {error && <span role="alert">{error}</span>}
  </label>
  if (param.type === 'Path') return <div className="select-label"><span>{label}</span>
    <textarea className="text-input" aria-label="路径数据" rows={4} key={JSON.stringify(value)} defaultValue={JSON.stringify(value, null, 2)} onBlur={e => {
      try {
        const next = JSON.parse(e.currentTarget.value)
        if (!validPath(next)) throw new Error()
        setError('')
        if (JSON.stringify(next) !== JSON.stringify(value)) change(next)
      } catch { setError('路径需要有效的子路径和二维坐标。') }
    }}/>
    <button className="button quiet" onClick={() => change({ wrap: true, subpaths: [{ closed: true, points: [[.25,.25],[.75,.25],[.75,.75],[.25,.75]].map(pos => ({ pos })) }] })}>插入方形路径</button>
    <label>导入矢量路径<input type="file" accept=".svg,image/svg+xml" aria-label="导入矢量路径" onChange={async e => {
      const file = e.currentTarget.files?.[0]
      e.currentTarget.value = ''
      if (!file) return
      try {
        const { importSvgPath } = await import('./svg-path')
        change(await importSvgPath(await file.text()))
        setError('')
      } catch (reason) { setError(reason instanceof Error ? reason.message : 'SVG 路径读取失败。') }
    }}/></label>
    {error && <span role="alert">{error}</span>}
  </div>
  if (typeof value === 'number') return <label className="mc-param">{label}<input type="number" key={value} defaultValue={value}
    step={param.type === 'Float' ? 'any' : 1}
    title={numberResetHint}
    onDoubleClick={e => {
      const next = typeof defaultValue === 'number' ? defaultValue : 0
      e.currentTarget.value = String(next)
      if (next !== value) change(next)
    }}
    onBlur={e => {
      if (e.target.value !== '' && Number.isFinite(e.target.valueAsNumber)) {
        const next = param.type === 'Float' ? e.target.valueAsNumber : Math.round(e.target.valueAsNumber)
        if (next !== value) change(next)
      } else e.target.value = String(value)
    }}
    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}/></label>
  if (typeof value === 'boolean') return <label className="mc-param">{label}<input type="checkbox" checked={value} onChange={e => change(e.target.checked)}/></label>
  if (typeof value === 'string') {
    const choices = metadata?.options ?? options[`${kind}.${name}`]
    return <label className="mc-param">{label}{choices
      ? <select value={value} onChange={e => change(e.target.value)}>{[...new Set([...choices, value])].map(v => <option key={v} value={v}>{optionLabel(v, kind)}</option>)}</select>
      : <input key={value} defaultValue={value} onBlur={e => { if (e.target.value !== value) change(e.target.value) }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}/>}</label>
  }
  if (!Array.isArray(value)) return null
  if (param.type === 'Color') return <label className="mc-param">{label}<input type="color" value={hex(value)} onChange={e => change(rgb(e.target.value, value[3] ?? 1))}/></label>
  if (param.type === 'Vec2') return <div className="mc-field-group"><span>{label}</span><div className="mc-vector">
    {value.map((number, i) => <input key={`${i}:${number}`} type="number" step=".001" aria-label={`${label} ${i === 0 ? 'X' : 'Y'}`} defaultValue={number}
      title={numberResetHint}
      onDoubleClick={e => {
        const next = Array.isArray(defaultValue) ? defaultValue[i] : 0
        e.currentTarget.value = String(next)
        if (next !== number) change(value.map((v, j) => j === i ? next : v))
      }}
      onBlur={e => { if (Number.isFinite(e.target.valueAsNumber) && e.target.valueAsNumber !== number) change(value.map((v, j) => j === i ? e.target.valueAsNumber : v)) }}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}/>)}
  </div></div>
  if (param.type === 'Gradient') return <div className="mc-field-group"><span>{label}</span><div className="mc-gradient">
    {value.map((stop, i) => <label key={i}>{Math.round(stop.position * 100)}%<input aria-label={`${label} ${i + 1}`} type="color" value={hex(stop.color)} onChange={e => change(value.map((v, j) => j === i ? { ...v, color: rgb(e.target.value, v.color[3] ?? 1) } : v))}/></label>)}
  </div></div>
  return null
}

function MaterialPreview({ simple, readMaps, size, channel, setChannel, rendering, selected, directX, heightScale, engine }: {
  simple: boolean; readMaps: () => MaterialMaps; size: number; channel: string; setChannel: (channel: string) => void; rendering: boolean; selected: boolean; directX: boolean; heightScale: number; engine?: 'gpu' | 'approximate'
}) {
  const maps = readMaps()
  const texture = useRef<HTMLCanvasElement>(null)
  const object = useRef<HTMLCanvasElement>(null)
  const capture = useRef<(() => HTMLCanvasElement) | null>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [rotation, setRotation] = useState({ yaw: .45, pitch: -.18 })
  const [shape, setShape] = useState('sphere')
  const [tiling, setTiling] = useState(false)
  const [mobileView, setMobileView] = useState('object')
  const [environment, setEnvironment] = useState(() => bundledEnvironment(environments[0].file))
  const [environmentChoice, setEnvironmentChoice] = useState(environments[0].file)
  const [exposure, setExposure] = useState(0)
  const [showSky, setShowSky] = useState(false)
  const [useFallback, setUseFallback] = useState(false)
  const [environmentError, setEnvironmentError] = useState('')
  const disableHdri = useCallback(() => setUseFallback(true), [])
  const customUrl = useRef<string | undefined>(undefined)
  useEffect(() => () => { if (customUrl.current) URL.revokeObjectURL(customUrl.current) }, [])
  function useEnvironment(choice: string, next: Environment) {
    if (customUrl.current) URL.revokeObjectURL(customUrl.current)
    customUrl.current = next.url.startsWith('blob:') ? next.url : undefined
    setEnvironmentChoice(choice)
    setEnvironment(next)
    setEnvironmentError('')
  }
  const pixels = maps[channel]
  const hasMaps = Object.keys(maps).some(key => key !== 'node')

  useEffect(() => {
    const canvas = texture.current
    if (!canvas) return
    const count = !simple && tiling ? 2 : 1
    canvas.width = canvas.height = size * count
    const ctx = canvas.getContext('2d')
    if (!ctx || !pixels) return
    const image = new ImageData(pixels, size, size)
    for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) ctx.putImageData(image, x * size, y * size)
  }, [pixels, size, tiling, simple])
  useEffect(() => {
    const ctx = object.current?.getContext('2d')
    if (!ctx) return
    const width = 288
    if (hasMaps) ctx.putImageData(new ImageData(renderObject(maps, size, width, rotation.yaw, rotation.pitch, shape, directX), width, width), 0, 0)
    else ctx.clearRect(0, 0, width, width)
  }, [maps, size, rotation, shape, directX, hasMaps, useFallback])
  function rotate(e: PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y
    drag.current = { x: e.clientX, y: e.clientY }
    setRotation(prev => ({ yaw: prev.yaw + dx * .015, pitch: Math.max(-1.5, Math.min(1.5, prev.pitch + dy * .015)) }))
  }
  return <section className="mc-preview">
    <div className="mc-panel-bar">
      <h2>{simple ? '效果预览' : '材质预览'}</h2>
      <span className="mc-render-status" role="status" title={engine === 'gpu' ? '使用原版纺织着色器' : engine === 'approximate' ? '当前浏览器使用兼容纺织预览' : undefined}>
        <i className={rendering ? 'busy' : ''}/>{rendering ? '渲染中' : '实时预览'}
      </span>
      <div className="mc-segment mc-mobile-view">
        <button aria-pressed={mobileView === 'object'} onClick={() => setMobileView('object')}>三维</button>
        <button aria-pressed={mobileView === 'map'} onClick={() => setMobileView('map')}>二维</button>
      </div>
    </div>
    <div className={`mc-views show-${mobileView}`}>
      <div className="mc-object-view">
        <div className="mc-view-controls"><span><Sphere size={15}/>{simple ? '三维效果' : '三维'}</span><select aria-label="预览形体" value={shape} onChange={e => setShape(e.target.value)}><option value="sphere">球体</option><option value="plane">平面</option>{!useFallback && <><option value="cube">立方体</option><option value="rounded">圆角立方体</option><option value="cylinder">圆柱体</option></>}</select></div>
        {useFallback ? <canvas ref={object} width="288" height="288" role="img" aria-label="三维材质预览"
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY } }}
          onPointerMove={rotate} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}/>
          : <HdriPreview capture={capture} readMaps={readMaps} size={size} shape={shape} environment={environment} exposure={exposure}
            showSky={showSky} heightScale={heightScale} directX={directX} onUnavailable={disableHdri}/>}
        {!hasMaps && !rendering && <span className="mc-preview-empty">{simple ? '请选择材质' : '连接一个材质输出以预览'}</span>}
        {simple && hasMaps && <button className="mc-save-view" disabled={rendering} onClick={() => {
          const canvas = useFallback ? object.current : capture.current?.()
          canvas?.toBlob(blob => { if (blob) saveFile(blob, '三维效果.png') })
        }}><DownloadSimple size={14}/>保存三维效果</button>}
        {!useFallback && <details className="mc-environment">
          <summary>环境光照</summary>
          <label>环境贴图<select aria-label="环境贴图" value={environmentChoice} onChange={e => useEnvironment(e.target.value, bundledEnvironment(e.target.value))}>
            {environments.map(item => <option key={item.file} value={item.file}>{item.name}</option>)}
            {environmentChoice === 'custom' && <option value="custom" disabled>自定义</option>}
          </select></label>
          <label title={numberResetHint} onDoubleClick={() => setExposure(0)}>曝光<input type="range" aria-label="曝光补偿" min="-4" max="4" step=".25" value={exposure} onChange={e => setExposure(Number(e.target.value))}/><output>{exposure} 档</output></label>
          <label><input type="checkbox" checked={showSky} onChange={e => setShowSky(e.target.checked)}/>显示环境背景</label>
          <label>自定义环境图<input type="file" accept=".hdr,.exr" aria-label="加载自定义环境图" onChange={e => {
            const file = e.currentTarget.files?.[0]
            e.currentTarget.value = ''
            if (!file) return
            if (!/\.(hdr|exr)$/i.test(file.name) || file.size > 32 * 1024 * 1024) { setEnvironmentError('请选择小于 32 兆字节的高动态范围图像。'); return }
            useEnvironment('custom', { url: URL.createObjectURL(file), kind: /\.exr$/i.test(file.name) ? 'exr' : 'hdr' })
          }}/></label>
          {environmentError && <span role="alert">{environmentError}</span>}
        </details>}
      </div>
      <div className="mc-map-view">
        <div className="mc-view-controls"><span><GridFour size={15}/>{simple ? '平面纹理' : '二维'}</span>{!simple && <select aria-label="预览贴图通道" value={channel} onChange={e => setChannel(e.target.value)}>
          {Object.entries(channelLabels).map(([key, value]) => <option value={key} key={key} disabled={!maps[key] && key !== channel}>{value}</option>)}
          {selected && <option value="node">选中节点</option>}
        </select>}{!simple && <button aria-pressed={tiling} onClick={() => setTiling(prev => !prev)} title="平铺预览">2×2</button>}</div>
        <canvas ref={texture} role="img" aria-label="二维贴图预览" hidden={!pixels}/>
        {!pixels && !rendering && <span className="mc-preview-empty">此通道没有贴图</span>}
      </div>
    </div>
  </section>
}

export default function MaterialStudio({ visible, headerActions, showLibrary, openLibrary, closeLibrary, onUse }: {
  visible: boolean; headerActions: HTMLElement | null; showLibrary: boolean; openLibrary: () => void; closeLibrary: () => void; onUse: (file: File, asGlass: boolean) => void
}) {
  const { project, past, future, commit, undo, redo, endGesture } = useHistory()
  const { graph, name } = project
  const template = useMemo(() => simplePreset(graph), [graph])
  const [simple, setSimple] = useState(() => Boolean(template))
  const [scrubbing, setScrubbing] = useState(false)
  const [selected, setSelected] = useState<number | null>(0)
  const [port, setPort] = useState('')
  const [channel, setChannel] = useState('base_color')
  const [resetKey, setResetKey] = useState(0)
  const [error, setError] = useState('')
  const [preset, setPreset] = useState('blender')
  const [format, setFormat] = useState<TextureFormat>('png8')
  const [exporting, setExporting] = useState(false)
  const [showProperties, setShowProperties] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const exportWorker = useRef<Worker | null>(null)
  const thumbnails = useThumbnails()
  const node = selected === null ? undefined : graph.nodes[selected]
  const meta = node ? definitions[node.kind] : undefined
  const activePort = meta?.outputs.includes(port) ? port : meta?.outputs[0] ?? ''
  const previewId = !simple && node ? selected : null
  const preview = useMaps(graph, previewId, simple ? '' : activePort, visible, setError, simple && !!template, scrubbing)
  // Keep multi-megabyte typed arrays out of React's development prop diffs.
  const readMaps = useCallback(() => preview.maps, [preview.maps])
  const vector = preview.revision === graph && preview.selected === selected ? preview.path : undefined
  const viewChannel = simple ? 'base_color' : !node && channel === 'node' ? 'base_color' : channel
  const availableSizes = !simple && format === 'exr' ? sizes.filter(size => size <= 1024) : sizes
  const resolution = availableSizes.includes(graph.settings.resolution) ? graph.settings.resolution : graph.settings.resolution > 1024 ? availableSizes.at(-1)! : 512

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(project)) } catch { /* File download remains available. */ }
  }, [project])
  useEffect(() => () => exportWorker.current?.terminate(), [])

  function updateGraph(change: (graph: Graph) => Graph) {
    commit(project => ({ ...project, graph: change(project.graph) }))
    setError('')
  }

  function open(project: Project) {
    if (!simplePreset(project.graph)) setSimple(false)
    setScrubbing(false)
    endGesture()
    commit(project)
    setSelected(Number(Object.keys(project.graph.nodes)[0] ?? 0))
    setChannel('base_color')
    setResetKey(key => key + 1)
    setError('')
  }

  async function importGraph(file: File) {
    try {
      if (file.size > 12 * 1024 * 1024) throw new Error('工程文件需小于 12 兆字节。')
      open({ name: file.name.replace(/\.(mcgraph|json)$/i, ''), example: '', graph: parseGraph(await file.text()) })
    } catch (e) { setError(e instanceof SyntaxError ? '工程数据格式无效。' : (e as Error).message) }
  }

  function addNode(addKind: string) {
    if (!Object.hasOwn(definitions, addKind) || Object.keys(graph.nodes).length >= 100) return
    const id = Math.max(-1, ...Object.keys(graph.nodes).map(Number)) + 1
    const position = placeNode(graph, selected, addKind)
    updateGraph(graph => ({ ...graph, nodes: { ...graph.nodes, [id]: { kind: addKind, params: structuredClone(definitions[addKind].params), position } } }))
    setSelected(id)
    setResetKey(key => key + 1)
  }

  function deleteNode() {
    if (selected === null || !node) return
    updateGraph(graph => {
      const nodes = { ...graph.nodes }
      delete nodes[selected]
      return { ...graph, nodes, connections: graph.connections.filter(l => l.from_node !== selected && l.to_node !== selected) }
    })
    setSelected(null)
  }

  function connect(link: Link) {
    const connections = [...graph.connections.filter(l => l.to_node !== link.to_node || l.to_port !== link.to_port), link]
    try { orderedNodes({ ...graph, connections }); updateGraph(graph => ({ ...graph, connections })) }
    catch (e) { setError((e as Error).message) }
  }

  function exportMaps(single: boolean, apply = false, asGlass = false) {
    if (exportWorker.current) return
    setExporting(true)
    setError('')
    const worker = new Worker(new URL('./material.worker.ts', import.meta.url), { type: 'module' })
    exportWorker.current = worker
    const finish = () => { worker.terminate(); exportWorker.current = null; setExporting(false) }
    worker.onmessage = ({ data }: MessageEvent<Result>) => {
      if ('file' in data) {
        const filename = simple && single ? name + '.png' : `${name || '材质'}${single ? '-' + viewChannel : ''}.${data.extension}`
        if (apply) onUse(new File([data.file], filename, { type: 'image/png' }), asGlass)
        else saveFile(data.file, filename)
      }
      if ('error' in data) setError(data.error)
      finish()
    }
    worker.onerror = () => { setError('导出失败，请降低导出尺寸后重试。'); finish() }
    worker.postMessage({
      id: 1, graph, size: apply ? Math.min(resolution, 1024) : resolution, export: { preset, format: apply || simple ? 'png8' : format, channel: single ? viewChannel : undefined },
      selected: single && viewChannel === 'node' && selected !== null ? { id: selected, port: activePort } : undefined,
    } satisfies Job)
  }

  const activeExample = simple ? template?.id : project.example
  const gallery = <div className="preset-grid mc-examples">{examples.map(({ id, name, graph }, i) => <button className={`preset-card ${activeExample === id ? 'selected' : ''}`} key={id} aria-pressed={activeExample === id}
      onClick={() => { open({ name, graph: exampleProject(graph), example: id }); closeLibrary() }}>
      <div className="preset-art mc-swatch" style={{ '--swatch': exampleColors[i] } as CSSProperties}>{thumbnails[id] && <img src={thumbnails[id]} alt=""/>}
        {activeExample === id && <span className="preset-check"><Check size={12} weight="bold"/></span>}
      </div>
      <strong>{name}</strong>
    </button>)}</div>

  return <>
    {headerActions && createPortal(<>
      <button className="button quiet mc-header-save" onClick={() => saveFile(new Blob([JSON.stringify(graph, null, 2)], { type: 'application/json' }), `${name}.mcgraph`)} title="保存工程"><FloppyDisk size={17}/>保存工程</button>
      <button className="button primary" disabled={exporting || (simple ? !preview.maps.base_color : !Object.keys(preview.maps).some(key => key !== 'node'))} onClick={() => exportMaps(simple)}><DownloadSimple size={18}/>{exporting ? '导出中…' : simple ? '导出纹理图' : '导出贴图'}<ArrowUpRight size={16}/></button>
    </>, headerActions)}
    <input hidden ref={fileInput} type="file" accept=".mcgraph,.json,application/json" aria-label="打开材质工程文件" onChange={e => { const file = e.currentTarget.files?.[0]; if (file) void importGraph(file); e.currentTarget.value = '' }}/>
    <aside className={`library mc-library ${showLibrary ? 'mobile-visible' : ''}`} aria-label="材质面板">
        <div className="library-heading"><h1>材质</h1><button className="icon-button mobile-close" aria-label="关闭材质面板" onClick={closeLibrary}><X size={20}/></button></div>
        {simple ? <>
          <div className="library-section-heading"><h2>选择材质</h2><span>{examples.length}</span></div>
          <div className="mc-library-scroll">{gallery}</div>
        </> : <NodeLibrary full={Object.keys(graph.nodes).length >= 100} onAdd={kind => { addNode(kind); closeLibrary() }}>{gallery}</NodeLibrary>}
      </aside>
      <main className={`workspace mc-main ${simple ? 'mc-simple' : ''}`} id="material-workspace" tabIndex={-1} aria-label="材质工作台" onKeyDown={e => {
        if (e.target instanceof HTMLElement && e.target.matches('input,select,textarea')) return
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo() }
        if (!simple && e.key === 'Delete') deleteNode()
      }}>
        <div className="workspace-bar">
          <div className="breadcrumb"><strong>{name}</strong></div>
          <div className="mc-mode" role="group" aria-label="编辑模式">
            <button aria-pressed={simple} onClick={() => { setSimple(true); setChannel('base_color') }}>简单模式</button>
            <button aria-pressed={!simple} onClick={() => { setSimple(false); setShowProperties(false) }}>专业模式</button>
          </div>
          <div className="workspace-actions mc-project-actions">
            {!simple && <button className="icon-button" onClick={() => { open({ name: '未命名材质', example: '', graph: blankGraph() }); closeLibrary() }} aria-label="新建工程" title="新建工程"><FileIcon size={17}/></button>}
            <button className="icon-button" onClick={() => fileInput.current?.click()} aria-label="打开工程" title="打开工程"><FolderOpen size={17}/></button>
            <button className="icon-button mc-mobile-save" onClick={() => saveFile(new Blob([JSON.stringify(graph, null, 2)], { type: 'application/json' }), `${name}.mcgraph`)} aria-label="保存工程" title="保存工程"><FloppyDisk size={17}/></button>
            <button className="icon-button mobile-properties" aria-label="打开材质参数" onClick={() => { closeLibrary(); setShowProperties(true) }}><SlidersHorizontal size={20}/></button>
          </div>
        </div>
        <MaterialPreview simple={simple} readMaps={readMaps} size={preview.size} channel={viewChannel} setChannel={setChannel} rendering={preview.revision !== graph || preview.selected !== previewId || (simple && !!template && preview.size !== Math.min(512, graph.settings.resolution))} selected={!simple && Boolean(node)} directX={graph.settings.normal_format === 'DirectX'} heightScale={graph.settings.height_scale ?? .05} engine={preview.engine}/>
        {!simple && <GraphCanvas graph={graph} selected={node ? selected : null} onSelect={setSelected} resetKey={resetKey} onMove={(id, position) => {
          const safe = position.map(n => Math.round(Math.min(50000, Math.max(-50000, n)))) as [number, number]
          updateGraph(graph => ({ ...graph, nodes: { ...graph.nodes, [id]: { ...graph.nodes[id], position: safe } } }))
        }} onConnect={connect} onDisconnect={link => updateGraph(graph => ({ ...graph, connections: graph.connections.filter(l => l !== link) }))}/>}
        <div className="canvas-toolbar mc-footer">
          {simple && <button className="mc-choose" onClick={() => { setShowProperties(false); openLibrary() }}><GridFour size={15}/>选材质</button>}
          {simple && <button className="mc-adjust" onClick={() => setShowProperties(v => !v)}><SlidersHorizontal size={15}/>调效果</button>}
          <span>{simple ? '拖动模型旋转 · 滚轮缩放' : '拖动端口连线 · 点击已连接的输入断开'}</span>
          <div className="view-tools"><button className="icon-button" aria-label="撤销" title="撤销" disabled={!past.length} onClick={undo}><ArrowBendUpLeft size={16}/></button>
            <button className="icon-button" aria-label="重做" title="重做" disabled={!future.length} onClick={redo}><ArrowBendUpRight size={16}/></button></div>
        </div>
      </main>
      <aside className={`properties mc-inspector ${showProperties ? 'mobile-visible' : ''}`} aria-label="材质参数">
        <div className="properties-header"><div><Stack size={18}/><h2>材质参数</h2></div><button className="icon-button mobile-close" aria-label="关闭材质参数" onClick={() => setShowProperties(false)}><X size={20}/></button></div>
        <div className="properties-scroll">
        {simple ? template ? <div key={template.id}
          onPointerDown={e => { if (e.target instanceof HTMLInputElement && e.target.type === 'range') setScrubbing(true) }}
          onLostPointerCapture={() => { endGesture(); setScrubbing(false) }}>
          <SimpleControls graph={graph} preset={template.id}
            change={(next, group) => { commit(prev => ({ ...prev, graph: next }), group); setError('') }}
            endGesture={() => { endGesture(); setScrubbing(false) }}
            reset={() => open({ ...project, graph: { ...exampleProject(template.graph), settings: { ...template.graph.settings, resolution: graph.settings.resolution } } })}/>
        </div> : <section className="control-section"><p>自定义工程已保留。请在专业模式编辑，或选择一款预设开始简单创作。</p>
          <button className="button quiet mc-download-current" onClick={() => setSimple(false)}>返回专业模式</button>
        </section> : <section className="control-section">
          <div className="mc-inspector-title"><h3>节点参数</h3>{node && <button className="icon-button" aria-label="删除选中节点" title="删除选中节点" onClick={deleteNode}><Trash size={17}/></button>}</div>
          {node && meta ? <>
            <button className="mc-node-chip" onClick={() => setChannel('node')}>{node.label ?? meta.label}<span>预览</span></button>
            {meta.outputs.length > 1 && <label className="select-label">预览端口<select value={activePort} onChange={e => { setPort(e.target.value); setChannel('node') }}>
              {meta.outputs.map(p => <option key={p} value={p}>{portLabels[p] ?? "输出"}</option>)}
            </select></label>}
            {Object.entries({ ...meta.params, ...node.params }).map(([key, param]) =>
              <ParamField key={`${selected}:${key}`} name={key} kind={node.kind} param={param}
                change={value => updateGraph(graph => ({ ...graph, nodes: { ...graph.nodes, [selected!]: {
                  ...node, params: { ...node.params, [key]: { ...param, value } },
                } } }))}/>)}
            {['image_trace', 'path_simplify', 'path'].includes(node.kind) && <button className="button quiet mc-download-current"
              disabled={!vector?.subpaths.length} onClick={() => {
                if (vector) saveFile(new Blob([svgFromPath(vector, resolution)], { type: 'image/svg+xml' }), `${name || '材质'}-矢量路径.svg`)
              }}><DownloadSimple size={16}/>导出矢量路径</button>}
          </> : <p>在节点图中选择一个节点。</p>}
        </section>}
        <section className="control-section">
          <h3>{simple ? '图片设置' : '贴图设置'}</h3>
          <label className="select-label">导出尺寸<select value={resolution} onChange={e => {
            const resolution = Number(e.target.value)
            updateGraph(graph => ({ ...graph, settings: { ...graph.settings, resolution } }))
          }}>{availableSizes.map(size => <option key={size} value={size}>{size} × {size}</option>)}</select></label>
          {!simple && <><label className="select-label">文件格式<select value={format} onChange={e => setFormat(e.target.value as TextureFormat)}>
            <option value="png8">8 位无损图像</option><option value="png16">16 位无损图像</option><option value="exr">32 位高动态范围图像</option>
          </select></label>
          <label className="select-label">导出预设<select value={preset} onChange={e => setPreset(e.target.value)}>
            <option value="blender">通用三维</option><option value="unreal">虚幻引擎</option><option value="painter">材质绘制工具</option>
          </select></label>
          <label className="select-label">法线格式<select value={graph.settings.normal_format ?? 'OpenGl'} onChange={e => {
            const normal_format = e.target.value
            updateGraph(graph => ({ ...graph, settings: { ...graph.settings, normal_format } }))
          }}><option value="OpenGl">纵向正向法线</option><option value="DirectX">纵向反向法线</option></select></label>
          <button className="button quiet mc-download-current" disabled={exporting || !preview.maps[viewChannel]} onClick={() => exportMaps(true)}><DownloadSimple size={16}/>导出当前贴图</button></>}
        </section>
        <section className="control-section">
          <h3>用于图像工作台</h3>
          <button className="button quiet mc-download-current" disabled={exporting || !preview.maps[viewChannel]} onClick={() => exportMaps(true, true)}>设为图像素材</button>
          <button className="button quiet mc-download-current" disabled={exporting || !preview.maps[viewChannel]} onClick={() => exportMaps(true, true, true)}>设为玻璃纹理</button>
        </section>
        </div>
      </aside>
    {error && <div className="error-toast" role="alert"><Info size={20}/><span>{error}</span><button aria-label="关闭错误提示" onClick={() => setError('')}><X size={17}/></button></div>}
  </>
}
