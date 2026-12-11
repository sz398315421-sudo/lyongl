import type { Point } from './model'

export type Quad = readonly [Point, Point, Point, Point]
export type Perspective = { enabled: boolean; corners: Quad }
export type Projector = readonly [number, number, number, number, number, number, number, number, number]

export const perspectiveLabels = ['左上', '右上', '右下', '左下'] as const
export const unitQuad: Quad = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]
export const defaultPerspective: Quad = [{ x: .22, y: .08 }, { x: .78, y: .08 }, unitQuad[2], unitQuad[3]]

export function mapQuad(quad: Quad, project: (point: Point) => Point): Quad {
  return [project(quad[0]), project(quad[1]), project(quad[2]), project(quad[3])]
}

export function quadProjector([a, b, c, d]: Quad): Projector {
  const dx1 = b.x - c.x, dy1 = b.y - c.y
  const dx2 = d.x - c.x, dy2 = d.y - c.y
  const dx = a.x - b.x + c.x - d.x, dy = a.y - b.y + c.y - d.y
  const determinant = dx1 * dy2 - dx2 * dy1
  const g = (dx * dy2 - dx2 * dy) / determinant
  const h = (dx1 * dy - dx * dy1) / determinant
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x,
    b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h, 1]
}

export function inverseProjector([a, b, c, d, e, f, g, h, i]: Projector): Projector {
  return [e * i - f * h, c * h - b * i, b * f - c * e,
    f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d]
}

export function projectPoint([a, b, c, d, e, f, g, h, i]: Projector, { x, y }: Point): Point {
  const denominator = g * x + h * y + i
  const w = Math.abs(denominator) > 1e-8 ? denominator : 1e-8
  return { x: (a * x + b * y + c) / w, y: (d * x + e * y + f) / w }
}

export function validPerspective(corners: Quad) {
  const convex = corners.every((a, index) => {
    const b = corners[(index + 1) % 4], c = corners[(index + 2) % 4]
    return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > .012
  })
  if (!convex) return false
  const [, , , , , , g, h] = quadProjector(corners)
  const denominators = [1, 1 + g, 1 + h, 1 + g + h]
  return Math.min(...denominators) > Math.max(...denominators) * .035
}

export function movePerspectiveCorner(corners: Quad, index: number, next: Point): Quad {
  const current = corners[index]
  const x = Math.max(-.5, Math.min(1.5, next.x)), y = Math.max(-.5, Math.min(1.5, next.y))
  const at = (t: number): Quad => {
    const result = [...corners] as [Point, Point, Point, Point]
    result[index] = { x: current.x + (x - current.x) * t, y: current.y + (y - current.y) * t }
    return result
  }
  const target = at(1)
  if (validPerspective(target)) return target
  // Stop at the nearest usable corner when a drag would fold the plane.
  let low = 0, high = 1
  for (let step = 0; step < 16; step++) {
    const fraction = (low + high) / 2
    if (validPerspective(at(fraction))) low = fraction
    else high = fraction
  }
  return low ? at(low) : corners
}

const projectors = new WeakMap<Quad, { forward: Projector; inverse: Projector }>()

export function perspectivePoint(p: Point, perspective?: Perspective, reverse = false) {
  if (!perspective?.enabled) return p
  let transform = projectors.get(perspective.corners)
  if (!transform) {
    const forward = quadProjector(perspective.corners)
    transform = { forward, inverse: inverseProjector(forward) }
    projectors.set(perspective.corners, transform)
  }
  return projectPoint(reverse ? transform.inverse : transform.forward, p)
}
