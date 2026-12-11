import { ArrowDownIcon as Down } from '@phosphor-icons/react/ArrowDown'
import { ArrowUpIcon as Up } from '@phosphor-icons/react/ArrowUp'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { CopyIcon as Copy } from '@phosphor-icons/react/Copy'
import { EyeIcon as Eye } from '@phosphor-icons/react/Eye'
import { EyeSlashIcon as EyeSlash } from '@phosphor-icons/react/EyeSlash'
import { PlusIcon as Plus } from '@phosphor-icons/react/Plus'
import { TrashIcon as Trash } from '@phosphor-icons/react/Trash'
import { useId, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { NumberBox, numberResetHint } from '../StudioControls'
import { insertPathNode, movePathHandle, pathHandles, pathNodeLimit, pathNodes, withPath } from './gradient-path'
import type { PathNode } from './gradient-path'
import { cellRandom, matrixRows } from './image-matrix'
import { defaultPerspective, movePerspectiveCorner, perspectiveLabels } from './perspective'
import { defaultPresetGradient, hasPresetGradient, presetFieldId } from './preset-gradient'
import { attributeNames, blendNames, clamp, curveNames, defaultImageSettings, defaultMorphStops, fieldDefaults, fieldNames, fitRegion, mix, morphStopBounds, morphStopGap, morphStopLimit, motionNames, newField, samplingNames, shapeNames, unitShapeNames, updateMorphStop } from './model'
import type { Artboard, Field, FieldKind, ImageSettings, Mask, MorphStop, Motion, Point, Region, ResizeMode, TextureDocument } from './model'
import { controlsFor, maxPitch, minPitch } from './samples'
import type { TextureSample } from './samples'

export type InspectorTab = 'geometry' | 'color' | 'region' | 'fields' | 'motion' | 'image'
export type OnEdit = (update: (doc: TextureDocument) => TextureDocument) => void
export type Gesture = { onBegin: () => void; onEnd: () => void }

function Dropdown<T extends string>({ label, value, options, onChange, disabled }: {
  label: string; value: T; options: Partial<Record<T, string>>; onChange: (value: T) => void; disabled?: boolean
}) {
  return <label className="field-row has-select"><span>{label}</span><span className="select-wrap">
    <select aria-label={label} value={value} disabled={disabled} onChange={e => onChange(e.target.value as T)}>
      {Object.entries(options).map(([id, text]) => <option key={id} value={id}>{String(text)}</option>)}
    </select><CaretDown size={11}/>
  </span></label>
}

function Box({ label, value, defaultValue, min, max, step = 1, onChange }: {
  label: string; value: number; defaultValue: number; min: number; max: number; step?: number; onChange: (value: number) => void
}) {
  return <label className="texture-value-box"><span>{label}</span><NumberBox label={label} min={min} max={max} step={step} value={value} defaultValue={defaultValue} onChange={onChange}/></label>
}

function Range({ label, value, defaultValue, min = 0, max = 100, step = 1, unit, disabled, onChange, onBegin, onEnd }: {
  label: string; value: number; defaultValue: number; min?: number; max?: number; step?: number; unit?: string; disabled?: boolean
  onChange: (value: number) => void; onBegin?: () => void; onEnd?: () => void
}) {
  const id = useId()
  return <div className="range-control wave-range" title={numberResetHint}
    onDoubleClick={() => { if (!disabled) onChange(clamp(defaultValue, min, max)) }}>
    <div className="control-label"><label htmlFor={id}>{label}</label><span className="wave-range-value">
      <NumberBox label={label + '数值'} value={value} defaultValue={defaultValue} min={min} max={max} step={step} unit={unit} disabled={disabled} onChange={onChange}/>
    </span></div>
    <input id={id} type="range" min={min} max={max} step={step} disabled={disabled} value={value}
      style={{ '--fill': (value - min) / (max - min) * 100 + '%' } as CSSProperties}
      onChange={e => onChange(Number(e.target.value))} onPointerDown={onBegin} onPointerUp={onEnd}
      onPointerCancel={onEnd} onBlur={onEnd}/>
  </div>
}

export function InspectorSection({ title, icon, open, onToggle, children }: {
  title: string; icon: ReactNode; open: boolean; onToggle: () => void; children: ReactNode
}) {
  const id = useId()
  return <section className={'control-section parameter-section' + (open ? ' expanded' : '')}>
    <button type="button" className="section-toggle" aria-expanded={open} aria-controls={id} onClick={onToggle}>
      {icon}<span>{title}</span><CaretDown className="section-caret" size={13}/>
    </button>
    <div id={id} hidden={!open}>{open && children}</div>
  </section>
}

function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <label className="texture-checkbox"><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)}/>{label}</label>
}

function Action({ label, children, onClick, disabled }: {
  label: string; children: ReactNode; onClick: () => void; disabled?: boolean
}) {
  return <button type="button" className="icon-button" aria-label={label} title={label} onClick={onClick} disabled={disabled}>{children}</button>
}

export function GeometryPanel({ sample, doc, onEdit, gesture }: {
  sample: TextureSample; doc: TextureDocument; onEdit: OnEdit; gesture: Gesture
}) {
  const controls = controlsFor(sample.design, doc)
  const render = (keys: typeof controls) => keys.map(({ key, ...props }) =>
    <Range {...props} key={key} {...gesture} value={doc.params[key]} defaultValue={sample.document.params[key]} onChange={value => onEdit(doc => ({ ...doc, params: { ...doc.params, [key]: value } }))}/>)
  const advanced = ['width', 'height', 'angle', 'bend', 'phase']
  return <>
    <Dropdown label="基础图形" value={doc.shape} options={shapeNames} onChange={shape => onEdit(doc => ({ ...doc, shape }))}/>
    {render(controls.filter(control => !advanced.includes(control.key)))}
    <details className="more-params"><summary>更多造型参数</summary><div>
      {render(controls.filter(control => advanced.includes(control.key)))}
      <Range label="镂空比例" value={doc.hole} defaultValue={sample.document.hole} unit="%" {...gesture} onChange={hole => onEdit(doc => ({ ...doc, hole }))}/>
    </div></details>
  </>
}

export function ColorPanel({ doc, onEdit, gesture }: { doc: TextureDocument; onEdit: OnEdit; gesture: Gesture }) {
  return <>
    <div className="texture-colors">
      <label className="color-row"><span>图形颜色</span><input type="color" aria-label="图形颜色" value={doc.foreground}
        onChange={e => { const foreground = e.target.value; onEdit(doc => ({ ...doc, foreground })) }}/></label>
      <label className="color-row"><span>背景颜色</span><input type="color" aria-label="背景颜色" disabled={doc.transparent} value={doc.background}
        onChange={e => { const background = e.target.value; onEdit(doc => ({ ...doc, background })) }}/></label>
    </div>
    <div className="texture-choice-row">
      <Check label="透明背景" value={doc.transparent} onChange={transparent => onEdit(doc => ({ ...doc, transparent }))}/>
      <button className="texture-link-button" type="button" onClick={() => onEdit(doc => ({ ...doc, foreground: doc.background, background: doc.foreground }))}>交换颜色</button>
    </div>
    <Range label="图形不透明度" value={doc.opacity} defaultValue={100} unit="%" {...gesture} onChange={opacity => onEdit(doc => ({ ...doc, opacity }))}/>
  </>
}

export function ImagePanel({ doc, onEdit, gesture }: {
  doc: TextureDocument; onEdit: OnEdit; gesture: Gesture
}) {
  const p = doc.sampling
  const set = (patch: Partial<ImageSettings>) => onEdit(doc => ({ ...doc, sampling: { ...doc.sampling, ...patch } }))
  const rows = matrixRows(p, { width: doc.region.width / doc.region.scaleX, height: doc.region.height / doc.region.scaleY })
  const ranges = [
    ['brightness', '图片亮度', -60, 60, 1, '%'],
    ['contrast', '图片对比度', -80, 80, 1, '%'],
    ['saturation', '图片饱和度', 0, 180, 1, '%'],
    ['gamma', 'Gamma', .2, 3, .05, ''],
    ['threshold', '暗部阈值', 0, 95, 1, '%'],
    ['blur', '采样模糊', 0, 30, 1, ''],
    ['zoom', '图片缩放', 25, 300, 1, '%'],
    ['x', '图片横向位置', -100, 100, 1, '%'],
    ['y', '图片纵向位置', -100, 100, 1, '%'],
  ] as const
  return <>
    <Dropdown label="采样方式" value={p.mode} options={samplingNames} onChange={mode => set({ mode })}/>
    <Dropdown label="阵列布局" value={p.grid} options={{ grid: '横纵矩阵', staggered: '交错矩阵' }} onChange={grid => set({ grid })}/>
    <Range label="矩阵列数" value={p.columns} defaultValue={defaultImageSettings.columns} min={4} max={200} {...gesture} onChange={columns => set({ columns: Math.round(columns) })}/>
    <Range label="矩阵行数" value={rows} defaultValue={defaultImageSettings.rows} min={4} max={200} disabled={p.autoRows} {...gesture} onChange={rows => set({ rows: Math.round(rows) })}/>
    <Check label="行数跟随画板比例" value={p.autoRows} onChange={autoRows => set({ autoRows, rows })}/>
    {(p.mode === 'edge' || p.mode === 'orientation') && <Range label="轮廓提取强度" value={p.edge} defaultValue={defaultImageSettings.edge} min={1} max={300} unit="%" {...gesture} onChange={edge => set({ edge })}/>}
    {p.mode === 'density' && <Box label="密度随机种子" value={p.seed} defaultValue={defaultImageSettings.seed} min={1} max={2147483647} onChange={seed => set({ seed: Math.round(seed) })}/>}
    <details className="more-params texture-image-more"><summary>色调与裁切</summary><div>
      <Dropdown label="图片适配" value={p.fit} options={{ contain: '完整显示', cover: '居中裁切', stretch: '拉伸铺满' }} onChange={fit => set({ fit })}/>
      <Check label="反转图片亮度" value={p.invert} onChange={invert => set({ invert })}/>
      {ranges.map(([key, label, min, max, step, unit]) => <Range key={key} label={label} min={min} max={max} step={step} unit={unit}
        value={p[key]} defaultValue={defaultImageSettings[key]} {...gesture} onChange={n => set({ [key]: n })}/>)}
    </div></details>
  </>
}

const resizeModes: Record<ResizeMode, string> = { range: '范围缩放', scale: '整体缩放', density: '密度调整' }
const resizeNotes: Record<ResizeMode, string> = {
  range: '拖动手柄改变覆盖范围，单元尺寸和间距保持不变。',
  scale: '拖动手柄同时缩放覆盖范围、单元和间距。',
  density: '拖动手柄改变晶格间距，外框位置和尺寸保持不变。',
}
const masks: Record<Mask, string> = { rectangle: '矩形', ellipse: '椭圆', hexagon: '六边形' }

export function RegionPanel({ doc, board, defaultPitch, mode, lock, snap, onMode, onLock, onSnap, onEdit, gesture, onPerspectiveEdit, onPerspectiveExit }: {
  doc: TextureDocument; board: Artboard; defaultPitch: number; mode: ResizeMode; lock: boolean; snap: boolean
  onPerspectiveEdit?: () => void; onPerspectiveExit: () => void
  onMode: (mode: ResizeMode) => void; onLock: (value: boolean) => void; onSnap: (value: boolean) => void; onEdit: OnEdit; gesture: Gesture
}) {
  const r = doc.region
  function change(key: keyof Region, value: number) {
    onEdit(doc => {
      if (key !== 'width' && key !== 'height') return { ...doc, region: { ...doc.region, [key]: value } }
      const old = doc.region
      const region = { ...old, [key]: value }
      if (lock) {
        const other = key === 'width' ? 'height' : 'width'
        region[other] = clamp(old[other] * value / old[key], 40, board[other] * 2)
      }
      if (mode === 'scale') {
        region.scaleX = clamp(old.scaleX * region.width / old.width, .12, 8)
        region.scaleY = clamp(old.scaleY * region.height / old.height, .12, 8)
      }
      return { ...doc, region }
    })
  }
  return <>
    <Dropdown label="手柄模式" value={mode} options={resizeModes} onChange={onMode}/>
    <p className="texture-hint">{r.perspective?.enabled ? '透视开启时，画布四角用于改变投影。范围和密度可在下方继续调整。' : resizeNotes[mode]}</p>
    <div className="texture-choice-row">
      <Check label="保持比例" value={lock} onChange={onLock}/>
      <Check label="边界吸附" value={snap} onChange={onSnap}/>
    </div>
    <div className="texture-number-grid">
      <Box label="中心 X" value={r.x} defaultValue={board.width / 2} min={-board.width} max={2 * board.width} onChange={n => change('x', n)}/>
      <Box label="中心 Y" value={r.y} defaultValue={board.height / 2} min={-board.height} max={2 * board.height} onChange={n => change('y', n)}/>
      {mode === 'density'
        ? doc.image
          ? <Box label="矩阵密度列数" value={doc.sampling.columns} defaultValue={defaultImageSettings.columns} min={4} max={200}
            onChange={columns => onEdit(doc => ({ ...doc, sampling: { ...doc.sampling, columns: Math.round(columns) } }))}/>
          : <Box label="晶格间距" value={doc.params.pitch} defaultValue={defaultPitch} min={minPitch} max={maxPitch} step={.1}
            onChange={pitch => onEdit(doc => ({ ...doc, params: { ...doc.params, pitch } }))}/>
        : <>
          <Box label="选区宽度" value={r.width} defaultValue={board.width} min={40} max={board.width * 2} onChange={n => change('width', n)}/>
          <Box label="选区高度" value={r.height} defaultValue={board.height} min={40} max={board.height * 2} onChange={n => change('height', n)}/>
        </>}
      <Box label="选区旋转" value={r.angle} defaultValue={0} min={-180} max={180} onChange={n => change('angle', n)}/>
      <button className="button quiet texture-fit-button" type="button" onClick={() => onEdit(doc => ({ ...doc, region: { ...fitRegion(board), perspective: doc.region.perspective } }))}>适应画布</button>
    </div>
    <section className="control-section texture-controls">
      <Check label="无缝平铺" value={doc.seamless} onChange={seamless => onEdit(doc => ({ ...doc, seamless }))}/>
      {doc.seamless && <p className="texture-hint">左上区域用于编辑，四个象限镜像同步。导出的 PNG 可沿上下左右连续重复。</p>}
    </section>
    <section className="control-section texture-controls">
      <div className="texture-controls-heading"><h3>透视</h3>
        <Check label="启用透视" value={r.perspective?.enabled ?? false} onChange={enabled => {
          if (enabled && onPerspectiveEdit) { onPerspectiveEdit(); return }
          onPerspectiveExit()
          onEdit(doc => ({ ...doc, region: { ...doc.region, perspective: { enabled, corners: doc.region.perspective?.corners ?? defaultPerspective } } }))
        }}/>
      </div>
      {r.perspective?.enabled && <>
        {onPerspectiveEdit && <button className="button quiet texture-fit-button" type="button" onClick={onPerspectiveEdit}>在画板中编辑</button>}
        <p className="texture-hint">拖动角点改变方向，拖动边上的手柄可同时调整两个角。</p>
        {r.perspective.corners.map((point, index) => <PointFields key={index} label={'透视' + perspectiveLabels[index]}
          point={point} defaultPoint={defaultPerspective[index]} onChange={next => onEdit(doc => {
            const perspective = doc.region.perspective
            if (!perspective?.enabled) return doc
            const corners = movePerspectiveCorner(perspective.corners, index, next)
            return { ...doc, region: { ...doc.region, perspective: { ...perspective, corners } } }
          })}/>)}
        <button className="button quiet texture-fit-button" type="button" onClick={() => onEdit(doc => ({
          ...doc, region: { ...doc.region, perspective: { enabled: true, corners: defaultPerspective } },
        }))}>重置透视四角</button>
      </>}
    </section>
    <section className="control-section texture-controls">
      <h3>遮罩</h3>
      <Dropdown label="遮罩形状" value={doc.mask} options={masks} onChange={mask => onEdit(doc => ({ ...doc, mask }))}/>
      <Check label="反转遮罩" value={doc.invertMask} onChange={invertMask => onEdit(doc => ({ ...doc, invertMask }))}/>
      <Range label="羽化" value={doc.feather} defaultValue={0} min={0} max={60} unit=" px" {...gesture} onChange={feather => onEdit(doc => ({ ...doc, feather }))}/>
      <Range label="收缩 / 扩张" value={doc.maskInset} defaultValue={0} min={-40} max={120} unit=" px" {...gesture}
        onChange={maskInset => onEdit(doc => ({ ...doc, maskInset }))}/>
    </section>
  </>
}

function PointFields({ label, point, defaultPoint, onChange }: { label: string; point: Point; defaultPoint: Point; onChange: (point: Point) => void }) {
  return <div className="texture-number-grid">
    <Box label={label + ' X %'} value={point.x * 100} defaultValue={defaultPoint.x * 100} min={-50} max={150} onChange={x => onChange({ ...point, x: x / 100 })}/>
    <Box label={label + ' Y %'} value={point.y * 100} defaultValue={defaultPoint.y * 100} min={-50} max={150} onChange={y => onChange({ ...point, y: y / 100 })}/>
  </div>
}

function PathFields({ field, defaults, onChange }: {
  field: Field; defaults: Omit<Field, 'id'>; onChange: (path: readonly PathNode[]) => void
}) {
  const nodes = pathNodes(field)
  const add = () => {
    let index = 0, longest = -1
    for (let i = 0; i < nodes.length - 1; i++) {
      const length = Math.hypot(nodes[i + 1].point.x - nodes[i].point.x, nodes[i + 1].point.y - nodes[i].point.y)
      if (length > longest) { longest = length; index = i }
    }
    onChange(insertPathNode(nodes, index, .5))
  }
  return <section className="texture-controls">
    <div className="texture-controls-heading"><h3>路径节点</h3>
      <Action label="添加路径节点" disabled={nodes.length >= pathNodeLimit} onClick={add}><Plus size={16}/></Action>
    </div>
    <p className="texture-hint">双击画布里的曲线加点。拖动控制柄弯曲路径，按住 Shift 联动两侧。</p>
    {nodes.map((node, i) => {
      const suffix = String(i + 1)
      const at = i / (nodes.length - 1)
      const defaultPoint = { x: mix(defaults.start.x, defaults.end.x, at), y: mix(defaults.start.y, defaults.end.y, at) }
      const handles = pathHandles(nodes, i)
      return <div className="texture-path-node" key={i}>
        <div className="texture-insert-row">
          <PointFields label={'路径节点 ' + suffix} point={node.point} defaultPoint={defaultPoint}
            onChange={point => onChange(movePathHandle(nodes, i, 'point', point))}/>
          <Action label={'删除路径节点 ' + suffix} disabled={i === 0 || i === nodes.length - 1}
            onClick={() => onChange(nodes.filter((_, index) => i !== index))}><Trash size={16}/></Action>
        </div>
        <details className="more-params"><summary>贝塞尔控制柄</summary>
          {(['incoming', 'outgoing'] as const).map((part) => {
            const handle = handles[part]
            const label = (part === 'incoming' ? '入柄 ' : '出柄 ') + suffix
            const step = (part === 'incoming' ? -1 : 1) / (3 * (nodes.length - 1))
            const original = { x: mix(defaults.start.x, defaults.end.x, at + step), y: mix(defaults.start.y, defaults.end.y, at + step) }
            return handle && <PointFields key={part} label={label} point={handle} defaultPoint={original}
              onChange={point => onChange(movePathHandle(nodes, i, part, point))}/>
          })}
        </details>
      </div>
    })}
  </section>
}

export function FieldsPanel({ sample, doc, field: selected, builtIn, onField, heatmap, onHeatmap, onEdit, gesture, fusion }: {
  sample: TextureSample; doc: TextureDocument; field?: Field; builtIn?: Field; onField: (id?: string) => void
  heatmap: boolean; onHeatmap: (value: boolean) => void; onEdit: OnEdit; gesture: Gesture; fusion: boolean
}) {
  const field = selected?.id === presetFieldId ? undefined : selected
  const set = (patch: Partial<Field>) => {
    if (!field) return
    onEdit(doc => ({
      ...doc,
      fields: doc.fields.map(f => f.id === field.id ? { ...f, ...patch } : f),
      ...(patch.bindings?.some(binding => binding.attribute === 'morph') && !doc.morphStops ? { morphStops: defaultMorphStops } : {}),
    }))
  }
  const index = doc.fields.findIndex(f => f.id === field?.id)
  const defaults = field ? fieldDefaults(field.kind) : undefined
  const presetDefaults = defaultPresetGradient(sample.design)

  function reorder(target: number) {
    if (!field || target < 0 || target >= doc.fields.length) return
    onEdit(doc => {
      const fields = [...doc.fields]
      fields.splice(index, 1)
      fields.splice(target, 0, field)
      return { ...doc, fields }
    })
  }
  const insert = (next: Field, replacePreset = false, withMorph = false) => {
    onEdit(doc => ({
      ...doc,
      fields: [...doc.fields, next],
      presetGradientDisabled: replacePreset ? true : doc.presetGradientDisabled,
      morphStops: doc.morphStops ?? (withMorph ? defaultMorphStops : undefined),
    }))
    onField(next.id)
  }
  const bindings = fusion ? {
    size: attributeNames.size, density: attributeNames.density, rotation: attributeNames.rotation,
    morph: attributeNames.morph, stroke: attributeNames.stroke, hole: attributeNames.hole,
  } : Object.fromEntries(Object.entries(attributeNames).filter(([attribute]) => attribute !== 'stroke'))
  const attributeRange = (attribute: keyof typeof attributeNames): [number, number] => {
    if (attribute === 'rotation') return [-180, 180]
    if (attribute.startsWith('offset')) return [-100, 100]
    if (attribute === 'hole' || attribute === 'morph') return [0, 100]
    return [0, 250]
  }
  const presetSelected = !!builtIn && selected?.id === presetFieldId
  const replacesPreset = !!builtIn && doc.fields.length === 0
  const reachedLimit = doc.fields.length >= 12
  const morphStops = doc.morphStops ?? defaultMorphStops
  const hasMorph = field?.bindings.some(binding => binding.attribute === 'morph')
  const setStops = (morphStops: readonly MorphStop[]) => onEdit(doc => ({ ...doc, morphStops }))
  const gaps = morphStops.slice(1).map((stop, i) => stop.at - morphStops[i].at)
  const widest = Math.max(...gaps)
  const addStop = () => {
    const index = gaps.indexOf(widest)
    const left = morphStops[index], right = morphStops[index + 1]
    const shape = (['triangle', 'hexagon', 'circle'] as const).find(shape => shape !== left.shape && shape !== right.shape) ?? 'triangle'
    setStops([...morphStops.slice(0, index + 1), { at: (left.at + right.at) / 2, shape }, ...morphStops.slice(index + 1)])
  }
  const kind = selected?.kind ?? ''
  const changeKind = (kind: FieldKind | '') => {
    if (!kind) return
    if (field) {
      set(kind === 'path' ? withPath(field, pathNodes(field)) : { kind, path: undefined })
    } else if (doc.fields.length < 12) {
      const next = newField(kind)
      insert(kind === 'path' && builtIn ? { ...next, start: builtIn.start, end: builtIn.end } : next, presetSelected)
    }
  }
  return <>
    <div className="texture-insert-row">
      <Dropdown label="渐变类型" value={kind} options={kind ? fieldNames : { '': '选择渐变类型', ...fieldNames }} onChange={changeKind} disabled={!field && reachedLimit}/>
      <Action label={replacesPreset ? '替换预设渐变' : '添加渐变场'} disabled={reachedLimit}
        onClick={() => insert(newField('linear'), replacesPreset)}><Plus size={18}/></Action>
    </div>
    <button type="button" className="button quiet texture-add-morph" disabled={reachedLimit} onClick={() => insert({
      ...newField('linear'), bindings: [{ attribute: 'morph', from: 0, to: 100 }],
    }, false, true)}>添加形态渐变</button>
    {selected && selected.kind !== 'path' && selected.kind !== 'multicenter'
      && <p className="texture-hint">双击画布上的渐变线可添加路径节点。</p>}
    {!builtIn && !doc.presetGradientDisabled && doc.fields.length === 0 && <p className="texture-hint">在样张上叠加渐变场，用画布手柄或数值调整作用位置。</p>}
    <div className="texture-field-list">
      {builtIn && <div className="texture-preset-field-row">
        <button type="button" className="effect-button" data-current={presetSelected} aria-pressed={presetSelected}
          onClick={() => onField(presetFieldId)}><Eye size={15}/><span>预设渐变</span></button>
        <Action label="删除预设渐变" onClick={() => {
          onEdit(doc => ({ ...doc, presetGradientDisabled: true }))
          if (presetSelected) onField(doc.fields.at(-1)?.id)
        }}><Trash size={15}/></Action>
      </div>}
      {doc.fields.map((item, order) => <button key={item.id} className="effect-button" data-current={field?.id === item.id}
        aria-pressed={field?.id === item.id} onClick={() => onField(item.id)}>
        {item.enabled ? <Eye size={15}/> : <EyeSlash size={15}/>}<span>{order + 1} · {fieldNames[item.kind]}{item.bindings.some(binding => binding.attribute === 'morph') ? ' · 形态' : ''}</span>
      </button>)}
    </div>
    {hasPresetGradient(sample.design) && doc.presetGradientDisabled && <button type="button" className="texture-link-button" onClick={() => {
      onEdit(doc => ({ ...doc, presetGradientDisabled: false }))
      onField(presetFieldId)
    }}>恢复预设渐变</button>}
    {builtIn && presetSelected && <>
      <PointFields label={builtIn.kind === 'rings' ? '预设中心' : '预设起点'} point={builtIn.start} defaultPoint={presetDefaults.start}
        onChange={start => onEdit(doc => ({ ...doc, presetGradient: { start, end: builtIn.end } }))}/>
      <PointFields label={builtIn.kind === 'rings' ? '预设半径端点' : '预设终点'} point={builtIn.end} defaultPoint={presetDefaults.end}
        onChange={end => onEdit(doc => ({ ...doc, presetGradient: { start: builtIn.start, end } }))}/>
      {controlsFor(sample.design, doc).filter(({ key }) => ['strength', 'frequency', 'phase', 'bend', 'midpoint', 'spread'].includes(key))
        .map(({ key, ...props }) => <Range key={key} {...props} {...gesture} value={doc.params[key]} defaultValue={sample.document.params[key]}
          onChange={value => onEdit(doc => ({ ...doc, params: { ...doc.params, [key]: value } }))}/>)}
      <button type="button" className="button quiet texture-fit-button" disabled={!doc.presetGradient}
        onClick={() => onEdit(doc => ({ ...doc, presetGradient: undefined }))}>重置渐变手柄</button>
    </>}
    {field && defaults && <>
      <div className="texture-field-actions">
        <Action label={field.enabled ? '隐藏当前场' : '显示当前场'} onClick={() => set({ enabled: !field.enabled })}>{field.enabled ? <Eye size={16}/> : <EyeSlash size={16}/>}</Action>
        <Action label="复制渐变场" disabled={doc.fields.length >= 12}
          onClick={() => insert({ ...structuredClone(field), id: crypto.randomUUID() })}><Copy size={16}/></Action>
        <Action label="提高渐变场优先级" disabled={index === doc.fields.length - 1} onClick={() => reorder(index + 1)}><Up size={16}/></Action>
        <Action label="降低渐变场优先级" disabled={index === 0} onClick={() => reorder(index - 1)}><Down size={16}/></Action>
        <Action label="删除渐变场" onClick={() => {
          onEdit(doc => ({ ...doc, fields: doc.fields.filter(f => f.id !== field.id) }))
          onField(doc.fields[index + 1]?.id ?? doc.fields[index - 1]?.id)
        }}><Trash size={16}/></Action>
      </div>
      <Check label="灰度热力图" value={heatmap} onChange={onHeatmap}/>
      <Dropdown label="混合方式" value={field.blend} options={blendNames} onChange={blend => set({ blend })}/>
      {hasMorph && <section className="texture-controls texture-morph-stops">
        <div className="texture-controls-heading"><h3>形态节点</h3>
          <Action label="添加形态节点" disabled={morphStops.length >= morphStopLimit || widest < morphStopGap * 2} onClick={addStop}><Plus size={16}/></Action>
        </div>
        {morphStops.map((stop, index) => {
          const first = index === 0, last = index === morphStops.length - 1
          const label = first ? '起始形状' : last ? '结束形状' : '中间形状 ' + index
          const [min, max] = morphStopBounds(morphStops, index)
          return <div className="texture-morph-stop" key={index}>
            <Dropdown label={label} value={stop.shape} options={unitShapeNames}
              onChange={shape => setStops(updateMorphStop(morphStops, index, { shape }))}/>
            <Box label={'形态位置 ' + (index + 1) + ' %'} value={stop.at * 100} min={min * 100} max={max * 100} step={.1}
              defaultValue={index / (morphStops.length - 1) * 100} onChange={value => setStops(updateMorphStop(morphStops, index, { at: value / 100 }))}/>
            <Action label={'删除形态节点 ' + (index + 1)} disabled={first || last}
              onClick={() => setStops(morphStops.filter((_, i) => i !== index))}><Trash size={16}/></Action>
          </div>
        })}
      </section>}
      <Range label="渐变场强度" value={field.strength} defaultValue={defaults.strength} {...gesture} unit="%" onChange={strength => set({ strength })}/>
      {field.kind === 'path' ? <PathFields field={field} defaults={defaults} onChange={nodes => set(withPath(field, nodes))}/> : <>
        <PointFields label="起点 / 中心" point={field.start} defaultPoint={defaults.start} onChange={start => set({ start })}/>
        <PointFields label="终点 / 范围" point={field.end} defaultPoint={defaults.end} onChange={end => set({ end })}/>
      </>}
      {field.kind === 'multicenter' && <>
        <div className="texture-insert-row">
          <p className="texture-hint">双击画布添加中心点。</p>
          <Action label="添加中心点" disabled={field.centers.length >= 12}
            onClick={() => set({ centers: [...field.centers, { x: .5, y: .5 }] })}><Plus size={16}/></Action>
        </div>
        {field.centers.map((point, i) => <div className="texture-insert-row" key={i}>
          <PointFields label={'中心 ' + (i + 1)} point={point} defaultPoint={defaults.centers[i] ?? { x: .5, y: .5 }}
            onChange={next => set({ centers: field.centers.map((p, index) => index === i ? next : p) })}/>
          <Action label={'移除中心点 ' + (i + 1)} disabled={field.centers.length === 1}
            onClick={() => set({ centers: field.centers.filter((_, index) => index !== i) })}><Trash size={15}/></Action>
        </div>)}
      </>}
      {field.kind !== 'linear' && field.kind !== 'path' && field.kind !== 'multicenter' && <Range label="长宽比例" value={field.ratio} defaultValue={defaults.ratio} min={.15} max={4} step={.05}
        {...gesture} onChange={ratio => set({ ratio })}/>}
      {(['wave', 'rings', 'spiral', 'noise'] as FieldKind[]).includes(field.kind) && <Range label="场频率" value={field.frequency} defaultValue={defaults.frequency} min={.25} max={10} step={.05}
        {...gesture} onChange={frequency => set({ frequency })}/>}
      {field.kind === 'wave' && <Range label="场波浪振幅" value={field.amplitude} defaultValue={defaults.amplitude} max={95} {...gesture} unit="%" onChange={amplitude => set({ amplitude })}/>}
      {(['wave', 'rings', 'angular', 'spiral', 'noise'] as FieldKind[]).includes(field.kind) && <Range label="场相位" value={field.phase} defaultValue={defaults.phase} max={360}
        {...gesture} unit="°" onChange={phase => set({ phase })}/>}
      <Dropdown label="缓动曲线" value={field.curve} options={curveNames} onChange={curve => set({ curve })}/>
      <Dropdown label="重复方式" value={field.repeat} options={{ clamp: '保持边缘', repeat: '重复', mirror: '镜像' }} onChange={repeat => set({ repeat })}/>
      {field.repeat !== 'clamp' && <Range label="重复次数" value={field.cycles} defaultValue={defaults.cycles} min={1} max={12} {...gesture} onChange={cycles => set({ cycles })}/>}
      {field.kind === 'noise' && <Box label="渐变随机种子" value={field.seed} defaultValue={defaults.seed} min={1} max={2147483647} onChange={seed => set({ seed: Math.round(seed) })}/>}
      <Check label="反转渐变" value={field.invert} onChange={invert => set({ invert })}/>
      <section className="control-section texture-controls">
        <div className="texture-controls-heading"><h3>属性绑定</h3>
          <Action label="添加属性绑定" disabled={field.bindings.length >= Object.keys(bindings).length}
            onClick={() => {
              const attribute = (Object.keys(bindings) as (keyof typeof attributeNames)[]).find(a => !field.bindings.some(b => b.attribute === a))
              if (attribute) set({ bindings: [...field.bindings, { attribute, from: attributeRange(attribute)[0], to: 100 }] })
            }}><Plus size={16}/></Action>
        </div>
        {field.bindings.map((binding, i) => {
          const [min, max] = attributeRange(binding.attribute)
          const patch = (update: Partial<typeof binding>) => set({ bindings: field.bindings.map((b, index) => index === i ? { ...b, ...update } : b) })
          const options = Object.fromEntries(Object.entries({ ...bindings, [binding.attribute]: attributeNames[binding.attribute] })
            .filter(([a]) => a === binding.attribute || !field.bindings.some(b => b.attribute === a)))
          return <div className="texture-binding" key={i}>
            <div className="texture-insert-row">
              <Dropdown label={'绑定属性 ' + (i + 1)} value={binding.attribute} options={options} onChange={attribute => patch({ attribute, from: 0, to: 100 })}/>
              <Action label={'移除属性绑定 ' + (i + 1)} onClick={() => set({ bindings: field.bindings.filter((_, index) => index !== i) })}><Trash size={15}/></Action>
            </div>
            <div className="texture-number-grid">
              <Box label={'起始值 ' + (i + 1)} value={binding.from} defaultValue={defaults.bindings.find(b => b.attribute === binding.attribute)?.from ?? min} min={min} max={max} onChange={from => patch({ from })}/>
              <Box label={'结束值 ' + (i + 1)} value={binding.to} defaultValue={100} min={min} max={max} onChange={to => patch({ to })}/>
            </div>
          </div>
        })}
      </section>
    </>}
  </>
}

const loops: Record<Motion['loop'], string> = { repeat: '循环', alternate: '往返', once: '单次' }

export function MotionPanel({ motion, defaults, onEdit, gesture }: { motion: Motion; defaults: Motion; onEdit: OnEdit; gesture: Gesture }) {
  const patch = (change: Partial<Motion>) => onEdit(doc => ({ ...doc, motion: { ...doc.motion, ...change } }))
  const ranges = [
    { key: 'duration', label: '动画时长', min: .5, max: 120, step: .1, unit: ' s' },
    { key: 'speed', label: '播放速度', min: .25, max: 3, step: .05, unit: '×' },
    { key: 'delay', label: '起始延迟', min: 0, max: Math.max(.01, motion.duration - .1), step: .01, unit: ' s' },
    { key: 'amplitude', label: '运动振幅', min: 0, max: 100, step: 1, unit: '%' },
    { key: 'wavelength', label: '传播波长', min: .25, max: 3, step: .05, unit: '' },
    { key: 'angle', label: '运动方向', min: 0, max: 360, step: 1, unit: '°' },
    { key: 'phase', label: '时间相位', min: 0, max: 360, step: 1, unit: '°' },
  ] as const
  return <>
    <Dropdown label="动画类型" value={motion.kind} options={motionNames} onChange={kind => patch({ kind })}/>
    <div className="texture-number-grid">
      <Dropdown label="播放模式" value={motion.loop} options={loops} onChange={loop => patch({ loop })}/>
      <Dropdown label="动画缓动" value={motion.curve} options={curveNames} onChange={curve => patch({ curve })}/>
    </div>
    {ranges.map(({ key, ...spec }) => <Range key={key} {...spec} {...gesture} value={motion[key]} defaultValue={defaults[key]}
      onChange={value => patch({ [key]: value, ...(key === 'duration' ? { delay: Math.min(motion.delay, value - .1) } : {}) })}/>)}
    {motion.kind === 'noise' && <Box label="动画随机种子" value={motion.seed} defaultValue={defaults.seed} min={1} max={2147483647} onChange={seed => patch({ seed: Math.round(seed) })}/>}
  </>
}

const variation = { all: '全部随机', geometry: '基础造型', color: '色彩', motion: '动画', image: '图片矩阵' } as const
const palettes = [
  ['#ffffff', '#111111'], ['#172013', '#c9f67b'], ['#13162b', '#dce3ff'],
  ['#a8dfff', '#171631'], ['#412733', '#f5c9b8'],
] as const

const randomSeedDefault = 42

export function RandomPanel({ sample, onEdit, onReset, dirty }: {
  sample: TextureSample; onEdit: OnEdit; onReset: () => void; dirty: boolean
}) {
  const [group, setGroup] = useState<keyof typeof variation>('all')
  const [fixed, setFixed] = useState(false)
  const [seed, setSeed] = useState(randomSeedDefault)
  const isImage = sample.design.family === 'image'
  const active = !isImage && group === 'image' ? 'all' : group
  const scopes = (Object.keys(variation) as (keyof typeof variation)[]).filter(group => group !== 'image' || isImage)
  function randomize() {
    const value = fixed ? seed : crypto.getRandomValues(new Uint32Array(1))[0] >>> 1 || 1
    setSeed(value)
    const n = (index: number) => cellRandom(index + 1, value)
    const includes = (group: keyof typeof variation) => active === 'all' || group === active
    const base = sample.document.params
    onEdit(doc => {
      let next = doc
      if (includes('geometry')) next = { ...next, params: { ...doc.params,
        pitch: Math.round(base.pitch * (.75 + n(0) * .73) * 10) / 10,
        size: Math.round(63 + n(1) * 37), frequency: Math.round((1.4 + n(2) * 4.1) * 20) / 20,
        bend: Math.round(n(3) * 62), midpoint: Math.round(30 + n(4) * 44), stroke: Math.round(50 + n(5) * 50),
        phase: Math.round(n(6) * 360), angle: Math.round((n(7) - .5) * 35),
      } }
      if (includes('color')) {
        const [foreground, background] = palettes[Math.floor(n(8) * palettes.length)]
        next = { ...next, foreground, background, transparent: false }
      }
      if (includes('motion')) {
        const modes = Object.keys(motionNames) as Motion['kind'][]
        next = { ...next, motion: { ...doc.motion, kind: modes[Math.floor(n(9) * modes.length)],
          amplitude: Math.round(20 + n(10) * 60), phase: Math.round(n(11) * 360), seed: value } }
      }
      if (isImage && includes('image')) next = { ...next, sampling: { ...doc.sampling, seed: value,
        columns: Math.round(24 + n(12) * 85), contrast: Math.round((n(13) - .5) * 55),
        grid: n(14) < .5 ? 'grid' : 'staggered' } }
      return next
    })
  }
  return <div className="texture-randomizer">
    <div className="upload-card wave-random-options">
      <div className="wave-random-ranges" role="group" aria-label="随机参数范围">{scopes.map(scope =>
        <label key={scope}><input type="radio" name="texture-random" checked={active === scope} onChange={() => setGroup(scope)}/><span>{variation[scope]}</span></label>)}</div>
      <div className="wave-random-seed">
        <span><Check label="固定种子" value={fixed} onChange={setFixed}/></span>
        <NumberBox label="随机种子" value={seed} defaultValue={randomSeedDefault} min={1} max={2147483647} onChange={value => setSeed(Math.round(value))}/>
      </div>
    </div>
    <div className="quick-actions">
      <button type="button" className="button quiet" onClick={randomize}>随机</button>
      <button type="button" className="button quiet" disabled={!dirty} onClick={onReset}>重置</button>
    </div>
  </div>
}
