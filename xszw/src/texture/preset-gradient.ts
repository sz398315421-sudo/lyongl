import type { Field, Point, PresetGradient, TextureDesign, TextureDocument } from './model'

export const presetFieldId = 'preset-gradient'

export function defaultPresetGradient(design: TextureDesign): PresetGradient {
  if (design.family === 'dots' && design.form === 'ripples') return { start: { x: .43, y: .52 }, end: { x: .77, y: .52 } }
  if (design.family === 'fusion') return { start: { x: .8, y: .28 }, end: { x: .2, y: .72 } }
  return { start: { x: .5, y: .08 }, end: { x: .5, y: .92 } }
}

export const hasPresetGradient = (design: TextureDesign) => design.family !== 'image' && !(design.family === 'compound' && design.form === 'morph')

export function presetField(design: TextureDesign, doc: TextureDocument): Field | undefined {
  if (!hasPresetGradient(design) || doc.presetGradientDisabled) return
  return {
    id: presetFieldId, kind: design.family !== 'dots' ? 'linear' : design.form === 'ripples' ? 'rings' : 'wave',
    ...(doc.presetGradient ?? defaultPresetGradient(design)),
    enabled: true, invert: false, blend: 'mix', curve: 'linear', centers: [], ratio: 1,
    frequency: doc.params.frequency, amplitude: doc.params.bend, phase: doc.params.phase,
    strength: 100, bindings: [], repeat: 'clamp', cycles: 1, seed: 1,
  }
}

// Re-express each sample in the preset's original coordinate system.
export function presetMap(design: TextureDesign, doc: TextureDocument, reverse = false) {
  const base = defaultPresetGradient(design), edited = doc.presetGradient
  if (!edited || (edited.start.x === base.start.x && edited.start.y === base.start.y
    && edited.end.x === base.end.x && edited.end.y === base.end.y)) return undefined
  const [from, to] = reverse ? [base, edited] : [edited, base]
  const aspect = doc.region.width / doc.region.height
  const dx = (from.end.x - from.start.x) * aspect, dy = from.end.y - from.start.y
  const tx = (to.end.x - to.start.x) * aspect, ty = to.end.y - to.start.y
  const length = dx * dx + dy * dy
  if (length < .000025 || tx * tx + ty * ty < .000025) return undefined
  const a = (dx * tx + dy * ty) / length, b = (dx * ty - dy * tx) / length
  return (x: number, y: number): Point => ({
    x: to.start.x + (a * (x - from.start.x) * aspect - b * (y - from.start.y)) / aspect,
    y: to.start.y + b * (x - from.start.x) * aspect + a * (y - from.start.y),
  })
}
