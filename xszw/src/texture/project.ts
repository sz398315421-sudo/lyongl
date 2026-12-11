import { validPerspective } from './perspective'
import type { Perspective, Quad } from './perspective'
import { pathNodeLimit } from './gradient-path'
import { loadImageSource } from './image-source'
import {
  attributeNames, blendNames, clamp, curveNames, defaultMorphStops, fieldNames, fitRegion, morphStopGap, morphStopLimit, motionNames, samplingNames, shapeNames, trackControls, unitShapeNames,
} from './model'
import type { Field, Motion, MotionTrack, TextureDocument } from './model'
import { imageSample, textureSamples } from './samples'
import type { TextureSample } from './samples'

type EmbeddedImage = { name: string; width: number; height: number; data: string }
export type TextureProject = {
  type: 'pixel-creation-texture'; version: 1; preset: string
  document: Omit<TextureDocument, 'image'>
  image?: EmbeddedImage
}

const invalid = () => new Error('请选择有效的纹理项目 JSON 文件。')
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const number = (value: unknown, fallback: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? clamp(value, min, max) : fallback
const integer = (value: unknown, fallback: number, min: number, max: number) => Math.round(number(value, fallback, min, max))
const boolean = (value: unknown, fallback: boolean) => typeof value === 'boolean' ? value : fallback
const color = (value: unknown, fallback: string) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
const choice = <T extends string>(value: unknown, choices: readonly T[], fallback: T): T => choices.find(item => item === value) ?? fallback
const keys = <T extends string>(map: Record<T, unknown>) => Object.keys(map) as T[]
const seed = (value: unknown, fallback: number) => integer(value, fallback, 1, 2147483647)
const parameterBounds = {
  pitch: [12, 140], size: [10, 100], strength: [0, 100], frequency: [.5, 8], phase: [0, 360], bend: [0, 95],
  midpoint: [15, 85], spread: [12, 100], stroke: [10, 100], width: [10, 180], height: [10, 180], angle: [-180, 180],
} as const

function point(value: unknown, x = .5, y = .5) {
  const p = record(value)
  return { x: number(p.x, x, -.5, 1.5), y: number(p.y, y, -.5, 1.5) }
}

function readPerspective(value: unknown): Perspective | undefined {
  const data = record(value)
  if (!Array.isArray(data.corners) || data.corners.length !== 4) return
  const [a, b, c, d] = data.corners.map(corner => point(corner))
  const corners: Quad = [a, b, c, d]
  if (validPerspective(corners)) return { enabled: data.enabled === true, corners }
}

function readFields(value: unknown): Field[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 12).flatMap(item => {
    const f = record(item)
    if (!keys(fieldNames).some(kind => kind === f.kind)) return []
    const centers = Array.isArray(f.centers) && f.centers.length ? f.centers.slice(0, 12).map(p => point(p)) : [point(undefined)]
    const bindings: Field['bindings'] = []
    if (Array.isArray(f.bindings)) {
      for (const item of f.bindings.slice(0, keys(attributeNames).length)) {
        const b = record(item)
        const attribute = keys(attributeNames).find(key => key === b.attribute)
        if (!attribute || bindings.some(b => b.attribute === attribute)) continue
        const [min, max] = attribute === 'rotation' ? [-180, 180]
          : attribute === 'offsetX' || attribute === 'offsetY' ? [-100, 100]
            : attribute === 'hole' || attribute === 'morph' ? [0, 100] : [0, 250]
        bindings.push({ attribute, from: number(b.from, 0, min, max), to: number(b.to, 100, min, max) })
      }
    }
    const path = Array.isArray(f.path) ? f.path.slice(0, pathNodeLimit).map(value => {
      const node = record(value)
      return { point: point(node.point), incoming: node.incoming ? point(node.incoming) : undefined, outgoing: node.outgoing ? point(node.outgoing) : undefined }
    }) : []
    const nodes = path.length >= 2 ? path : undefined
    return [{
      path: nodes,
      id: crypto.randomUUID(), kind: choice(f.kind, keys(fieldNames), 'linear'), enabled: boolean(f.enabled, true), invert: boolean(f.invert, false),
      blend: choice(f.blend, keys(blendNames), 'mix'), curve: choice(f.curve, keys(curveNames), 'smooth'),
      start: nodes?.[0].point ?? point(f.start), end: nodes?.at(-1)?.point ?? point(f.end, .8), centers, bindings,
      ratio: number(f.ratio, 1, .15, 4), frequency: number(f.frequency, 2, .25, 10),
      amplitude: number(f.amplitude, 25, 0, 95), phase: number(f.phase, 0, 0, 360),
      strength: number(f.strength, 100, 0, 100), repeat: choice(f.repeat, ['clamp', 'repeat', 'mirror'], 'clamp'),
      cycles: integer(f.cycles, 1, 1, 12), seed: seed(f.seed, 1),
    }]
  })
}

function readMotion(value: unknown, base: Motion): Motion {
  const m = record(value)
  const duration = number(m.duration, base.duration, .5, 120)
  const keyframes: Motion['keyframes'] = []
  if (Array.isArray(m.keyframes)) {
    for (const item of m.keyframes.slice(0, 96)) {
      const key = record(item)
      const track: MotionTrack | undefined = keys(trackControls).find(track => track === key.track)
      if (!track || typeof key.at !== 'number' || !Number.isFinite(key.at) || key.at < 0 || key.at >= 1) continue
      const at = key.at
      if (keyframes.some(frame => frame.track === track && Math.abs(frame.at - at) < 1e-6)) continue
      const spec = trackControls[track]
      keyframes.push({ id: crypto.randomUUID(), track, at, value: number(key.value, spec.initial, spec.min, spec.max) })
    }
  }
  return {
    kind: choice(m.kind, keys(motionNames), base.kind), loop: choice(m.loop, ['repeat', 'alternate', 'once'], base.loop),
    curve: choice(m.curve, keys(curveNames), base.curve), duration, fps: integer(m.fps, base.fps, 1, 120), keyframes,
    speed: number(m.speed, base.speed, .25, 3), delay: number(m.delay, base.delay, 0, duration - .1),
    amplitude: number(m.amplitude, base.amplitude, 0, 100), wavelength: number(m.wavelength, base.wavelength, .25, 3),
    angle: number(m.angle, base.angle, 0, 360), phase: number(m.phase, base.phase, 0, 360), seed: seed(m.seed, base.seed),
  }
}

export function makeTextureProject(sample: TextureSample, doc: TextureDocument): TextureProject {
  const { image, ...document } = doc
  return {
    type: 'pixel-creation-texture', version: 1, preset: sample.id, document,
    ...(image ? { image: { name: image.name, width: image.width, height: image.height, data: image.surface.toDataURL('image/png') } } : {}),
  }
}

export async function readTextureProject(value: unknown): Promise<{ sample: TextureSample; doc: TextureDocument }> {
  const root = record(value)
  const sample = [...textureSamples, imageSample].find(item => item.id === root.preset)
  if (root.type !== 'pixel-creation-texture' || root.version !== 1 || !root.document || !sample) throw invalid()
  const d = record(root.document)
  const base = sample.document
  const b = record(d.board), r = record(d.region), p = record(d.params), s = record(d.sampling)
  const board = { width: integer(b.width, base.board.width, 64, 8192), height: integer(b.height, base.board.height, 64, 8192) }
  const fit = fitRegion(board)
  const shape = choice(d.shape, keys(shapeNames), base.shape)
  const params = { ...base.params }
  for (const key of keys(parameterBounds)) {
    const [min, max] = parameterBounds[key]
    params[key] = number(p[key], params[key], min, max)
  }
  const doc: TextureDocument = {
    board, params, shape, fields: readFields(d.fields), motion: readMotion(d.motion, base.motion),
    foreground: color(d.foreground, base.foreground), background: color(d.background, base.background),
    opacity: number(d.opacity, base.opacity, 0, 100), hole: number(d.hole, base.hole, 0, 100),
    transparent: boolean(d.transparent, base.transparent), seamless: boolean(d.seamless, base.seamless), invertMask: boolean(d.invertMask, base.invertMask),
    mask: choice(d.mask, ['rectangle', 'ellipse', 'hexagon'], base.mask),
    feather: number(d.feather, base.feather, 0, 60), maskInset: number(d.maskInset, base.maskInset, -40, 120),
    region: {
      x: number(r.x, fit.x, -board.width * 2, board.width * 3), y: number(r.y, fit.y, -board.height * 2, board.height * 3),
      width: number(r.width, fit.width, 40, board.width * 2), height: number(r.height, fit.height, 40, board.height * 2),
      perspective: readPerspective(r.perspective),
      angle: number(r.angle, fit.angle, -180, 180), scaleX: number(r.scaleX, 1, .12, 8), scaleY: number(r.scaleY, 1, .12, 8),
    },
    sampling: {
      ...base.sampling, mode: choice(s.mode, keys(samplingNames), base.sampling.mode),
      grid: choice(s.grid, ['grid', 'staggered'], 'grid'), fit: choice(s.fit, ['contain', 'cover', 'stretch'], 'contain'),
      columns: integer(s.columns, 64, 4, 200), rows: integer(s.rows, 48, 4, 200), autoRows: boolean(s.autoRows, true),
      zoom: number(s.zoom, 100, 25, 300), x: number(s.x, 0, -100, 100), y: number(s.y, 0, -100, 100),
      brightness: number(s.brightness, 0, -60, 60), contrast: number(s.contrast, 0, -80, 80),
      saturation: number(s.saturation, 100, 0, 180), gamma: number(s.gamma, 1, .2, 3), threshold: number(s.threshold, 0, 0, 95),
      blur: number(s.blur, 0, 0, 30), edge: number(s.edge, 100, 1, 300), invert: boolean(s.invert, false), seed: seed(s.seed, 42),
    },
  }
  if (Array.isArray(d.morphStops) && d.morphStops.length >= 2) {
    const stops = d.morphStops.slice(0, morphStopLimit).map((value, index, list) => {
      const stop = record(value)
      return { shape: choice(stop.shape, keys(unitShapeNames), 'circle'), at: number(stop.at, index / (list.length - 1), 0, 1) }
    }).sort((a, b) => a.at - b.at)
    let next = 0
    doc.morphStops = stops.map((stop, index) => {
      const at = clamp(stop.at, next, 1 - (stops.length - 1 - index) * morphStopGap)
      next = at + morphStopGap
      return { ...stop, at }
    })
  } else if (d.morphShapes) {
    const shapes = record(d.morphShapes)
    doc.morphStops = [
      { ...defaultMorphStops[0], shape: choice(shapes.from, keys(unitShapeNames), 'circle') },
      { ...defaultMorphStops[1], shape: choice(shapes.to, keys(unitShapeNames), 'square') },
    ]
  }
  if (d.presetGradient && sample !== imageSample) {
    const gradient = record(d.presetGradient)
    doc.presetGradient = { start: point(gradient.start), end: point(gradient.end) }
  }
  if (d.presetGradientDisabled === true && sample !== imageSample) doc.presetGradientDisabled = true
  if (sample === imageSample) {
    const image = record(root.image)
    const prefix = 'data:image/png;base64,'
    if (typeof image.data !== 'string' || !image.data.startsWith(prefix) || image.data.length > 24 * 1024 * 1024) throw invalid()
    const bytes = Uint8Array.from(atob(image.data.slice(prefix.length)), char => char.charCodeAt(0))
    const name = typeof image.name === 'string' ? image.name.slice(0, 200) : '矩阵图片.png'
    const source = await loadImageSource(new File([bytes], name, { type: 'image/png' }))
    doc.image = { ...source, width: integer(image.width, source.width, 1, 65535), height: integer(image.height, source.height, 1, 65535) }
  }
  return { sample, doc }
}
