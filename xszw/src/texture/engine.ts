import { drawPerspectivePlane } from './perspective-renderer'
import { mapQuad, unitQuad } from './perspective'
import { activeMorphShapes, densityWarp, fieldSampler, fieldValue } from './field'
import { cellRandom, imageRect, sampleMatrix } from './image-matrix'
import { presetMap } from './preset-gradient'
import { createMotion } from './motion'
import type { MotionPreview } from './motion'
import { clamp, cos01, localToBoard, mix, period, radians, smooth, wrap } from './model'
import type { Artboard, Field, ImageView, MorphStop, TextureDesign, TextureDocument, UnitShape } from './model'

const root3 = Math.sqrt(3)
const unitShapes = { circle: 0, triangle: 3, square: 4, diamond: 4, hexagon: 6, ring: 0, star: 8, cross: 24, capsule: 24 }
const polarSteps = 48

function outlineRadius(shape: UnitShape, angle: number) {
  const x = Math.abs(Math.cos(angle)), y = Math.abs(Math.sin(angle))
  if (shape === 'star') return .38 + .62 * Math.abs(Math.cos(angle * 2)) ** 5
  if (shape === 'cross') return Math.min(1 / Math.max(x, y), .33 / Math.max(.001, Math.min(x, y)))
  if (shape === 'capsule') {
    if (x <= y) return .48 / Math.max(y, .001)
    return .52 * x + Math.sqrt(Math.max(0, .48 ** 2 - (.52 * y) ** 2))
  }
  const sides = unitShapes[shape]
  if (!sides) return 1
  const section = period / sides
  const corner = shape === 'square' ? Math.PI / 4 : -Math.PI / 2
  return Math.cos(section / 2) / Math.cos((wrap((angle - corner) / section) - .5) * section)
}

const outlines = new Map<UnitShape, { x: number; y: number }[]>()

function unitOutline(shape: UnitShape) {
  let points = outlines.get(shape)
  if (!points) {
    points = Array.from({ length: polarSteps }, (_, index) => {
      const angle = -Math.PI / 2 + index * period / polarSteps
      const radius = outlineRadius(shape, angle)
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }
    })
    outlines.set(shape, points)
  }
  return points
}

const innerRadius = (shape: UnitShape) => shape === 'cross' || shape === 'star' ? .33 : shape === 'capsule' ? .46
  : unitShapes[shape] ? Math.min(.82, Math.cos(Math.PI / unitShapes[shape]) * .97) : .82

function appendUnit(path: Path2D, shape: UnitShape, x: number, y: number, rx: number, ry: number, angle: number, morph: number, hole: number, stops?: readonly MorphStop[]) {
  if (rx < .05 || ry < .05) return
  let target = shape
  if (stops) {
    const upper = stops.findIndex(stop => stop.at >= morph)
    const from = stops[Math.max(0, upper === -1 ? stops.length - 1 : upper - 1)]
    const to = stops[upper === -1 ? stops.length - 1 : upper]
    shape = from.shape
    target = to.shape
    morph = to.at > from.at ? clamp((morph - from.at) / (to.at - from.at)) : 0
    if (morph === 1) shape = target
  }
  if (stops && target !== shape && morph > 0) {
    const from = unitOutline(shape), to = unitOutline(target)
    const cos = Math.cos(angle), sin = Math.sin(angle)
    for (let index = 0; index < from.length; index++) {
      const a = rx * mix(from[index].x, to[index].x, morph), b = ry * mix(from[index].y, to[index].y, morph)
      if (index === 0) path.moveTo(x + a * cos - b * sin, y + a * sin + b * cos)
      else path.lineTo(x + a * cos - b * sin, y + a * sin + b * cos)
    }
    path.closePath()
  } else {
    appendOutline(path, shape, x, y, rx, ry, angle, stops ? 0 : morph)
  }
  const ring = stops ? mix(Number(shape === 'ring'), Number(target === 'ring'), morph) : Number(shape === 'ring')
  const inset = Math.max(ring * .56, hole)
  if (inset > .01) {
    const inscribed = stops ? mix(innerRadius(shape), innerRadius(target), morph) : innerRadius(shape)
    const r = Math.min(rx, ry) * inset * inscribed
    path.moveTo(x + r, y)
    path.arc(x, y, r, 0, period, true)
    path.closePath()
  }
}

function appendOutline(path: Path2D, shape: UnitShape, x: number, y: number, rx: number, ry: number, angle: number, morph: number) {
  if (unitShapes[shape] === 0 && morph === 0) {
    path.moveTo(x + Math.cos(angle) * rx, y + Math.sin(angle) * rx)
    path.ellipse(x, y, rx, ry, angle, 0, period)
  } else {
    const count = morph ? polarSteps : unitShapes[shape]
    const corner = shape === 'square' ? Math.PI / 4 : -Math.PI / 2
    const cos = Math.cos(angle), sin = Math.sin(angle)
    for (let j = 0; j < count; j++) {
      const theta = corner + j / count * period
      const custom = shape === 'star' || shape === 'cross' || shape === 'capsule'
      const r = morph ? mix(outlineRadius(shape, theta), outlineRadius(shape === 'hexagon' ? 'circle' : 'hexagon', theta), morph)
        : custom ? outlineRadius(shape, theta) : 1
      const a = Math.cos(theta) * rx * r, b = Math.sin(theta) * ry * r
      if (j === 0) path.moveTo(x + a * cos - b * sin, y + a * sin + b * cos)
      else path.lineTo(x + a * cos - b * sin, y + a * sin + b * cos)
    }
    path.closePath()
  }
}

function dotField(form: Extract<TextureDesign, { family: 'dots' }>['form'], u: number, v: number, phase: number, frequency: number, bend: number, aspect: number) {
  if (form === 'trellis') {
    const x = u * frequency * aspect - .5
    const y = v * frequency + phase
    const curve = bend * .14 * Math.sin(period * y)
    const a = x + y + curve
    const b = x - y - curve
    const ridge = (coordinate: number) => {
      const t = wrap(coordinate + .032)
      const distance = t < .7 ? t / .31 : (1 - t) / .075
      return Math.exp(-(distance ** 1.6))
    }
    const crest = Math.max(ridge(a) * (.52 + .48 * cos01(b)), ridge(b) * (.6 + .4 * cos01(a)))
    return .18 + .82 * crest
  }
  if (form === 'ribbons') return .075 + .925 * cos01(v * frequency + bend * Math.sin(period * (u * 1.08 + .08)) + phase) ** 1.35
  const radial = Math.hypot((u - .43) * aspect, (v - .52) * (1 + bend * 1.6))
  return .075 + .925 * cos01(radial * frequency - phase) ** 1.6
}

function triangleField(design: Extract<TextureDesign, { family: 'triangles' | 'compound' }>, doc: TextureDocument, u: number, v: number, up: boolean, phase: number) {
  const p = doc.params
  if (design.family === 'triangles') {
    let value = clamp(v) ** 1.34
    if (design.form === 'pinch') value = smooth(.06, .95, Math.abs(v * 2 - 1))
    if (design.form === 'opposed' && !up) value = 1 - value
    return mix(1, .37 + .63 * value, p.strength / 100)
  }
  if (design.form === 'morph') return 1
  const bend = p.bend / 100
  const strength = p.strength / 100
  if (design.form === 'sweep') {
    const x = (u - .315) / (.48 + bend * Math.sin(Math.PI * clamp(v)) * .23)
    const wave = cos01(v * p.frequency + phase - bend * x * .16)
    return (.39 + .61 * wave ** 1.42) * (1 - smooth(0, 1, x)) ** (.45 + strength * 2.1)
  }
  if (design.form === 'chevron') {
    const x = clamp((u - .15) / .75)
    const wave = cos01(v * p.frequency + phase + Math.abs(x - .6) * bend * 2.15 + (up ? 0 : .08))
    return (.16 + .84 * wave ** 1.15) * (1 - x) ** (.4 + strength)
  }
  const cycle = v * p.frequency + phase
  const left = (1 - clamp(u)) ** 2.4 * (.06 + .94 * cos01(cycle + u * bend) ** 1.3)
  const right = clamp(u) ** 2.4 * (.06 + .94 * cos01(cycle + .5 - u * bend) ** 1.3)
  return clamp(left + right) ** (.45 + strength * .9)
}

function polygon(path: Path2D, vertices: readonly [number, number][], scale = 1) {
  const x = vertices.reduce((sum, v) => sum + v[0], 0) / vertices.length
  const y = vertices.reduce((sum, v) => sum + v[1], 0) / vertices.length
  for (const [index, [vx, vy]] of vertices.entries()) {
    const px = mix(x, vx, scale), py = mix(y, vy, scale)
    if (!index) path.moveTo(px, py)
    else path.lineTo(px, py)
  }
  path.closePath()
}

function buildImageArtwork(ctx: CanvasRenderingContext2D, doc: TextureDocument, width: number, height: number, preview?: MotionPreview) {
  if (!doc.image) return
  const { sampling, params: p } = doc
  const shapes = activeMorphShapes(doc)
  const { mode, grid, threshold, edge, seed } = sampling
  const field = fieldSampler(doc.fields, doc.region.width / doc.region.height)
  const motion = createMotion(doc.motion, preview)
  const translation = doc.motion.kind === 'translate' && preview ? motion(.5, .5) : undefined
  const sampleField = (u: number, v: number) => field(u - (translation?.fieldX ?? 0), v - (translation?.fieldY ?? 0))
  const density = doc.fields.some(f => f.enabled && f.bindings.some(b => b.attribute === 'density')) ? densityWarp(sampleField) : undefined
  const { columns, rows, values, rgba, edges, angles } = sampleMatrix(doc.image, sampling, width, height, 1 / (density?.spacing ?? 1))
  const dx = width / columns, dy = height / rows
  const defaultShape = mode === 'orientation' ? 'capsule' : mode === 'color' ? 'square' : 'circle'
  const shape = doc.shape === 'preset' ? defaultShape : doc.shape
  const pixelColor = mode === 'color' || mode === 'colored'
  const batches = new Map<number, Path2D>()
  const opacity = ctx.globalAlpha
  const radius = (!shapes && shape === 'square' ? Math.SQRT1_2 : .5) * Math.min(dx, dy)
  const stagger = grid === 'staggered'
  const cutoff = threshold / 100
  const colorStep = columns * rows > 12000 ? 4 : 1
  const color = (value: number) => Math.min(255, Math.round(value / colorStep) * colorStep)

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const i = row * columns + col, j = i * 4
      const alpha = Math.round(rgba[j + 3] / 17)
      if (!alpha) continue
      const tone = clamp((values[i] - cutoff) / (1 - cutoff))
      if ((mode === 'color' || mode === 'hole') && cutoff > 0 && tone === 0) continue
      if (mode === 'density' && tone <= cellRandom(i, seed)) continue
      const initialU = (col + .5 + (stagger ? .5 * (row & 1) : 0)) / columns
      const initialV = (row + .5) / rows
      const u = density?.x(initialU, initialV) ?? initialU, v = density?.y(initialU, initialV) ?? initialV
      const a = sampleField(u, v), m = motion(u, v)
      let signal = 1
      if (mode === 'edge' || mode === 'orientation') signal = clamp(edges[i] * edge / 50 - cutoff)
      if (mode === 'halftone' || mode === 'colored') signal = Math.sqrt(tone)
      if (mode === 'alpha') signal = rgba[j + 3] / 255
      const r = radius * clamp(signal * p.size / 100 * (a.size ?? 100) / 100 * m.scale, 0, 2)
      if (r < .05) continue
      const rgb = pixelColor ? (color(rgba[j]) << 16) | (color(rgba[j + 1]) << 8) | color(rgba[j + 2]) : 0
      const batch = (alpha << 24) | rgb
      let path = batches.get(batch)
      if (!path) { path = new Path2D(); batches.set(batch, path) }
      const x = (u + m.x) * width + (a.offsetX ?? 0) * dx / 100
      const y = (v + m.y) * height + (a.offsetY ?? 0) * dy / 100
      const rotation = radians(p.angle + (a.rotation ?? 0) + m.angle) + (mode === 'orientation' ? angles[i] : 0)
      const hole = clamp((doc.hole + (a.hole ?? 0)) / 100 + m.hole + (mode === 'hole' ? tone * .95 : 0))
      appendUnit(path, shape, x, y, r * p.width / 100 * clamp((a.width ?? 100) / 100, .025, 3),
        r * p.height / 100 * clamp((a.height ?? 100) / 100, .025, 3), rotation, clamp((a.morph ?? 0) / 100 + m.morph), hole, shapes)
    }
  }
  for (const [batch, path] of batches) {
    ctx.fillStyle = pixelColor ? '#' + (batch & 0xffffff).toString(16).padStart(6, '0') : doc.foreground
    ctx.globalAlpha = opacity * (batch >>> 24) / 15
    ctx.fill(path)
  }
  ctx.globalAlpha = opacity
}

function buildArtwork(ctx: CanvasRenderingContext2D, design: TextureDesign, doc: TextureDocument, width: number, height: number, preview?: MotionPreview) {
  if (design.family === 'image') {
    buildImageArtwork(ctx, doc, width, height, preview)
    return
  }
  const { params: p, shape } = doc
  const shapes = activeMorphShapes(doc)
  const path = new Path2D()
  const motion = createMotion(doc.motion, preview)
  const aspect = width / height
  const mapPreset = doc.presetGradientDisabled ? undefined : presetMap(design, doc)
  const sampleFields = fieldSampler(doc.fields, doc.region.width / doc.region.height)
  const shiftFields = preview && doc.motion.kind === 'translate' ? motion(.5, .5) : undefined
  const field = (u: number, v: number) => sampleFields(u - (shiftFields?.fieldX ?? 0), v - (shiftFields?.fieldY ?? 0))
  const density = doc.fields.some(f => f.enabled && f.bindings.some(b => b.attribute === 'density'))
    ? densityWarp(field) : undefined
  const warpedX = (u: number, v: number) => density?.x(u, v) ?? u
  const warpedY = (u: number, v: number) => density?.y(u, v) ?? v
  const spacing = Math.max(p.pitch * (density?.spacing ?? 1), Math.sqrt(width * height / 18000))
  const padding = Math.max(0, -doc.maskInset)

  if (design.family === 'fusion' && shape === 'preset' && !shapes) {
    const form = design.form
    const side = Math.max(9, spacing)
    const weave = form === 'weave'
    const stepX = side * (weave ? 1 : root3)
    const stepY = side * (weave ? .5 : 1.5)
    const halfSpread = p.spread / 200
    const mid = p.midpoint / 100
    const intensity = (x: number, y: number) => {
      const u = x / width, v = y / height
      const m = motion(u, v)
      const a = field(u, v)
      const sx = u - (shiftFields?.fieldX ?? 0), sy = v - (shiftFields?.fieldY ?? 0)
      const mapped = mapPreset?.(sx, sy)
      const axis = (1 - (mapped?.x ?? sx)) * .93 + (mapped?.y ?? sy) * .67 - .23 + m.shift / 900
      const morph = clamp((a.morph ?? 0) / 100 + m.morph)
      const weight = doc.presetGradientDisabled ? .62 : smooth(mid - halfSpread, mid + halfSpread, axis)
      const t = mix(weight, 1, morph * .68)
      return { a, m, t: clamp(t * m.scale), hole: clamp((doc.hole + (a.hole ?? 0)) / 100 + m.hole) }
    }
    const thickness = p.stroke / 100
    const join = (x: number, y: number, dx: number, dy: number) => {
      // Each prong is rooted on a lattice vertex and approaches the same midpoint as its neighbor.
      const source = intensity(x, y)
      const target = intensity(x + dx, y + dy)
      const ax = warpedX(x / width, y / height) * width + source.m.x * width
      const ay = warpedY(x / width, y / height) * height + source.m.y * height
      const bx = warpedX((x + dx) / width, (y + dy) / height) * width + target.m.x * width
      const by = warpedY((x + dx) / width, (y + dy) / height) * height + target.m.y * height
      const length = Math.max(1, Math.hypot(bx - ax, by - ay))
      const a = source.t * clamp((source.a.size ?? 100) / 100, 0, 2)
      const b = target.t * clamp((target.a.size ?? 100) / 100, 0, 2)
      for (const [tx, ty, vx, vy, value, amount, spin, hole] of [
        [ax, ay, bx - ax, by - ay, a, source.a.stroke ?? 100, source.m.angle + (source.a.rotation ?? 0), source.hole],
        [bx, by, ax - bx, ay - by, b, target.a.stroke ?? 100, target.m.angle + (target.a.rotation ?? 0), target.hole],
      ]) {
        if (value < .017) continue
        const angle = radians(p.angle + spin)
        const ux = (vx * Math.cos(angle) - vy * Math.sin(angle)) / length
        const uy = (vx * Math.sin(angle) + vy * Math.cos(angle)) / length
        const reach = Math.min(.62, value * .56) * length
        const w = length * (.17 * value ** 1.25 + .79 * smooth(.63, 1, value) ** 2) * thickness * clamp(amount / 100, 0, 2.5)
        const root = reach * hole * .68
        const rootX = tx + ux * root, rootY = ty + uy * root
        const tipWidth = w * mix(.63, 1, smooth(.62, .97, value))
        const tipX = tx + ux * reach, tipY = ty + uy * reach
        polygon(path, [[rootX + uy * w, rootY - ux * w], [tipX + uy * tipWidth, tipY - ux * tipWidth],
          [tipX - uy * tipWidth, tipY + ux * tipWidth], [rootX - uy * w, rootY + ux * w]])
        if (hole < .015) {
          const junction = Math.min(w, length * .11)
          path.moveTo(tx + junction, ty)
          path.arc(tx, ty, junction, 0, period)
        }
      }
    }

    for (let row = -Math.ceil(padding / stepY) - 2; row * stepY < height + padding + 2 * side; row++) {
      const y = row * stepY
      for (let col = -Math.ceil(padding / stepX) - 2; col * stepX < width + padding + 2 * side; col++) {
        const sourceX = (col + (row % 2 === 0 ? 0 : .5)) * stepX
        if (form === 'honeycomb') {
          join(sourceX, y, 0, -side)
          join(sourceX, y, stepX / 2, side / 2)
          join(sourceX, y, -stepX / 2, side / 2)
          continue
        }
        const { t, a, m, hole } = intensity(sourceX, y)
        const x = width * warpedX(sourceX / width, y / height) + width * m.x
        const cy = height * warpedY(sourceX / width, y / height) + height * m.y
        const value = clamp(t * (a.size ?? 100) / 100)
        if (value <= .012) continue
        const angle = radians(p.angle + m.angle + (a.rotation ?? 0))
        const stroke = Math.min(1.08, thickness * (a.stroke ?? 100) / 100)

        if (weave) {
          const scale = .08 + .92 * value
          const long = side / (2 * root3) * scale * 1.21
          const short = long * clamp((.19 + .82 * smooth(.2, 1, value)) * stroke, .04, 1)
          for (let j = 0; j < 48; j++) {
            const theta = j / 48 * period + Math.PI / 4
            const c = Math.abs(Math.cos(theta - Math.PI / 4)), s = Math.abs(Math.sin(theta - Math.PI / 4))
            const r = Math.min(long / Math.max(c, s), short / Math.max(.001, Math.min(c, s)))
            const rotation = theta + angle
            const px = x + r * Math.cos(rotation), py = cy + r * Math.sin(rotation)
            if (!j) path.moveTo(px, py)
            else path.lineTo(px, py)
          }
          path.closePath()
          if (hole > .01) {
            const r = short * hole * .82
            path.moveTo(x + r, cy)
            path.arc(x, cy, r, 0, period, true)
          }
        } else {
          const halfX = root3 * side / 2, halfY = side / 2
          const north: [number, number] = [x, cy - side], south: [number, number] = [x, cy + side]
          const ne: [number, number] = [x + halfX, cy - halfY], se: [number, number] = [x + halfX, cy + halfY]
          const nw: [number, number] = [x - halfX, cy - halfY], sw: [number, number] = [x - halfX, cy + halfY]
          const c: [number, number] = [x, cy]
          const gap = Math.min(.996, .82 + stroke * .178)
          const scale = gap * (form === 'facets' ? value ** 1.55 : value ** .82)
          const faces = form === 'facets'
            ? [[c, sw, nw, north], [c, north, ne, se], [c, se, south, sw]]
            : [[c, nw, north, ne], [c, ne, se, south], [c, south, sw, nw]]
          for (const [index, face] of faces.entries()) {
            const faceScale = scale * (form === 'facets' ? mix(.56 + index * .13, 1, value) : 1)
            const points = angle ? face.map(([px, py]): [number, number] => [
              x + (px - x) * Math.cos(angle) - (py - cy) * Math.sin(angle),
              cy + (px - x) * Math.sin(angle) + (py - cy) * Math.cos(angle),
            ]) : face
            polygon(path, points, faceScale)
            if (hole > .01) {
              const hx = points.reduce((sum, point) => sum + point[0], 0) / points.length
              const hy = points.reduce((sum, point) => sum + point[1], 0) / points.length
              const r = side * faceScale * hole * .36
              path.moveTo(hx + r, hy)
              path.arc(hx, hy, r, 0, period, true)
            }
          }
        }
      }
    }
  } else {
    const pitch = Math.max(8, spacing)
    const isDot = design.family === 'dots' || design.family === 'fusion' || (design.family === 'compound' && design.form === 'morph')
    const alternate = design.family === 'triangles'
    const center = (x: number, y: number, orientation: number, up: boolean) => {
      const u = warpedX(x / width, y / height), v = warpedY(x / width, y / height)
      const a = field(u, v), m = motion(u, v)
      const phase = (p.phase + (shiftFields ? 0 : m.shift)) / 360
      const sx = u - (shiftFields?.fieldX ?? 0), sy = v - (shiftFields?.fieldY ?? 0)
      const mapped = mapPreset?.(sx, sy)
      const fieldX = mapped?.x ?? sx, fieldY = mapped?.y ?? sy
      const value = doc.presetGradientDisabled ? 1 : design.family === 'dots'
        ? dotField(design.form, fieldX, fieldY, phase, p.frequency, p.bend / 100, aspect)
        : design.family === 'fusion'
          ? smooth(.08, .91, (1 - fieldX) * .82 + fieldY * .55 + (p.midpoint - 50) / 100)
          : triangleField(design, doc, fieldX, fieldY, up, phase)
      const size = clamp(value * p.size / 100 * (a.size ?? 100) / 100 * m.scale, 0, 2)
      const sourceShape = shape === 'preset' ? isDot ? 'circle' : 'triangle' : shape
      const r = (isDot ? pitch * (design.family === 'dots' && design.form === 'trellis' ? .238 : .44) : pitch / root3) * size
      const angle = orientation + radians(p.angle + (a.rotation ?? 0) + m.angle)
      const px = (u + m.x) * width + (a.offsetX ?? 0) * pitch / 100
      const py = (v + m.y) * height + (a.offsetY ?? 0) * pitch / 100
      appendUnit(path, sourceShape, px, py, r * p.width / 100 * clamp((a.width ?? 100) / 100, .025, 3),
        r * p.height / 100 * clamp((a.height ?? 100) / 100, .025, 3), angle,
        clamp((a.morph ?? 0) / 100 + m.morph), clamp((doc.hole + (a.hole ?? 0)) / 100 + m.hole), shapes)
    }

    if (isDot) {
      const trellis = design.family === 'dots' && design.form === 'trellis'
      const dy = pitch * (trellis ? .5 : root3 / 2)
      for (let row = -Math.ceil(padding / dy) - 3; row * dy < height + padding + dy * 3; row++) {
        for (let col = -Math.ceil(padding / pitch) - 3; col * pitch < width + padding + pitch * 3; col++) {
          center((col + (row % 2 === 0 ? 0 : .5)) * pitch - (trellis ? .5 : 0), (row + .48) * dy, 0, true)
        }
      }
    } else {
      const altitude = pitch * root3 / 2
      const latticeWidth = alternate ? height : width, latticeHeight = alternate ? width : height
      for (let row = -Math.ceil(padding / altitude) - 3; row * altitude < latticeHeight + padding + 3 * altitude; row++) {
        const top = row * altitude
        for (let col = -Math.ceil(padding / pitch) - 3; col * pitch < latticeWidth + padding + 3 * pitch; col++) {
          const left = (col + (row % 2 === 0 ? 0 : .5)) * pitch
          for (const up of [true, false]) {
            const x = left + (up ? 1 : .5) * pitch
            const y = top + (up ? 2 / 3 : 1 / 3) * altitude
            if (alternate) center(y, height - x, (up ? -1 : 1) * Math.PI / 2, up)
            else center(x, y, up ? 0 : Math.PI, up)
          }
        }
      }
    }
  }
  ctx.fillStyle = doc.foreground
  ctx.fill(path)
}

function maskPath(doc: TextureDocument, width: number, height: number) {
  const path = new Path2D()
  const pad = doc.maskInset
  const w = Math.max(1, width - 2 * pad), h = Math.max(1, height - 2 * pad)
  if (doc.invertMask) path.rect(0, 0, width, height)
  if (doc.mask === 'ellipse') {
    path.moveTo(width / 2 + w / 2, height / 2)
    path.ellipse(width / 2, height / 2, w / 2, h / 2, 0, 0, period)
  } else if (doc.mask === 'hexagon') {
    polygon(path, [[width / 2, pad], [width / 2 + w / 2, height / 2 - h / 4], [width / 2 + w / 2, height / 2 + h / 4],
      [width / 2, height - pad], [width / 2 - w / 2, height / 2 + h / 4], [width / 2 - w / 2, height / 2 - h / 4]])
  } else path.rect(width / 2 - w / 2, height / 2 - h / 2, w, h)
  return path
}

function setup(ctx: CanvasRenderingContext2D, doc: TextureDocument, board: Artboard) {
  const r = doc.region
  ctx.setTransform(ctx.canvas.width / board.width, 0, 0, ctx.canvas.height / board.height, 0, 0)
  ctx.translate(r.x, r.y)
  ctx.rotate(radians(r.angle))
  ctx.translate(-r.width / 2, -r.height / 2)
  ctx.scale(r.scaleX, r.scaleY)
}

const buffers = new WeakMap<HTMLCanvasElement, [HTMLCanvasElement, HTMLCanvasElement]>()
const heatmaps = new WeakMap<Field, HTMLCanvasElement>()

let perspectiveSurface: CanvasRenderingContext2D | undefined

function drawProjectedTexture(ctx: CanvasRenderingContext2D, design: TextureDesign, doc: TextureDocument,
  board: Artboard, preview: MotionPreview | undefined, heatmap: Field | undefined, view: ImageView) {
  const { width, height } = ctx.canvas
  const { region } = doc
  const corners = mapQuad(unitQuad, point => {
    const projected = localToBoard(point, region)
    return { x: projected.x / board.width, y: projected.y / board.height }
  })
  const edge = (a: number, b: number) => Math.hypot((corners[a].x - corners[b].x) * width, (corners[a].y - corners[b].y) * height)
  const sw = Math.max(edge(0, 1), edge(3, 2), region.width * width / board.width)
  const sh = Math.max(edge(0, 3), edge(1, 2), region.height * height / board.height)
  const scale = Math.min(1, 4096 / Math.max(sw, sh))
  const sourceWidth = Math.max(1, Math.ceil(sw * scale)), sourceHeight = Math.max(1, Math.ceil(sh * scale))
  const plane = perspectiveSurface ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
  if (plane.canvas.width !== sourceWidth || plane.canvas.height !== sourceHeight) {
    plane.canvas.width = sourceWidth
    plane.canvas.height = sourceHeight
  }
  const flat = {
    ...doc,
    transparent: true,
    region: { ...region, x: region.width / 2, y: region.height / 2, angle: 0, perspective: undefined },
  }
  const draw = (imageView: ImageView) => {
    drawTexture(plane, design, flat, region, preview, heatmap, imageView)
    drawPerspectivePlane(ctx, plane, corners)
  }
  draw(view === 'split' ? 'matrix' : view)
  if (view === 'split' && doc.image) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, width / 2, height)
    ctx.clip()
    ctx.clearRect(0, 0, width, height)
    if (!doc.transparent) { ctx.fillStyle = doc.background; ctx.fillRect(0, 0, width, height) }
    draw('original')
    ctx.restore()
  }
}

let mirrorSurface: CanvasRenderingContext2D | undefined

function drawSeamlessTexture(ctx: CanvasRenderingContext2D, design: TextureDesign, doc: TextureDocument,
  board: Artboard, preview: MotionPreview | undefined, heatmap: Field | undefined, view: ImageView) {
  const { width, height } = ctx.canvas
  if (!width || !height) return
  const tileWidth = Math.ceil(width / 2), tileHeight = Math.ceil(height / 2)
  const surface = mirrorSurface ??= document.createElement('canvas').getContext('2d')!
  if (surface.canvas.width !== tileWidth || surface.canvas.height !== tileHeight) {
    surface.canvas.width = tileWidth
    surface.canvas.height = tileHeight
  }
  const source = { ...doc, seamless: false }
  const split = view === 'split' && !!doc.image
  if (!split) drawTexture(surface, design, source, board, preview, heatmap, view)
  // Clip at integer-pixel boundaries so odd dimensions never blend a transparent pixel twice.
  for (const column of [0, 1]) {
    if (split) drawTexture(surface, design, source, board, preview, heatmap, column ? 'matrix' : 'original')
    for (const row of [0, 1]) {
      const left = column ? tileWidth : 0, top = row ? tileHeight : 0
      const clip = new Path2D()
      clip.rect(left, top, column ? width - tileWidth : tileWidth, row ? height - tileHeight : tileHeight)
      ctx.save()
      ctx.clip(clip)
      ctx.setTransform(column ? -1 : 1, 0, 0, row ? -1 : 1, column ? width : 0, row ? height : 0)
      ctx.drawImage(surface.canvas, 0, 0)
      ctx.restore()
    }
  }
}

export function drawTexture(ctx: CanvasRenderingContext2D, design: TextureDesign, doc: TextureDocument, board: Artboard, preview?: MotionPreview, heatmap?: Field, view: ImageView = 'matrix') {
  const { canvas } = ctx
  const { region } = doc
  const width = region.width / region.scaleX, height = region.height / region.scaleY
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (doc.seamless) {
    drawSeamlessTexture(ctx, design, doc, board, preview, heatmap, view)
    return
  }
  const background = () => {
    if (doc.transparent) return
    ctx.fillStyle = doc.background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  background()
  if (region.perspective?.enabled) {
    drawProjectedTexture(ctx, design, doc, board, preview, heatmap, view)
    return
  }
  const mask = maskPath(doc, width, height)
  const bounds = new Path2D()
  bounds.rect(0, 0, width, height)
  const original = () => {
    if (!doc.image) return
    ctx.save()
    if (view === 'split') {
      const left = new Path2D()
      left.rect(0, 0, canvas.width / 2, canvas.height)
      ctx.clip(left)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      background()
    }
    setup(ctx, doc, board)
    ctx.clip(bounds)
    const { x, y, width: w, height: h } = imageRect(doc.image, doc.sampling, { width, height })
    ctx.drawImage(doc.image.surface, x, y, w, h)
    ctx.restore()
  }
  if (view === 'original' && doc.image) {
    original()
    return
  }

  const paint = (target: CanvasRenderingContext2D) => {
    target.globalAlpha = doc.opacity / 100
    if (design.family === 'compound' && design.form === 'sweep' && !doc.presetGradientDisabled) {
      target.beginPath()
      const project = presetMap(design, doc, true)
      if (project) {
        const corners = [[.315, .021], [.985, .021], [.985, .969], [.315, .969]]
        corners.forEach(([x, y], index) => {
          const p = project(x, y)
          if (index) target.lineTo(p.x * width, p.y * height)
          else target.moveTo(p.x * width, p.y * height)
        })
        target.closePath()
      } else target.rect(width * .315, height * .021, width * .67, height * .948)
      target.clip()
    }
    buildArtwork(target, design, doc, width, height, preview)
  }

  if (doc.feather > 0) {
    let pair = buffers.get(canvas)
    if (!pair) {
      pair = [document.createElement('canvas'), document.createElement('canvas')]
      buffers.set(canvas, pair)
    }
    for (const buffer of pair) {
      if (buffer.width !== canvas.width || buffer.height !== canvas.height) { buffer.width = canvas.width; buffer.height = canvas.height }
      buffer.getContext('2d')!.clearRect(0, 0, buffer.width, buffer.height)
    }
    const layer = pair[0].getContext('2d')!, stencil = pair[1].getContext('2d')!
    layer.save()
    setup(layer, doc, board)
    paint(layer)
    layer.restore()
    stencil.save()
    setup(stencil, doc, board)
    if (doc.invertMask) stencil.clip(bounds)
    stencil.filter = 'blur(' + (doc.feather * canvas.width / board.width / 2) + 'px)'
    stencil.fill(mask, 'evenodd')
    stencil.restore()
    layer.globalCompositeOperation = 'destination-in'
    layer.drawImage(pair[1], 0, 0)
    layer.globalCompositeOperation = 'source-over'
    ctx.drawImage(pair[0], 0, 0)
  } else {
    ctx.save()
    setup(ctx, doc, board)
    if (doc.invertMask) ctx.clip(bounds)
    ctx.clip(mask, 'evenodd')
    paint(ctx)
    ctx.restore()
  }

  if (heatmap) {
    let image = heatmaps.get(heatmap)
    const aspect = region.width / region.height
    if (!image || Number(image.dataset.aspect) !== aspect) {
      image = document.createElement('canvas')
      image.width = image.height = 100
      image.dataset.aspect = String(aspect)
      const heat = image.getContext('2d')!
      const pixels = heat.createImageData(100, 100)
      for (let y = 0; y < 100; y++) {
        for (let x = 0; x < 100; x++) {
          const i = (y * 100 + x) * 4
          const v = fieldValue(heatmap, x / 99, y / 99, aspect) * 255
          pixels.data.set([v, v, v, 255], i)
        }
      }
      heat.putImageData(pixels, 0, 0)
      heatmaps.set(heatmap, image)
    }
    ctx.save()
    setup(ctx, doc, board)
    ctx.globalAlpha = .8
    ctx.drawImage(image, 0, 0, width, height)
    ctx.restore()
  }
  if (view === 'split') original()
}
