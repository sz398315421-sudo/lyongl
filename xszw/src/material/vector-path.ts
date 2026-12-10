export type Coordinate = [number, number]
export type VectorPoint = {
  pos: Coordinate; h_in?: Coordinate; h_out?: Coordinate
  kind?: 'corner' | 'smooth' | 'symmetric'
  width?: number
}
export type VectorPath = { subpaths: { points: VectorPoint[]; closed: boolean }[]; wrap: boolean }
export type TraceSettings = {
  threshold: number; invert: boolean; policy: number; despeckle: number
  alphaMax: number; optimize: boolean; tolerance: number
}
export type VectorTrace = (pixels: Uint8ClampedArray<ArrayBuffer>, width: number, height: number, settings: TraceSettings) => VectorPath
export type PathSimplify = (path: VectorPath, tolerance: number) => VectorPath
export const emptyPath: VectorPath = { subpaths: [], wrap: true }
const zero: Coordinate = [0, 0]

function validatePoint(value: unknown): value is VectorPoint {
  const point = value as VectorPoint | null
  function pair(v: unknown) { return Array.isArray(v) && v.length === 2 && v.every(n => Number.isFinite(n) && Math.abs(n) <= 128) }
  return Boolean(point && pair(point.pos) && (!point.h_in || pair(point.h_in)) && (!point.h_out || pair(point.h_out)))
}
export function validPath(value: unknown): value is VectorPath {
  const path = value as VectorPath | null
  return Boolean(path && Array.isArray(path.subpaths) && path.subpaths.length <= 4096
    && path.subpaths.every(part => part && Array.isArray(part.points) && part.points.length <= 4096 && part.points.every(validatePoint)))
}

export function rasterizePath(path: VectorPath, size: number, outline?: number, guide = false) {
  const canvas = new OffscreenCanvas(size, size)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('无法生成路径预览。')
  ctx.strokeStyle = ctx.fillStyle = '#fff'
  ctx.lineWidth = Math.max(1, (outline ?? .004) * size)
  ctx.lineJoin = ctx.lineCap = 'round'
  const shifts = path.wrap ? [-1, 0, 1] : [0]
  const enclosed = new Path2D()
  const open = new Path2D()
  for (const dy of shifts) for (const dx of shifts) for (const part of path.subpaths) {
    const { points } = part
    if (!points.length) continue
    const target = part.closed ? enclosed : open
    target.moveTo((points[0].pos[0] + dx) * size, (points[0].pos[1] + dy) * size)
    const count = points.length - Number(!part.closed)
    for (let i = 0; i < count; i++) {
      const a = points[i], b = points[(i + 1) % points.length]
      const hi = b.h_in ?? zero, ho = a.h_out ?? zero
      target.bezierCurveTo((a.pos[0] + dx + ho[0]) * size, (a.pos[1] + dy + ho[1]) * size,
        (b.pos[0] + dx + hi[0]) * size, (b.pos[1] + dy + hi[1]) * size,
        (b.pos[0] + dx) * size, (b.pos[1] + dy) * size)
    }
    if (part.closed) target.closePath()
  }
  if (outline !== undefined || guide) ctx.stroke(enclosed)
  else ctx.fill(enclosed, 'evenodd')
  ctx.stroke(open)
  const pixels = ctx.getImageData(0, 0, size, size).data
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = pixels[i + 1] = pixels[i + 2] = pixels[i + 3]
    pixels[i + 3] = 255
  }
  return pixels
}

export function svgFromPath(path: VectorPath, size: number) {
  const coordinates = (x: number, y: number) => `${+(x * size).toFixed(4)} ${+(y * size).toFixed(4)}`
  const closed: string[] = [], open: string[] = []
  for (const part of path.subpaths) {
    const { points } = part
    if (!points.length) continue
    let d = 'M' + coordinates(...points[0].pos)
    const count = points.length - Number(!part.closed)
    for (let i = 0; i < count; i++) {
      const a = points[i], b = points[(i + 1) % points.length]
      const hi = b.h_in ?? zero, ho = a.h_out ?? zero
      d += hi[0] || hi[1] || ho[0] || ho[1] ? 'C' + coordinates(a.pos[0] + ho[0], a.pos[1] + ho[1])
        + ' ' + coordinates(b.pos[0] + hi[0], b.pos[1] + hi[1]) + ' ' + coordinates(...b.pos) : 'L' + coordinates(...b.pos)
    }
    if (part.closed) closed.push(d + 'Z')
    else open.push(d)
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`
    + `<path fill-rule="evenodd" d="${closed.join('')}"/><path fill="none" stroke="black" d="${open.join('')}"/></svg>`
}

// MaterialCreator retains corners and existing handles while decimating each arc.
export function simplifyVector(path: VectorPath, tolerance: number): VectorPath {
  const subpaths = path.subpaths.map(part => {
    const { points, closed } = part
    if (points.length < 3 || tolerance <= 0) return part
    let series = points
    let split = 0
    if (closed) {
      const first = Math.max(0, points.findIndex(p => (p.kind ?? 'corner') === 'corner'))
      series = [...points.slice(first), ...points.slice(0, first), points[first]]
      const at = series[0].pos
      split = 1
      for (let i = 2; i < series.length - 1; i++) {
        const squared = (p: VectorPoint) => (p.pos[0] - at[0]) ** 2 + (p.pos[1] - at[1]) ** 2
        if (squared(series[i]) > squared(series[split])) split = i
      }
    }
    const last = series.length - 1
    const keep = new Set([0, last])
    const todo = closed ? [[0, split], [split, last]] : [[0, last]]
    if (closed) keep.add(split)
    while (todo.length) {
      const [start, end] = todo.pop()!
      if (end - start < 2) continue
      const a = series[start].pos, b = series[end].pos
      const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy)
      let farthest = -1, distance = tolerance, corner = -1
      for (let i = start + 1; i < end; i++) {
        const p = series[i], x = p.pos[0] - a[0], y = p.pos[1] - a[1]
        if ((p.kind ?? 'corner') === 'corner' && corner < 0) corner = i
        const d = length ? Math.abs(dx * y - dy * x) / length : Math.hypot(x, y)
        if (d > distance) { distance = d; farthest = i }
      }
      const divider = farthest < 0 ? corner : farthest
      if (divider > 0) {
        keep.add(divider)
        todo.push([start, divider], [divider, end])
      }
    }
    if (closed) keep.delete(last)
    const result = series.filter((_, i) => keep.has(i))
    return { ...part, points: result.length >= (closed ? 3 : 2) ? result : points }
  })
  return { ...path, subpaths }
}
