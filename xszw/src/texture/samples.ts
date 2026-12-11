import { activeMorphShapes } from './field'
import { defaultBoard, defaultMorphStops, fieldDefaults, makeDocument } from './model'
import type { Artboard, MotionKind, TextureDesign, TextureDocument, TextureParams } from './model'

type Family = TextureDesign['family']
export type TextureSample = {
  id: string; title: string; description: string; design: TextureDesign; board: Artboard; document: TextureDocument
}

export const groups = [
  { id: 'dots', title: '周期波浪点阵', tab: '波浪点阵', note: '交错圆点沿周期场形成菱形起伏。' },
  { id: 'triangles', title: '纵向三角渐变', tab: '三角渐变', note: '白底黑色等边三角沿纵轴递增，保留几何接缝。' },
  { id: 'compound', title: '复合渐变', tab: '复合渐变', note: '用多个场分别控制单元的尺寸、排列或轮廓。' },
  { id: 'fusion', title: '几何结构融合', tab: '结构融合', note: '实心单元沿斜向接合，保留连续的负空间。' },
  { id: 'image', title: '图片矩阵', tab: '图片矩阵', note: '将图片采样为可编辑的矩阵单元。' },
] as const

function sample(id: string, title: string, description: string, design: TextureDesign, params: Partial<TextureParams>, motion: MotionKind = 'flow'): TextureSample {
  const board = design.family === 'dots' ? { width: 450, height: 900 }
    : design.family === 'compound' ? { width: 728, height: 900 }
      : design.family === 'fusion' ? { width: 740, height: 900 } : defaultBoard
  const foreground = design.family === 'dots' ? '#ffffff' : '#000000'
  const background = design.family === 'dots' ? '#050505' : design.family === 'fusion' ? '#95c942' : '#ffffff'
  const document = makeDocument(board, params, foreground, background, motion)
  if (design.family === 'triangles') document.motion.angle = 90
  return { id, title, description, design, board, document }
}

const shapeWave = sample('compound-shape-wave', '圆方渐变', '横向从圆形过渡到方形，纵向波纹独立改变单元尺寸。',
  { family: 'compound', form: 'morph' }, { pitch: 43, size: 94 })
shapeWave.document.morphStops = defaultMorphStops
shapeWave.document.fields = [
  { ...fieldDefaults('wave'), id: 'size-wave', start: { x: .5, y: 0 }, end: { x: .5, y: 1 },
    amplitude: 0, frequency: 2.5, bindings: [{ attribute: 'size', from: 38, to: 100 }] },
  { ...fieldDefaults('linear'), id: 'shape-ramp', bindings: [{ attribute: 'morph', from: 0, to: 100 }] },
]

export const textureSamples = [
  sample('diamond-wave', '菱形周期波', '半格交错的白点沿两组斜向波峰起伏，每个圆点有独立直径。',
    { family: 'dots', form: 'trellis' }, { pitch: 20.5, size: 90, frequency: 4, bend: 17, phase: 0 }),
  sample('sine-ribbons', '正弦波带', '周期波峰横贯画幅，白色圆点沿正弦曲线扩张。',
    { family: 'dots', form: 'ribbons' }, { pitch: 19, size: 95, frequency: 4.3, bend: 45, phase: 75 }),
  sample('elliptic-ripples', '椭圆涟漪', '从偏心的位置向外扩散，圆点直径沿椭圆距离循环。',
    { family: 'dots', form: 'ripples' }, { pitch: 18, size: 94, frequency: 4.35, bend: 25, phase: 50 }, 'radial'),

  sample('vertical-rise', '单向渐显', '左右交替的三角全程共用一套密铺坐标，从上到下放大。',
    { family: 'triangles', form: 'rise' }, { pitch: 43, size: 89 }, 'rows'),
  sample('vertical-pinch', '双向收束', '上下两缘向中轴缩小，在中线留出贯穿的负空间。',
    { family: 'triangles', form: 'pinch' }, { pitch: 49, size: 94 }, 'breath'),
  sample('vertical-opposed', '反向交错', '相邻朝向沿相反方向缩放，在中段交换主次。',
    { family: 'triangles', form: 'opposed' }, { pitch: 47, size: 94 }, 'spin'),

  shapeWave,
  sample('compound-sweep', '窄幅周期衰减', '以固定左边界收束，纵向周期让黑三角向右时宽时窄。',
    { family: 'compound', form: 'sweep' }, { pitch: 45.5, size: 94, strength: 38, frequency: 1.53, bend: 44, phase: 285 }),
  sample('compound-chevron', '折线回波', '横向衰减叠加纵向波，三角波带在折角处改变走向。',
    { family: 'compound', form: 'chevron' }, { pitch: 34, size: 97, strength: 54, frequency: 2.6, bend: 80, phase: 25 }),
  sample('compound-counterphase', '双向错峰', '左右波峰错开半周期，向画幅中心同时衰减。',
    { family: 'compound', form: 'counterphase' }, { pitch: 37, size: 98, strength: 46, frequency: 2.8, bend: 33, phase: 50 }),

  sample('y-honeycomb', '三叉汇流', '交替朝向的 Y 形加粗并沿共用边延伸，在左下接合。',
    { family: 'fusion', form: 'honeycomb' }, { pitch: 36, midpoint: 51, spread: 94, stroke: 98 }, 'translate'),
  sample('x-weave', '交叉合拢', '由尖角 X 形逐渐伸展成菱形单元，留下斜向窄缝。',
    { family: 'fusion', form: 'weave' }, { pitch: 79, midpoint: 56, spread: 89, stroke: 98 }, 'morph'),
  sample('isometric-cubes', '立方拼接', '三个等轴测面逐渐接合，保留围成立方体的细缝。',
    { family: 'fusion', form: 'cubes' }, { pitch: 34, midpoint: 51, spread: 90, stroke: 97 }, 'translate'),
  sample('hex-facets', '六边编织', '三个交替朝向的菱形向晶格边伸展，组成六边单元。',
    { family: 'fusion', form: 'facets' }, { pitch: 31, midpoint: 50, spread: 99, stroke: 95 }, 'gather'),
]

export const imageSample: TextureSample = {
  id: 'image-matrix',
  title: '图片矩阵',
  description: '由图片颜色与亮度生成可编辑矩阵。',
  design: { family: 'image' },
  board: { width: 960, height: 720 },
  document: makeDocument({ width: 960, height: 720 }, { size: 96 }, '#1b1b1b', '#ffffff', 'flow'),
}

export type Control = { key: keyof TextureParams; label: string; min: number; max: number; step?: number; unit?: string }

const size: Control = { key: 'size', label: '单元尺寸', min: 10, max: 100, unit: '%' }
const strength: Control = { key: 'strength', label: '渐变强度', min: 0, max: 100, unit: '%' }
const frequency: Control = { key: 'frequency', label: '周期频率', min: .5, max: 8, step: .05 }
const phase: Control = { key: 'phase', label: '相位', min: 0, max: 360, unit: '°' }
const angle: Control = { key: 'angle', label: '单元旋转', min: -180, max: 180, unit: '°' }
const proportions: Control[] = [
  { key: 'width', label: '单元宽度', min: 10, max: 180, unit: '%' },
  { key: 'height', label: '单元高度', min: 10, max: 180, unit: '%' },
  angle,
]

export const minPitch = 12
export const maxPitch = 140
export function controlsFor(design: TextureDesign, doc: TextureDocument): Control[] {
  const pitch: Control = { key: 'pitch', label: design.family === 'dots' ? '点阵间距' : '晶格边长', min: minPitch, max: maxPitch, step: .1, unit: ' px' }
  switch (design.family) {
    case 'image': return [size, ...proportions]
    case 'dots': return [pitch, size, frequency, {
      key: 'bend', label: design.form === 'ripples' ? '纵向压缩' : '波形幅度', min: 0, max: 95, unit: '%',
    }, phase, ...proportions]
    case 'triangles': return [pitch, size, strength, ...proportions]
    case 'compound': return design.form === 'morph' ? [pitch, size, ...proportions] : [pitch, size, { ...strength, label: '横向衰减' }, frequency,
      { key: 'bend', label: '波带偏折', min: 0, max: 90, unit: '%' }, phase, ...proportions]
    case 'fusion': return doc.shape === 'preset' && !activeMorphShapes(doc) ? [pitch, {
      key: 'stroke', label: '接合粗细', min: 10, max: 100, unit: '%',
    }, { key: 'midpoint', label: '过渡中心', min: 15, max: 85, unit: '%' },
    { key: 'spread', label: '融合过渡范围', min: 12, max: 100, unit: '%' }, angle] : [pitch, size, ...proportions]
  }
}
