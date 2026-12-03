import type { FieldSettings } from './fields'

export const families = ['Geometry', 'Line', 'Color', 'Glow', 'Distortion', 'Animation'] as const
export type Family = typeof families[number]
export const curveNames = { amplitude: '振幅', center: '中心轴', upper: '上边界', lower: '下边界', brightness: '亮度', density: '密度' } as const
export type CurveId = keyof typeof curveNames
export type Point = { x: number; y: number; linear?: boolean; in?: [number, number]; out?: [number, number] }
export type Curves = Record<CurveId, Point[]>

type Spec = [label: string, value: number, min: number, max: number, step: number, unit?: string]
export const controls = {
  width: ['音波宽度', 92, 10, 100, 1, '%'], height: ['音波高度', 63, 5, 100, 1, '%'],
  amplitude: ['振幅', 76, 0, 150, 1, '%'], frequency: ['空间频率', 2.8, .2, 12, .1, '×'],
  peaks: ['波峰细节', 4, 0, 12, 1], phase: ['相位', 0, -360, 360, 1, '°'],
  axis: ['轴线偏移', 0, -50, 50, 1, '%'], rotation: ['旋转', 0, -180, 180, 1, '°'],
  asymmetry: ['左右不对称', 15, -100, 100, 1, '%'], vertical: ['上下不对称', 16, -100, 100, 1, '%'],
  jitter: ['随机波动', 12, 0, 100, 1, '%'], smoothness: ['平滑度', 60, 0, 100, 1, '%'],
  count: ['线条数量', 230, 10, 500, 1], thickness: ['线条粗细', 2, .1, 20, .1, '像素'],
  spacing: ['线条间距', 7, .2, 40, .1, '像素'], lengthRandom: ['长度随机性', 9, 0, 100, 1, '%'],
  tilt: ['线条倾斜', 0, -60, 60, 1, '°'], bend: ['线条曲率', 7, -100, 100, 1, '%'],
  opacity: ['线条不透明度', 90, 0, 100, 1, '%'], taper: ['粗细渐变', 25, 0, 100, 1, '%'],
  fadeTop: ['顶部渐隐', 75, 0, 100, 1, '%'], fadeBottom: ['底部渐隐', 79, 0, 100, 1, '%'],
  particleSize: ['粒子大小', 2, .2, 10, .1, '像素'], particleDensity: ['粒子密度', 22, 3, 64, 1],
  spread: ['粒子扩散', 3, 0, 40, 1, '像素'],
  bloom: ['辉光强度', 72, 0, 150, 1, '%'], threshold: ['辉光阈值', 16, 0, 95, 1, '%'],
  radius: ['辉光半径', 11, 1, 50, 1, '像素'], halo: ['光晕扩散', 34, 3, 110, 1, '像素'],
  core: ['核心亮度', 91, 0, 150, 1, '%'], blur: ['模糊半径', 2, 0, 20, .1, '像素'],
  exposure: ['曝光', 0, -2, 2, .1, 'EV'], contrast: ['对比度', 100, 25, 200, 1, '%'],
  glowOpacity: ['光效不透明度', 82, 0, 100, 1, '%'], soften: ['边缘柔化', 50, 0, 100, 1, '%'],
  energy: ['能量聚集', 22, 0, 100, 1, '%'],
  twist: ['波形扭曲', 0, -100, 100, 1, '%'], perspective: ['透视压缩', 0, -100, 100, 1, '%'],
  radial: ['径向扩散', 0, -100, 100, 1, '%'], noise: ['空间噪声', 6, 0, 100, 1, '%'],
  stretch: ['局部拉伸', 0, -100, 100, 1, '%'], distribution: ['密度偏移', 0, -100, 100, 1, '%'],
  depth: ['层间偏移', 0, -100, 100, 1, '%'],
  speed: ['每轮循环次数', 1, 1, 8, 1], motion: ['振幅变化', 23, 0, 100, 1, '%'],
  phaseMotion: ['相位变化', 65, 0, 100, 1, '%'], lightMotion: ['亮度变化', 25, 0, 100, 1, '%'],
  organic: ['随机律动幅度', 18, 0, 100, 1, '%'],
} satisfies Record<string, Spec>

export type Numeric = keyof typeof controls
export const sets: Record<string, Numeric[]> = {
  Geometry: ['width', 'height', 'amplitude', 'frequency', 'peaks', 'phase', 'axis', 'rotation', 'asymmetry', 'vertical', 'jitter', 'smoothness'],
  Line: ['count', 'thickness', 'spacing', 'lengthRandom', 'tilt', 'bend', 'opacity', 'taper', 'fadeTop', 'fadeBottom', 'particleSize', 'particleDensity', 'spread'],
  Glow: ['bloom', 'threshold', 'radius', 'halo', 'core', 'blur', 'exposure', 'contrast', 'glowOpacity', 'soften', 'energy'],
  Distortion: ['twist', 'perspective', 'radial', 'noise', 'stretch', 'distribution', 'depth'],
  Animation: ['speed', 'motion', 'phaseMotion', 'lightMotion', 'organic'],
}
export const functions = ['Sine', 'Cosine', 'Multi sine', 'Gaussian', 'Exponential decay', 'Noise', 'FBM', 'Custom Bézier'] as const
export const modes = ['Straight', 'Arc', 'Dash', 'Dot', 'Particle'] as const
export const motions = ['Static', 'Breathing', 'Flow', 'Traveling wave', 'Organic motion', 'Pulse', 'Reveal', 'Converge', 'Dissolve'] as const
export const blends = ['Normal', 'Add', 'Screen', 'Multiply'] as const
export const mappings = ['Horizontal', 'Vertical', 'Radial', 'Height', 'Brightness'] as const
export const colorModes = ['Solid', 'Two colors', 'Multi stop', 'Analogous'] as const
export const easings = ['Linear', 'Smooth', 'Ease in / out'] as const

export type Stop = { position: number; color: string; alpha: number }
export type Params = Record<Numeric, number> & {
  field?: FieldSettings;
  seed: number; wave: typeof functions[number]; lineMode: typeof modes[number]; layout: 'Fit width' | 'Fixed spacing';
  symmetric: boolean; mapping: typeof mappings[number]; colorMode: typeof colorModes[number]; stops: Stop[];
  coreColor: string; bodyColor: string; edgeColor: string; haloColor: string; paletteMain?: string;
  animation: typeof motions[number]; direction: 'Forward' | 'Reverse'; easing: typeof easings[number]
}
export type Keyframe = { time: number; parameter: Numeric; value: number }
export type Layer = {
  id: string; name: string; preset: string; visible: boolean; locked: boolean; blend: typeof blends[number];
  params: Params; curves: Curves; keyframes: Keyframe[];
}
export type Project = {
  version: 1; name: string; preset: string; width: number; height: number; background: string; transparent: boolean;
  duration: number; fps: number; layers: Layer[]; selected: string;
}
export const sizes = [[1920,1080],[2560,1440],[3840,2160],[1920,480],[1920,720],[1080,1920],[1080,1080]] as const
export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const hexValid = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
export const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
export const hash = (index: number, seed: number) => {
  let n = Math.imul(index | 0, 1597334677) ^ Math.imul(seed | 0, 747796405)
  n = Math.imul(n ^ (n >>> 16), 2246822519)
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296
}
export const baseParams: Params = {
  ...Object.fromEntries(Object.entries(controls).map(([key, spec]) => [key, spec[1]])) as Record<Numeric, number>,
  seed: 42, wave: 'Multi sine', lineMode: 'Straight', layout: 'Fit width', symmetric: false,
  mapping: 'Horizontal', colorMode: 'Multi stop',
  stops: [{ position: 0, color: '#1344a5', alpha: 1 }, { position: .52, color: '#3982ff', alpha: 1 }, { position: 1, color: '#4970f3', alpha: 1 }],
  coreColor: '#9bddff', bodyColor: '#367aff', edgeColor: '#193f9d', haloColor: '#174eff',
  animation: 'Flow', direction: 'Forward', easing: 'Linear',
}
export function baseCurves(): Curves {
  const points = (values: number[][]) => values.map(([x, y]) => ({x, y}))
  return {
    amplitude: points([[0,.065],[.13,.48],[.29,.31],[.47,.85],[.65,.45],[.8,.66],[1,.07]]),
    center: points([[0,.49],[.19,.46],[.36,.54],[.55,.46],[.76,.52],[1,.48]]),
    upper: points([[0,.48],[.26,.62],[.56,.71],[.8,.56],[1,.47]]),
    lower: points([[0,.57],[.23,.55],[.52,.64],[.77,.73],[1,.53]]),
    brightness: points([[0,.24],[.23,.69],[.53,.94],[.76,.82],[1,.32]]),
    density: points([[0,.5],[.33,.5],[.67,.5],[1,.5]]),
  }
}
export const id = () => crypto.randomUUID()
export const normalizeNumber = (key: Numeric, value: number) => {
  const [,fallback,min,max,step] = controls[key]
  return Number((Math.round(clamp(Number.isFinite(value) ? value : fallback, min, max) / step) * step).toFixed(3))
}
