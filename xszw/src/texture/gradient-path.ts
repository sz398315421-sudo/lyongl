import { clamp, ease, mix } from './model'
import type { Field, Point } from './model'

export type PathNode = { point: Point; incoming?: Point; outgoing?: Point }
type Segment = { start: Point; outgoing: Point; incoming: Point; end: Point }
export const pathNodeLimit = 12

const between = (a: Point, b: Point, t: number): Point => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) })
const bounded = (p: Point): Point => ({ x: clamp(p.x, -.5, 1.5), y: clamp(p.y, -.5, 1.5) })

function segment(nodes: readonly PathNode[], index: number): Segment {
  const a = nodes[index], b = nodes[index + 1]
  return {
    start: a.point, outgoing: a.outgoing ?? between(a.point, b.point, 1 / 3),
    incoming: b.incoming ?? between(a.point, b.point, 2 / 3), end: b.point,
  }
}

export function pathNodes(field: Field): readonly PathNode[] {
  return field.kind === 'path' && field.path?.length ? field.path : [{ point: field.start }, { point: field.end }]
}

export function withPath(field: Field, path: readonly PathNode[]): Field {
  return { ...field, kind: 'path', path, start: path[0].point, end: path[path.length - 1].point }
}

export function pathHandles(nodes: readonly PathNode[], index: number) {
  return {
    incoming: index > 0 ? segment(nodes, index - 1).incoming : undefined,
    outgoing: index < nodes.length - 1 ? segment(nodes, index).outgoing : undefined,
  }
}

export function movePathHandle(nodes: readonly PathNode[], index: number, part: keyof PathNode, to: Point, mirror = false) {
  const next = bounded(to)
  return nodes.map((node, i) => {
    if (i !== index) return node
    if (part !== 'point') {
      const opposite = part === 'incoming' ? 'outgoing' : 'incoming'
      return { ...node, [part]: next, ...(mirror && pathHandles(nodes, i)[opposite] ? {
        [opposite]: bounded({ x: 2 * node.point.x - next.x, y: 2 * node.point.y - next.y }),
      } : {}) }
    }
    const translate = (p?: Point) => p && bounded({ x: p.x + next.x - node.point.x, y: p.y + next.y - node.point.y })
    return { point: next, incoming: translate(node.incoming), outgoing: translate(node.outgoing) }
  })
}

function split({ start, outgoing, incoming, end }: Segment, t: number) {
  const a = between(start, outgoing, t), b = between(outgoing, incoming, t), c = between(incoming, end, t)
  const d = between(a, b, t), e = between(b, c, t)
  return { a, c, d, e, point: between(d, e, t) }
}

export function insertPathNode(nodes: readonly PathNode[], index: number, position: number): readonly PathNode[] {
  if (nodes.length >= pathNodeLimit) return nodes
  const { a, c, d, e, point } = split(segment(nodes, index), clamp(position, .06, .94))
  return [...nodes.slice(0, index), { ...nodes[index], outgoing: a }, { point, incoming: d, outgoing: e },
    { ...nodes[index + 1], incoming: c }, ...nodes.slice(index + 2)]
}

export function svgGradientPath(nodes: readonly PathNode[], project: (p: Point) => Point, perspective = false) {
  const xy = (p: Point) => { const { x, y } = project(p); return x + ' ' + y }
  return 'M ' + xy(nodes[0].point) + nodes.slice(1).map((_, index) => {
    const curve = segment(nodes, index)
    const { outgoing, incoming, end } = curve
    if (perspective) {
      return Array.from({ length: 24 }, (_, step) => ' L ' + xy(split(curve, (step + 1) / 24).point)).join('')
    }
    return ' C ' + xy(outgoing) + ' ' + xy(incoming) + ' ' + xy(end)
  }).join('')
}

type Span = { a: Point; b: Point; index: number; t: number; dt: number; at: number; length: number }
type PathMetrics = { spans: Span[]; length: number; aspect: number; start: Point }
const cachedPaths = new WeakMap<Field, PathMetrics>()

export function pathMetrics(field: Field, aspect: number): PathMetrics {
  const cache = cachedPaths.get(field)
  if (cache?.aspect === aspect) return cache
  const nodes = pathNodes(field)
  const spans: Span[] = []
  let length = 0
  for (let index = 0; index < nodes.length - 1; index++) {
    const curve = segment(nodes, index)
    const count = nodes[index].outgoing || nodes[index + 1].incoming ? 16 : 1
    let a = curve.start
    for (let n = 1; n <= count; n++) {
      const b = n === count ? curve.end : split(curve, n / count).point
      const distance = Math.hypot((b.x - a.x) * aspect, b.y - a.y)
      if (distance > 1e-7) {
        spans.push({ a, b, index, t: (n - 1) / count, dt: 1 / count, at: length, length: distance })
        length += distance
      }
      a = b
    }
  }
  const metrics = { spans, length, aspect, start: nodes[0].point }
  cachedPaths.set(field, metrics)
  return metrics
}

export function projectToPath(metrics: PathMetrics, x: number, y: number) {
  const { spans, length, aspect } = metrics
  let best = Infinity, progress = 0, index = 0, t = .5
  for (const span of spans) {
    const vx = (span.b.x - span.a.x) * aspect, vy = span.b.y - span.a.y
    const dx = (x - span.a.x) * aspect, dy = y - span.a.y
    const h = clamp((dx * vx + dy * vy) / (span.length * span.length))
    const distance = (dx - h * vx) ** 2 + (dy - h * vy) ** 2
    if (distance >= best) continue
    best = distance
    progress = (span.at + h * span.length) / length
    index = span.index
    t = span.t + h * span.dt
  }
  return { progress, index, t }
}

export function pointOnPath(metrics: PathMetrics, progress: number) {
  const at = clamp(progress) * metrics.length
  const span = metrics.spans.find(span => at <= span.at + span.length) ?? metrics.spans.at(-1)
  return span ? between(span.a, span.b, clamp((at - span.at) / span.length)) : metrics.start
}

export function morphGuideProgress(field: Field, position: number, reverse = false) {
  if (field.kind !== 'linear' && field.kind !== 'path' || field.repeat !== 'clamp') return position
  if (!reverse) return ease(field.invert ? 1 - position : position, field.curve)
  let low = 0, high = 1
  if (position === 0 || position === 1) return field.invert ? 1 - position : position
  for (let n = 0; n < 16; n++) {
    const midpoint = (low + high) / 2
    if (ease(midpoint, field.curve) < position) low = midpoint
    else high = midpoint
  }
  const midpoint = (low + high) / 2
  return field.invert ? 1 - midpoint : midpoint
}
