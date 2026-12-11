import type { PathNode } from './gradient-path'
import { perspectivePoint } from './perspective'
import type { Perspective } from './perspective'
import type { ImageSource } from './image-source'

export type Artboard = { width: number; height: number }
export type Point = { x: number; y: number }
export type PresetGradient = { start: Point; end: Point }
export type Region = Point & Artboard & { angle: number; scaleX: number; scaleY: number; perspective?: Perspective }
export type ResizeMode = 'range' | 'scale' | 'density'
export type Shape = 'preset' | 'circle' | 'triangle' | 'square' | 'diamond' | 'hexagon' | 'ring' | 'star' | 'cross' | 'capsule'
export type UnitShape = Exclude<Shape, 'preset'>
export type MorphStop = { at: number; shape: UnitShape }
export const morphStopLimit = 12
export const morphStopGap = .01
export const defaultMorphStops: readonly MorphStop[] = [{ at: 0, shape: 'circle' }, { at: 1, shape: 'square' }]
export type Mask = 'rectangle' | 'ellipse' | 'hexagon'

export type TextureParams = {
  pitch: number; size: number; strength: number; frequency: number; phase: number; bend: number
  midpoint: number; spread: number; stroke: number; width: number; height: number; angle: number
}

export type FieldKind = 'linear' | 'radial' | 'wave' | 'rings' | 'diamond' | 'rectangle' | 'angular' | 'spiral' | 'symmetric' | 'noise' | 'multicenter' | 'path'
export type Attribute = 'size' | 'width' | 'height' | 'density' | 'rotation' | 'morph' | 'stroke' | 'hole' | 'offsetX' | 'offsetY'
export type Blend = 'mix' | 'add' | 'multiply' | 'subtract' | 'max' | 'min'
export type Curve = 'linear' | 'smooth' | 'in' | 'out'
export type Field = {
  path?: readonly PathNode[]
  id: string; kind: FieldKind; enabled: boolean; invert: boolean; blend: Blend; curve: Curve
  start: Point; end: Point; centers: Point[]; ratio: number; frequency: number; amplitude: number; phase: number
  strength: number; bindings: { attribute: Attribute; from: number; to: number }[]
  repeat: 'clamp' | 'repeat' | 'mirror'; cycles: number; seed: number
}

export type MotionKind = 'static' | 'flow' | 'translate' | 'radial' | 'breath' | 'rows' | 'spin' | 'morph' | 'inner' | 'noise' | 'gather' | 'pointer'
export type MotionTrack = 'amplitude' | 'scale' | 'rotation' | 'hole' | 'offsetX' | 'offsetY'
export type MotionKey = { id: string; track: MotionTrack; at: number; value: number }
export type Motion = {
  kind: MotionKind; duration: number; speed: number; delay: number; amplitude: number; wavelength: number
  angle: number; phase: number; curve: Curve; loop: 'repeat' | 'alternate' | 'once'
  keyframes: MotionKey[]
  fps: number
  seed: number
}

export type TextureDesign =
  | { family: 'dots'; form: 'trellis' | 'ribbons' | 'ripples' }
  | { family: 'triangles'; form: 'rise' | 'pinch' | 'opposed' }
  | { family: 'fusion'; form: 'honeycomb' | 'weave' | 'cubes' | 'facets' }
  | { family: 'compound'; form: 'sweep' | 'chevron' | 'counterphase' | 'morph' }
  | { family: 'image' }

export type SamplingMode = 'color' | 'halftone' | 'colored' | 'density' | 'edge' | 'orientation' | 'alpha' | 'hole'
export type ImageSettings = {
  mode: SamplingMode; grid: 'grid' | 'staggered'; columns: number; rows: number; autoRows: boolean
  fit: 'contain' | 'cover' | 'stretch'; zoom: number; x: number; y: number
  brightness: number; contrast: number; saturation: number; gamma: number; threshold: number
  blur: number; edge: number; invert: boolean; seed: number
}
export type ImageView = 'matrix' | 'original' | 'split'
export const defaultImageSettings: ImageSettings = {
  mode: 'color', grid: 'grid', columns: 64, rows: 48, autoRows: true, fit: 'contain', zoom: 100, x: 0, y: 0,
  brightness: 0, contrast: 0, saturation: 100, gamma: 1, threshold: 0, blur: 0, edge: 100, invert: false, seed: 42,
}
export const samplingNames: Record<SamplingMode, string> = {
  color: '原色像素', halftone: '黑白半色调', colored: '彩色半色调', density: '亮度转密度',
  edge: '轮廓提取', orientation: '方向笔触', alpha: '透明度转形状', hole: '亮度转镂空',
}
export const trackControls: Record<MotionTrack, { label: string; min: number; max: number; initial: number; unit: string }> = {
  amplitude: { label: '运动振幅', min: 0, max: 150, initial: 100, unit: '%' },
  scale: { label: '单元缩放', min: 0, max: 200, initial: 100, unit: '%' },
  rotation: { label: '单元旋转', min: -180, max: 180, initial: 0, unit: '°' },
  hole: { label: '镂空比例', min: 0, max: 100, initial: 0, unit: '%' },
  offsetX: { label: '横向位移', min: -50, max: 50, initial: 0, unit: '%' },
  offsetY: { label: '纵向位移', min: -50, max: 50, initial: 0, unit: '%' },
}

export type TextureDocument = {
  board: Artboard
  params: TextureParams
  shape: Shape
  morphStops?: readonly MorphStop[]
  mask: Mask
  invertMask: boolean
  feather: number
  maskInset: number
  region: Region
  foreground: string
  background: string
  transparent: boolean
  seamless: boolean
  opacity: number
  hole: number
  image?: ImageSource
  sampling: ImageSettings
  fields: Field[]
  presetGradient?: PresetGradient
  presetGradientDisabled?: boolean
  motion: Motion
}

export const defaultBoard = { width: 600, height: 900 }
export const defaultParams: TextureParams = {
  pitch: 35, size: 92, strength: 100, frequency: 3, phase: 0, bend: 32, midpoint: 54, spread: 75, stroke: 96,
  width: 100, height: 100, angle: 0,
}

export const fitRegion = (board: Artboard): Region => ({
  x: board.width / 2, y: board.height / 2, ...board, angle: 0, scaleX: 1, scaleY: 1,
})

export const makeDocument = (board: Artboard, params: Partial<TextureParams>, foreground: string, background: string, kind: MotionKind): TextureDocument => ({
  board, params: { ...defaultParams, ...params },
  shape: 'preset', mask: 'rectangle', invertMask: false, feather: 0, maskInset: 0,
  region: fitRegion(board), foreground, background, transparent: false, seamless: false, opacity: 100, hole: 0, sampling: { ...defaultImageSettings }, fields: [],
  motion: { kind, duration: 4, fps: 30, speed: 1, delay: 0, amplitude: 62, wavelength: 1, angle: 0, phase: 0, curve: 'linear', loop: 'repeat', keyframes: [], seed: 1 },
})

export function resizeBoard(doc: TextureDocument, board: Artboard): TextureDocument {
  if (board.width === doc.board.width && board.height === doc.board.height) return doc
  const x = board.width / doc.board.width, y = board.height / doc.board.height
  const r = doc.region
  return { ...doc, board, region: { ...r, x: r.x * x, y: r.y * y, width: Math.max(40, r.width * x), height: Math.max(40, r.height * y) } }
}

export const fieldNames: Record<FieldKind, string> = {
  linear: '线性', radial: '径向 / 椭圆', wave: '正弦波', rings: '同心环',
  diamond: '菱形', rectangle: '矩形', angular: '角度', spiral: '螺旋',
  symmetric: '轴对称', noise: '噪声', multicenter: '多中心', path: '贝塞尔路径',
}
export const attributeNames: Record<Attribute, string> = {
  size: '大小', width: '宽度', height: '高度', density: '密度', rotation: '旋转',
  morph: '形态渐变', stroke: '线条粗细', hole: '镂空比例', offsetX: '横向偏移', offsetY: '纵向偏移',
}
export const blendNames: Record<Blend, string> = {
  mix: '插值', add: '相加', multiply: '相乘', subtract: '相减', max: '最大值', min: '最小值',
}
export const curveNames: Record<Curve, string> = { linear: '线性', smooth: '平滑', in: '渐快', out: '渐慢' }
export const motionNames: Record<MotionKind, string> = {
  static: '仅关键帧', flow: '波浪流动', translate: '渐变场平移', radial: '径向扩散', breath: '呼吸缩放', rows: '逐行传播',
  spin: '旋转传播', morph: '形态循环', inner: '内外形交替', noise: '噪声流动', gather: '聚集与消散', pointer: '指针响应',
}
export const shapeNames: Record<Shape, string> = {
  preset: '预设图形', circle: '圆', triangle: '三角形', square: '方形', diamond: '菱形', hexagon: '六边形', ring: '圆环',
  star: '四角星', cross: '十字', capsule: '胶囊',
}
const { preset: _preset, ...unitShapeNames } = shapeNames
export { unitShapeNames }

export function fieldDefaults(kind: FieldKind): Omit<Field, 'id'> {
  return {
    kind, enabled: true, invert: false, blend: 'mix', curve: 'smooth',
    start: kind === 'linear' || kind === 'wave' || kind === 'path' ? { x: .2, y: .5 } : { x: .5, y: .5 },
    end: { x: .8, y: .5 }, centers: [{ x: .32, y: .36 }, { x: .67, y: .65 }],
    ratio: 1, frequency: 2, amplitude: 25, phase: 0, strength: 100, repeat: 'clamp', cycles: 1, seed: 1,
    bindings: [{ attribute: 'size', from: 25, to: 100 }],
  }
}

export function newField(kind: FieldKind): Field {
  return { ...fieldDefaults(kind), id: crypto.randomUUID() }
}

export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n))
export function morphStopBounds(stops: readonly MorphStop[], index: number) {
  return [index === 0 ? 0 : stops[index - 1].at + morphStopGap, index === stops.length - 1 ? 1 : stops[index + 1].at - morphStopGap] as const
}

export function updateMorphStop(stops: readonly MorphStop[], index: number, patch: Partial<MorphStop>) {
  const [min, max] = morphStopBounds(stops, index)
  return stops.map((stop, i) => i === index ? { ...stop, ...patch, at: clamp(patch.at ?? stop.at, min, max) } : stop)
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const radians = (degrees: number) => degrees * Math.PI / 180
export const period = Math.PI * 2
export const wrap = (n: number) => n - Math.floor(n)
export const cos01 = (t: number) => .5 + .5 * Math.cos(period * t)
export const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export function ease(t: number, curve: Curve) {
  if (curve === 'smooth') return smooth(0, 1, t)
  if (curve === 'in') return t * t
  if (curve === 'out') return 1 - (1 - t) ** 2
  return t
}

export function localToBoard(point: Point, region: Region): Point {
  const p = perspectivePoint(point, region.perspective)
  const a = radians(region.angle)
  const x = (p.x - .5) * region.width
  const y = (p.y - .5) * region.height
  return { x: region.x + x * Math.cos(a) - y * Math.sin(a), y: region.y + x * Math.sin(a) + y * Math.cos(a) }
}

export function boardToLocal(p: Point, region: Region, project = true): Point {
  const a = radians(-region.angle)
  const x = p.x - region.x
  const y = p.y - region.y
  const local = { x: .5 + (x * Math.cos(a) - y * Math.sin(a)) / region.width, y: .5 + (x * Math.sin(a) + y * Math.cos(a)) / region.height }
  return project ? perspectivePoint(local, region.perspective, true) : local
}
