import { clamp, lerp } from './model'
import type { Point } from './model'

export const segmentHandles = (points: Point[], index: number) => {
  const a = points[index], b = points[index + 1]
  const delta = (b.x - a.x) / 3
  const prior = points[index - 1] ?? a, next = points[index + 2] ?? b
  const ma = (b.y - prior.y) / (b.x - prior.x || 1)
  const mb = (next.y - a.y) / (next.x - a.x || 1)
  const out = a.linear ? [a.x + delta, lerp(a.y,b.y,1/3)] : a.out ?? [a.x + delta, clamp(a.y + delta * ma)]
  const incoming = b.linear ? [b.x - delta, lerp(a.y,b.y,2/3)] : b.in ?? [b.x - delta, clamp(b.y - delta * mb)]
  const x1 = clamp(out[0], a.x, b.x), x2 = clamp(incoming[0], x1, b.x)
  return [[x1, out[1]], [x2, incoming[1]]] as const
}

const cubic = (a: number, b: number, c: number, d: number, t: number) =>
  (1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t*t*c + t**3*d

export function sample(points: Point[], x: number) {
  if (x <= points[0].x) return points[0].y
  const index = points.findIndex(point => point.x >= x) - 1
  if (index < 0) return points.at(-1)!.y
  const a = points[index], b = points[index + 1]
  if (a.linear && b.linear) return lerp(a.y, b.y, (x-a.x)/(b.x-a.x))
  const [[x1,y1],[x2,y2]] = segmentHandles(points, index)
  let low = 0, high = 1
  for (let i = 0; i < 12; i++) {
    const middle = (low + high) / 2
    if (cubic(a.x,x1,x2,b.x,middle) < x) low = middle
    else high = middle
  }
  return clamp(cubic(a.y,y1,y2,b.y,(low + high) / 2))
}

