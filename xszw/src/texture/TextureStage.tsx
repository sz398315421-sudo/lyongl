import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { insertPathNode, morphGuideProgress, movePathHandle, pathHandles, pathMetrics, pathNodeLimit, pathNodes, pointOnPath, projectToPath, svgGradientPath, withPath } from './gradient-path'
import type { PathNode } from './gradient-path'
import { TextureCanvas } from './TextureCanvas'
import { boardToLocal, clamp, defaultMorphStops, localToBoard, newField, radians, unitShapeNames, updateMorphStop } from './model'
import type { Artboard, Field, ImageView, Point, Region, ResizeMode, TextureDocument } from './model'
import type { MotionPreview } from './motion'
import { movePerspectiveCorner, movePerspectiveEdge, perspectiveLabels, unitQuad } from './perspective'
import { presetFieldId } from './preset-gradient'
import { maxPitch, minPitch } from './samples'
import type { TextureSample } from './samples'

type PathHandle = { node: number; part: keyof PathNode }
type MorphHandle = { morph: number; offset: number }
type PerspectiveHandle = { corner: number } | { edge: number }
type Handle = 'move' | 'rotate' | 'start' | 'end' | 'ratio' | 'amplitude' | 'frequency' | number | Point | PathHandle | MorphHandle | PerspectiveHandle
const handles = [
  { x: 0, y: 0, name: '左上', cursor: 'nwse' }, { x: .5, y: 0, name: '上', cursor: 'ns' },
  { x: 1, y: 0, name: '右上', cursor: 'nesw' }, { x: 1, y: .5, name: '右', cursor: 'ew' },
  { x: 1, y: 1, name: '右下', cursor: 'nwse' }, { x: .5, y: 1, name: '下', cursor: 'ns' },
  { x: 0, y: 1, name: '左下', cursor: 'nesw' }, { x: 0, y: .5, name: '左', cursor: 'ew' },
]

function deltaAt(delta: Point, angle: number) {
  const a = radians(angle), c = Math.cos(a), s = Math.sin(a)
  return { x: delta.x * c - delta.y * s, y: delta.x * s + delta.y * c }
}

function near(value: number, targets: number[], tolerance: number) {
  return targets.find(target => Math.abs(target - value) < tolerance) ?? value
}

function transform(doc: TextureDocument, board: Artboard, handle: Handle, from: Point, to: Point, mode: ResizeMode, lock: boolean, snap: boolean, tolerance: number) {
  const r = doc.region
  const delta = { x: to.x - from.x, y: to.y - from.y }
  if (typeof handle === 'object' && ('corner' in handle || 'edge' in handle) && r.perspective?.enabled) {
    const a = boardToLocal(from, r, false), b = boardToLocal(to, r, false)
    const offset = { x: b.x - a.x, y: b.y - a.y }
    let corners = r.perspective.corners
    if ('edge' in handle) corners = movePerspectiveEdge(corners, handle.edge, offset, r.width, r.height)
    else {
      const initial = corners[handle.corner]
      const point = { x: initial.x + offset.x, y: initial.y + offset.y }
      const desired = snap ? { x: near(point.x, [0, .5, 1], tolerance / r.width), y: near(point.y, [0, .5, 1], tolerance / r.height) } : point
      corners = movePerspectiveCorner(corners, handle.corner, desired)
    }
    return { ...doc, region: { ...r, perspective: { ...r.perspective, corners } } }
  }

  if (handle === 'move' || handle === 'rotate') {
    if (handle === 'rotate') {
      const angle = (p: Point) => Math.atan2(p.y - r.y, p.x - r.x)
      const degrees = r.angle + (angle(to) - angle(from)) * 180 / Math.PI
      const stop = Math.round(degrees / 15) * 15
      const value = snap ? near(degrees, [stop], 3) : degrees
      return { ...doc, region: { ...r, angle: (value + 540) % 360 - 180 } }
    }
    let x = clamp(r.x + delta.x, -board.width, board.width * 2)
    let y = clamp(r.y + delta.y, -board.height, board.height * 2)
    if (snap && Math.abs(r.angle) < 1) {
      x = near(x, [board.width / 2, r.width / 2, board.width - r.width / 2], tolerance)
      y = near(y, [board.height / 2, r.height / 2, board.height - r.height / 2], tolerance)
    }
    return { ...doc, region: { ...r, x, y } }
  }
  if (typeof handle !== 'object' || !('x' in handle)) return doc

  const local = deltaAt(delta, -r.angle)
  const hx = handle.x * 2 - 1, hy = handle.y * 2 - 1
  if (mode === 'density') {
    const factorX = 1 + local.x * hx / r.width
    const factorY = 1 + local.y * hy / r.height
    const factor = Math.abs(factorX - 1) > Math.abs(factorY - 1) ? factorX : factorY
    if (doc.image) {
      const columns = clamp(Math.round(doc.sampling.columns * factor), 4, 200)
      const rows = doc.sampling.autoRows ? doc.sampling.rows : clamp(Math.round(doc.sampling.rows * factor), 4, 200)
      return { ...doc, sampling: { ...doc.sampling, columns, rows } }
    }
    const pitch = Math.round(clamp(doc.params.pitch / Math.max(.1, factor), minPitch, maxPitch) * 10) / 10
    return { ...doc, params: { ...doc.params, pitch } }
  }

  let dw = local.x * hx, dh = local.y * hy
  if (snap && Math.abs(r.angle) < 1) {
    if (hx) {
      const edge = r.x + hx * r.width / 2
      dw = (near(edge + local.x, [0, board.width / 2, board.width], tolerance) - edge) * hx
    }
    if (hy) {
      const edge = r.y + hy * r.height / 2
      dh = (near(edge + local.y, [0, board.height / 2, board.height], tolerance) - edge) * hy
    }
  }
  if (lock) {
    const ratio = Math.abs(dw / r.width) > Math.abs(dh / r.height) ? dw / r.width : dh / r.height
    const bounded = clamp(ratio, Math.max(40 / r.width, 40 / r.height) - 1, Math.min(board.width * 2 / r.width, board.height * 2 / r.height) - 1)
    dw = bounded * r.width
    dh = bounded * r.height
  }
  const width = clamp(r.width + dw, 40, board.width * 2)
  const height = clamp(r.height + dh, 40, board.height * 2)
  const shift = deltaAt({ x: hx * (width - r.width) / 2, y: hy * (height - r.height) / 2 }, r.angle)
  const region: Region = { ...r, width, height, x: r.x + shift.x, y: r.y + shift.y }
  if (mode === 'scale') {
    region.scaleX = clamp(r.scaleX * width / r.width, .12, 8)
    region.scaleY = clamp(r.scaleY * height / r.height, .12, 8)
  }
  return { ...doc, region }
}

function updateField(field: Field, handle: Handle, to: Point, region: Region, mirror = false): Field {
  if (typeof handle === 'object' && 'node' in handle) {
    return withPath(field, movePathHandle(pathNodes(field), handle.node, handle.part, to, mirror))
  }
  const next = { x: clamp(to.x, -.5, 1.5), y: clamp(to.y, -.5, 1.5) }
  if (typeof handle === 'number') return { ...field, centers: field.centers.map((point, index) => index === handle ? next : point) }
  if (handle === 'start' || handle === 'end') return { ...field, [handle]: next }
  const dx = (field.end.x - field.start.x) * region.width
  const dy = (field.end.y - field.start.y) * region.height
  const length = Math.max(1, Math.hypot(dx, dy))
  const preset = field.id === presetFieldId
  if (handle === 'frequency') {
    const along = ((next.x - field.start.x) * region.width * dx + (next.y - field.start.y) * region.height * dy) / (length * length)
    if (preset) return { ...field, frequency: Math.round((.5 + 7.5 * clamp((along - .17) / .66)) * 20) / 20 }
    return { ...field, frequency: clamp(.75 / Math.max(.075, along), .25, 10) }
  }
  const origin = handle === 'ratio' ? field.start : field.end
  const offset = ((next.y - origin.y) * region.height * dx - (next.x - origin.x) * region.width * dy) / length
  if (preset && handle === 'amplitude') {
    return { ...field, amplitude: Math.round(95 * clamp((offset / Math.min(region.width, region.height) - .06) / .36)) }
  }
  return handle === 'ratio'
    ? { ...field, ratio: clamp(Math.abs(offset) / length, .15, 4) }
    : { ...field, amplitude: clamp(Math.abs(offset) / length * 100, 0, 95) }
}

function moveMorphStop(doc: TextureDocument, field: Field, handle: MorphHandle, point: Point) {
  const { region } = doc
  const local = boardToLocal({ x: point.x, y: point.y - handle.offset }, region)
  const progress = projectToPath(pathMetrics(field, region.width / region.height), local.x, local.y).progress
  const morphStops = updateMorphStop(doc.morphStops ?? defaultMorphStops, handle.morph, { at: morphGuideProgress(field, progress) })
  return { ...doc, morphStops }
}

export function TextureStage({ sample, doc, field, heatmap, tool, mode, lock, snap, preview, view, zoom, onPointer, onChange, onBegin, onEnd }: {
  sample: TextureSample; doc: TextureDocument; field?: Field; heatmap: boolean; tool: 'region' | 'field' | 'perspective' | 'clean'
  mode: ResizeMode; lock: boolean; snap: boolean; preview?: MotionPreview; view: ImageView; zoom: number
  onPointer: (point?: Point) => void; onChange: (doc: TextureDocument) => void; onBegin: () => void; onEnd: () => void
}) {
  const { board } = doc
  const ref = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const gesture = useRef<{ handle: Handle; start: Point; doc: TextureDocument; field?: Field } | null>(null)
  const [fitScale, setFit] = useState(0)
  const fit = fitScale * zoom / 100
  useEffect(() => {
    const el = ref.current!
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setFit(Math.min(width / board.width, height / board.height))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [board])
  const r = doc.region
  const editFit = doc.seamless ? fit / 2 : fit
  const size = Math.max(6, 9 / Math.max(.05, editFit))
  const point = (event: { clientX: number; clientY: number }) => {
    const inverse = svg.current?.getScreenCTM()?.inverse()
    return inverse ? new DOMPoint(event.clientX, event.clientY).matrixTransform(inverse) : { x: 0, y: 0 }
  }
  const boardPoint = (p: Point) => localToBoard(p, r)
  const replaceField = (field: Field, next: Field, source = doc): TextureDocument => field.id === presetFieldId
    ? { ...source, presetGradient: { start: next.start, end: next.end },
      params: { ...source.params, frequency: next.frequency, bend: next.amplitude } }
    : { ...source, fields: source.fields.map(f => f.id === field.id ? next : f) }

  function insertNode(event: { clientX: number; clientY: number; stopPropagation: () => void }, activeField: Field) {
    const nodes = pathNodes(activeField)
    if (nodes.length >= pathNodeLimit || (activeField.id === presetFieldId && doc.fields.length >= 12)) return
    event.stopPropagation()
    const local = boardToLocal(point(event), r)
    const { index, t } = projectToPath(pathMetrics(activeField, r.width / r.height), local.x, local.y)
    const path = insertPathNode(nodes, index, t)
    if (activeField.id === presetFieldId) {
      onChange({ ...doc, presetGradientDisabled: true, fields: [...doc.fields, withPath(newField('path'), path)] })
    } else {
      onChange(replaceField(activeField, withPath(activeField, path)))
    }
  }

  function start(event: PointerEvent<SVGElement>, handle: Handle) {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const activeField = tool === 'field' ? field : undefined
    gesture.current = { handle, start: point(event), doc, field: activeField }
    svg.current?.setPointerCapture(event.pointerId)
    onBegin()
  }

  function drag(event: PointerEvent<SVGSVGElement>) {
    const p = point(event)
    if (doc.motion.kind === 'pointer') onPointer(boardToLocal(p, r))
    const current = gesture.current
    if (!current) return
    const { handle, field, start, doc: initial } = current
    if (field && typeof handle === 'object' && 'morph' in handle) {
      onChange(moveMorphStop(initial, field, handle, p))
    } else if (field) {
      onChange(replaceField(field, updateField(field, handle, boardToLocal(p, initial.region), initial.region, event.shiftKey), initial))
    } else {
      onChange(transform(initial, board, handle, start, p, mode, lock || event.shiftKey, snap, 7 / Math.max(.05, editFit)))
    }
  }

  function finish() {
    if (!gesture.current) return
    gesture.current = null
    onEnd()
  }

  function keyboard(event: KeyboardEvent<SVGElement>, handle: Handle, at: Point, activeField?: Field) {
    if (activeField && typeof handle === 'object' && 'node' in handle && handle.part === 'point'
      && (event.key === 'Delete' || event.key === 'Backspace')) {
      const nodes = pathNodes(activeField)
      if (handle.node > 0 && handle.node < nodes.length - 1) {
        event.preventDefault()
        onChange(replaceField(activeField, withPath(activeField, nodes.filter((_, index) => index !== handle.node))))
      }
      return
    }
    const axis = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    if (!axis) return
    event.preventDefault()
    if (handle === 'rotate') {
      onChange({ ...doc, region: { ...r, angle: clamp(r.angle + (axis[0] || axis[1]) * (event.shiftKey ? 15 : 1), -180, 180) } })
      return
    }
    const step = event.shiftKey ? 10 : 1
    if (activeField && typeof handle === 'object' && 'morph' in handle) {
      const stops = doc.morphStops ?? defaultMorphStops
      const at = stops[handle.morph].at + (axis[0] || -axis[1]) * step / 100
      onChange({ ...doc, morphStops: updateMorphStop(stops, handle.morph, { at }) })
      return
    }
    const to = { x: at.x + axis[0] * step, y: at.y + axis[1] * step }
    onChange(activeField
      ? replaceField(activeField, updateField(activeField, handle, boardToLocal(to, r), r))
      : transform(doc, board, handle, at, to, mode, lock, false, 0))
  }

  const edge = (a: Point, b: Point, key?: string) => <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y}/>
  const knob = (id: Handle, at: Point, name: string, cursor = 'move', activeField?: Field) => <g
    className={typeof id === 'object' && ('corner' in id || 'edge' in id) ? 'texture-knob texture-perspective-knob' : 'texture-knob'} role="button" aria-label={name} tabIndex={0} style={{ cursor }}
    onPointerDown={e => start(e, id)} onKeyDown={e => keyboard(e, id, at, activeField)}>
    <title>{name}</title>
    <circle cx={at.x} cy={at.y} r={size * 1.2} fill="transparent" stroke="none"/>
    {typeof id === 'object' && 'morph' in id
      ? <rect className="texture-knob-mark texture-morph-mark" width={size * .8} height={size * .8} x={at.x - size * .4} y={at.y - size * .4}
          transform={'rotate(45 ' + at.x + ' ' + at.y + ')'}/>
      : typeof id === 'object' && 'edge' in id
      ? <circle className="texture-knob-mark" cx={at.x} cy={at.y} r={size * .35}/>
      : activeField || id === 'rotate'
      ? <circle className="texture-knob-mark" cx={at.x} cy={at.y} r={size * .45}/>
      : <rect className="texture-knob-mark" x={at.x - size / 2} y={at.y - size / 2} width={size} height={size} rx={size * .12}/>}
  </g>
  const perspective = r.perspective?.enabled ?? false
  const corners = unitQuad.map(boardPoint)
  const rotation = boardPoint({ x: .5, y: -25 / Math.max(.05, editFit) / r.height })
  const a = field ? boardPoint(field.start) : undefined
  const b = field ? boardPoint(field.end) : undefined
  const path = field ? pathNodes(field) : undefined
  const pathData = path ? svgGradientPath(path, boardPoint, perspective) : undefined
  const morphStops = field?.bindings.some(binding => binding.attribute === 'morph') ? doc.morphStops ?? defaultMorphStops : []
  const morphOffset = -size * 1.95

  const plane = (point: Point) => ({ x: point.x * r.width, y: point.y * r.height })
  const onBoard = (point: Point) => boardPoint({ x: point.x / r.width, y: point.y / r.height })
  const baseA = field ? plane(field.start) : { x: 0, y: 0 }
  const baseB = field ? plane(field.end) : baseA
  const dx = baseB.x - baseA.x, dy = baseB.y - baseA.y
  function perpendicular(origin: Point, factor: number) {
    return { x: origin.x - dy * factor, y: origin.y + dx * factor }
  }

  return <div className="canvas-viewport texture-stage" ref={ref}>
    <div className={'texture-artboard' + (doc.transparent ? ' checker' : '')} style={{ width: board.width * fit, height: board.height * fit }}>
      <TextureCanvas sample={sample} doc={doc} preview={preview} heatmap={heatmap ? field : undefined} view={view} label={sample.title + '画布'}/>
      {view === 'split' && <div className="texture-compare-line" aria-hidden="true"><span>原图</span><span>矩阵</span></div>}
      <svg ref={svg} viewBox={'0 0 ' + board.width + ' ' + board.height} className={'texture-overlay' + (doc.seamless ? ' seamless-source' : '')}
        onPointerMove={drag} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
        onPointerLeave={() => { if (doc.motion.kind === 'pointer') onPointer(undefined) }}
        onDoubleClick={e => {
          const matrix = svg.current?.getScreenCTM()?.inverse()
          if (tool !== 'field' || field?.kind !== 'multicenter' || field.centers.length >= 12 || !matrix) return
          const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix)
          onChange(replaceField(field, { ...field, centers: [...field.centers, boardToLocal(p, r)] }))
        }}>
        {tool === 'perspective' && <>
          <g className="texture-perspective-grid" aria-hidden="true">
            {[.2, .4, .6, .8].map(p => <g key={p}>
              {edge(boardPoint({ x: p, y: 0 }), boardPoint({ x: p, y: 1 }))}
              {edge(boardPoint({ x: 0, y: p }), boardPoint({ x: 1, y: p }))}
            </g>)}
            <polygon points={corners.map(p => p.x + ',' + p.y).join(' ')}/>
          </g>
          {corners.map((a, index) => {
            const b = corners[(index + 1) % 4]
            const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
            return <g key={index}>
              {knob({ edge: index }, midpoint, '透视' + ['上', '右', '下', '左'][index] + '边手柄', index % 2 ? 'ew-resize' : 'ns-resize')}
              {knob({ corner: index }, a, '透视' + perspectiveLabels[index] + '手柄', 'move')}
            </g>
          })}
        </>}
        {tool === 'region' && <>
          <polygon className="texture-region-outline" points={corners.map(p => p.x + ',' + p.y).join(' ')}
            role="button" aria-label="移动纹理范围" tabIndex={0} onPointerDown={e => start(e, 'move')}
            onKeyDown={e => keyboard(e, 'move', { x: r.x, y: r.y })}/>
          {edge(boardPoint({ x: .5, y: 0 }), rotation)}
          {knob('rotate', rotation, '旋转纹理范围', 'grab')}
          {perspective ? corners.map((point, corner) => <g key={corner}>
            {knob({ corner }, point, '透视' + perspectiveLabels[corner] + '手柄', 'move')}
          </g>) : handles.map(handle => <g key={handle.name}>{knob(handle, boardPoint(handle), handle.name + '缩放手柄', handle.cursor + '-resize')}</g>)}
        </>}
        {tool === 'field' && field && a && b && path && <>
          <path className="texture-gradient-path" d={pathData}/>
          {field.kind !== 'multicenter' && <path className="texture-gradient-hit" d={pathData}
            data-testid="gradient-path-hit" onDoubleClick={event => insertNode(event, field)}>
            <title>双击添加路径节点</title>
          </path>}
          {field.kind === 'path' ? path.map((node, index) => {
            const at = boardPoint(node.point)
            const handles = pathHandles(path, index)
            return <g key={index}>
              {(['incoming', 'outgoing'] as const).map(part => {
                const handle = handles[part]
                if (!handle) return null
                const target = boardPoint(handle)
                return <g key={part} className="texture-tangent">
                  {edge(at, target)}
                  {knob({ node: index, part }, target, (part === 'incoming' ? '入控制柄 ' : '出控制柄 ') + (index + 1), 'crosshair', field)}
                </g>
              })}
              {knob({ node: index, part: 'point' }, at, '路径节点 ' + (index + 1), 'move', field)}
            </g>
          }) : <>
            {knob('start', a, field.kind === 'linear' || field.kind === 'wave' ? '渐变起点' : '渐变中心', 'move', field)}
            {knob('end', b, field.kind === 'linear' ? '渐变终点' : '渐变方向与范围', 'move', field)}
          </>}
          {morphStops.map((stop, index) => {
            const progress = morphGuideProgress(field, stop.at, true)
            const anchor = boardPoint(pointOnPath(pathMetrics(field, r.width / r.height), progress))
            const at = { x: anchor.x, y: anchor.y + morphOffset }
            return <g key={index} className="texture-morph-knob">
              {edge(anchor, at)}
              {knob({ morph: index, offset: morphOffset }, at, '形态节点 ' + (index + 1) + ' · ' + unitShapeNames[stop.shape], 'move', field)}
            </g>
          })}
          {field.kind === 'radial' && (() => {
            const p = onBoard(perpendicular(baseA, field.ratio))
            const radius = Math.hypot(dx, dy)
            const outline = perspective ? Array.from({ length: 64 }, (_, step) => {
              const angle = step * 2 * Math.PI / 64
              return onBoard({
                x: baseA.x + dx * Math.cos(angle) - dy * Math.sin(angle) * field.ratio,
                y: baseA.y + dy * Math.cos(angle) + dx * Math.sin(angle) * field.ratio,
              })
            }) : undefined
            return <>
              {outline ? <polygon className="texture-field-guide" points={outline.map(q => q.x + ',' + q.y).join(' ')}/>
                : <ellipse cx={a.x} cy={a.y} rx={radius} ry={radius * field.ratio} className="texture-field-guide"
                  transform={'rotate(' + Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + ' ' + a.x + ' ' + a.y + ')'}/>}
              {edge(a, p)}{knob('ratio', p, '椭圆比例手柄', 'move', field)}
            </>
          })()}
          {(field.kind === 'wave' || (field.id === presetFieldId && field.kind === 'rings')) && (() => {
            const preset = field.id === presetFieldId
            const shortSide = Math.min(r.width, r.height)
            const length = Math.max(1, Math.hypot(dx, dy))
            const p = onBoard(perpendicular(baseB, preset ? (.06 + .36 * clamp(field.amplitude / 95)) * shortSide / length : Math.max(.04, field.amplitude / 100)))
            const interval = preset ? .17 + .66 * (field.frequency - .5) / 7.5 : .75 / field.frequency
            const mark = { x: baseA.x + dx * interval, y: baseA.y + dy * interval }
            const frequency = onBoard(perpendicular(mark, preset ? -.10 * shortSide / length : -.14))
            return <>
              {edge(b, p)}{knob('amplitude', p, '波浪振幅手柄', 'move', field)}
              {edge(onBoard(mark), frequency)}{knob('frequency', frequency, '波浪频率手柄', 'move', field)}
            </>
          })()}
          {field.kind === 'multicenter' && field.centers.map((p, index) =>
            <g key={index}>{knob(index, boardPoint(p), '中心点 ' + (index + 1), 'move', field)}</g>)}
        </>}
      </svg>
    </div>
  </div>
}
