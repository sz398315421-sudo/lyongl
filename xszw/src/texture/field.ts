import { pathMetrics, projectToPath } from './gradient-path'
import { clamp, cos01, ease, mix, period, wrap } from './model'
import type { Attribute, Field, Point, TextureDocument } from './model'

function hash(x: number, y: number, seed: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1597334677)
  n = Math.imul(n ^ n >>> 13, 1274126177)
  return ((n ^ n >>> 16) >>> 0) / 4294967295
}

export function noise(x: number, y: number, seed: number) {
  const ix = Math.floor(x), iy = Math.floor(y)
  const u = ease(wrap(x), 'smooth'), v = ease(wrap(y), 'smooth')
  return mix(mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), u), mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u), v)
}

export function fieldValue(field: Field, u: number, v: number, aspect = 1) {
  const { kind, start, end, ratio, frequency, amplitude, phase } = field
  const dx = (end.x - start.x) * aspect, dy = end.y - start.y
  const radius = Math.max(.012, Math.hypot(dx, dy))
  const ux = dx / radius, uy = dy / radius
  const x = (u - start.x) * aspect, y = v - start.y
  const along = (x * ux + y * uy) / radius
  const across = (-x * uy + y * ux) / radius / ratio
  const r = Math.hypot(along, across)
  const angle = Math.atan2(across, along) / period
  let value: number

  switch (kind) {
    case 'linear': value = along; break
    case 'path': value = projectToPath(pathMetrics(field, aspect), u, v).progress; break
    case 'radial': value = 1 - r; break
    case 'wave': value = cos01(along * frequency + amplitude / 100 * Math.sin(period * across) + phase / 360); break
    case 'rings': value = cos01(r * frequency - phase / 360); break
    case 'diamond': value = 1 - Math.abs(along) - Math.abs(across); break
    case 'rectangle': value = 1 - Math.max(Math.abs(along), Math.abs(across)); break
    case 'angular': value = wrap(angle + phase / 360); break
    case 'spiral': value = cos01(r * frequency - angle - phase / 360); break
    case 'symmetric': value = 1 - Math.abs(across); break
    case 'noise': value = noise(along * frequency + phase / 60, across * frequency, field.seed); break
    case 'multicenter': value = field.centers.reduce((peak, point) =>
      Math.max(peak, 1 - Math.hypot((u - point.x) * aspect, v - point.y) / radius), 0); break
  }
  if (field.repeat !== 'clamp') {
    const t = value * field.cycles
    value = field.repeat === 'repeat' ? wrap(t) : 1 - Math.abs(wrap(t / 2) * 2 - 1)
  }
  return ease(clamp(field.invert ? 1 - value : value), field.curve)
}

export function activeMorphShapes(doc: TextureDocument) {
  if (doc.morphStops && doc.fields.some(field => field.enabled && field.strength > 0 && field.bindings.some(binding => binding.attribute === 'morph'))) {
    return doc.morphStops
  }
}

export type Attributes = Partial<Record<Attribute, number>>

export function fieldSampler(fields: readonly Field[], aspect: number) {
  const active = fields.filter(field => field.enabled && field.strength > 0 && field.bindings.length)
  return (u: number, v: number): Attributes => {
    const result: Attributes = {}
    for (const field of active) {
      const value = fieldValue(field, u, v, aspect)
      for (const { attribute, from, to } of field.bindings) {
        const baseline = attribute === 'rotation' || attribute === 'hole' || attribute === 'morph' || attribute.startsWith('offset') ? 0 : 100
        const prior = result[attribute] ?? baseline
        const next = mix(from, to, value)
        let blended = next
        switch (field.blend) {
          case 'add': blended = prior + next; break
          case 'subtract': blended = prior - next; break
          case 'multiply': blended = prior * next / 100; break
          case 'max': blended = Math.max(prior, next); break
          case 'min': blended = Math.min(prior, next); break
        }
        result[attribute] = mix(prior, blended, field.strength / 100)
      }
    }
    return result
  }
}

// Invert cumulative density on each slice of the region so density changes actual center spacing.
export function densityWarp(sample: (u: number, v: number) => Attributes) {
  const count = 28
  const slices = 12
  let mean = 0
  const makeTables = (vertical: boolean) => Array.from({ length: slices + 1 }, (_, slice) => {
    const cumulative = [0]
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count, s = slice / slices
      const density = clamp(((vertical ? sample(s, t) : sample(t, s)).density ?? 100) / 100, .1, 3)
      cumulative.push(cumulative[i] + density)
    }
    const total = cumulative[count]
    if (!vertical) mean += total / count / (slices + 1)
    const inverse = []
    let segment = 0
    for (let i = 0; i <= count; i++) {
      const at = i / count * total
      while (segment < count - 1 && cumulative[segment + 1] < at) segment++
      inverse.push((segment + (at - cumulative[segment]) / (cumulative[segment + 1] - cumulative[segment])) / count)
    }
    return inverse
  })
  const horizontal = makeTables(false), vertical = makeTables(true)
  function axis(u: number, v: number, tables: number[][]) {
    if (u <= 0 || u >= 1) return u
    const t = clamp(v) * slices, n = Math.min(Math.floor(t), slices - 1)
    const at = u * count, i = Math.floor(at)
    const map = (row: number) => mix(tables[row][i], tables[row][i + 1], at - i)
    return mix(map(n), map(n + 1), t - n)
  }
  return { x: (u: number, v: number) => axis(u, v, horizontal), y: (u: number, v: number) => axis(v, u, vertical),
    spacing: 1 / Math.sqrt(clamp(mean, .3, 2.5)) }
}
