import { clamp, gray, luminance, type Kernel, type KernelContext } from './node-kernels'

function distanceTransform(mask: Uint8Array, size: number, target: number, wrap: boolean, keepNearest = false) {
  const width = wrap ? size * 3 : size
  const positions = new Int32Array(width)
  const boundaries = new Float64Array(width + 1)
  const intermediate = new Float32Array(size * size)
  const result = new Float32Array(size * size)
  const closestColumn = keepNearest ? new Uint16Array(size * size) : undefined
  const nearest = keepNearest ? new Uint32Array(size * size) : undefined
  const evaluate = (input: (index: number) => number, assign: (index: number, amount: number, source: number) => void) => {
    let k = 0
    positions[0] = 0
    boundaries[0] = -Infinity
    boundaries[1] = Infinity
    for (let i = 1; i < width; i++) {
      let v = positions[k]
      let constraint = (input(i) - input(v) + i * i - v * v) / (2 * (i - v))
      while (constraint <= boundaries[k]) {
        v = positions[--k]
        constraint = (input(i) - input(v) + i * i - v * v) / (2 * (i - v))
      }
      positions[++k] = i
      boundaries[k] = constraint
      boundaries[k + 1] = Infinity
    }
    k = 0
    const offset = wrap ? size : 0
    for (let i = offset; i < offset + size; i++) {
      while (boundaries[k + 1] < i) k++
      const v = positions[k]
      assign(i - offset, (i - v) ** 2 + input(v), v % size)
    }
  }
  for (let y = 0; y < size; y++) evaluate(x => mask[y * size + x % size] === target ? 0 : 1e12,
    (x, n, source) => {
      const i = y * size + x
      intermediate[i] = n
      if (closestColumn) closestColumn[i] = source
    })
  for (let x = 0; x < size; x++) evaluate(y => intermediate[y % size * size + x],
    (y, n, source) => {
      const i = y * size + x
      result[i] = Math.sqrt(n) / size
      if (nearest && closestColumn) nearest[i] = source * size + closestColumn[source * size + x]
    })
  return { distance: result, nearest }
}

function componentLabels(mask: Uint8Array, size: number, wrap: boolean) {
  const labels = new Uint32Array(mask.length)
  const queue = new Uint32Array(mask.length)
  const neighbors = [[-1, 0], [1, 0], [0, -1], [0, 1]]
  let label = 0
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || labels[i]) continue
    labels[i] = ++label
    queue[0] = i
    for (let read = 0, write = 1; read < write; read++) {
      const at = queue[read], x = at % size, y = Math.floor(at / size)
      for (const [dx, dy] of neighbors) {
        const nx = x + dx, ny = y + dy
        if (!wrap && (nx < 0 || ny < 0 || nx >= size || ny >= size)) continue
        const next = ((ny + size) % size) * size + (nx + size) % size
        if (!mask[next] || labels[next]) continue
        labels[next] = label
        queue[write++] = next
      }
    }
  }
  return { labels, count: label }
}

export function spatialKernel({ kind, port, resolution: size, number: n, string: text, value, sample, has }: KernelContext): Kernel | undefined {
  if (kind === 'shape_boolean') {
    const op = text('op', 'Union'), mode = text('mode', 'Hard'), radius = n('radius', .05, .0001, 1)
    const groove = n('groove_depth', .03, 0, 1)
    return (x, y) => {
      const a = luminance(sample('a', x, y)) - .5
      const b = luminance(sample('b', x, y)) - .5
      const min = Math.min(a, b), max = Math.max(a, b)
      if (port === 'a_only') return gray(Number(a > 0 && b <= 0))
      if (port === 'b_only') return gray(Number(b > 0 && a <= 0))
      if (port === 'overlap') return gray(Number(min > 0))
      if (port === 'blend') return gray(clamp(.5 + (a - b) / (2 * radius)))
      let d = op === 'Subtract' ? Math.min(a, -b) : op === 'Intersect' ? min : max
      const seam = Math.max(0, radius - Math.abs(a - b)) / radius
      if (mode === 'Smooth' || mode === 'Round') d += seam * seam * radius * .25 * (op === 'Union' ? 1 : -1)
      else if (mode === 'Chamfer') d += seam * radius * .22
      else if (mode === 'Groove') d -= seam * groove
      return gray(.5 + d)
    }
  }
  if (!['distance_field', 'redistance', 'distance_spread', 'path_to_sdf', 'path_to_mask', 'path_simplify', 'image_trace'].includes(kind)) return
  const input = kind === 'distance_field' || kind === 'distance_spread' ? 'mask' : kind === 'redistance' ? 'sdf' : kind === 'image_trace' ? 'image' : 'input'
  const threshold = n('threshold', .5, 0, 1)
  const inverted = kind === 'image_trace' && Boolean(value('invert'))
  const original = (x: number, y: number) => (luminance(sample(input, x, y)) >= threshold) !== inverted
  if (kind === 'image_trace') return (x, y) => gray(Number(original(x, y)))
  if (kind === 'path_simplify') {
    const radius = Math.max(1 / size, n('tolerance', .003, 0, .08))
    return (x, y) => gray(Number([original(x, y), original(x + radius, y), original(x - radius, y), original(x, y + radius), original(x, y - radius)].filter(Boolean).length >= 3))
  }
  if (kind === 'path_to_mask' && text('mode', 'Fill') === 'Fill') return (x, y) => gray(Number(original(x, y)))
  const mask = new Uint8Array(size * size)
  for (let i = 0; i < mask.length; i++) mask[i] = Number(original((i % size + .5) / size, (Math.floor(i / size) + .5) / size))
  const wrap = value('wrap') !== false && text('tiling_mode', 'Both (Seamless)') !== 'Off'
  const spreading = kind === 'distance_spread'
  const inside = spreading ? undefined : distanceTransform(mask, size, 0, wrap).distance
  const outside = distanceTransform(mask, size, 1, wrap, spreading)
  const range = n('max_distance', .5, .0001, 4), spread = n('distance', .08, .0001, 2)
  const outlineWidth = n('outline_width', .015, .0001, 1), stroke = n('width', .015, .0001, 1)
  const labels = spreading ? componentLabels(mask, size, wrap) : undefined
  const jitter = n('luminance_jitter', 0, 0, 1), seed = n('luminance_seed', 0, 0, 4294967295)
  const sourceOnly = text('combine_mode', 'Combine') === 'Only Source'
  return (x, y) => {
    const index = Math.min(size - 1, Math.floor(y * size)) * size + Math.min(size - 1, Math.floor(x * size))
    if (spreading && outside.nearest && labels) {
      const strength = clamp(1 - outside.distance[index] / spread)
      if (strength <= 0) return gray(0)
      const nearest = outside.nearest[index], id = labels.labels[nearest]
      if (port === 'cell_id') return gray(id / Math.max(1, labels.count))
      const jitterWeight = 1 - jitter * ((Math.imul(id + seed, 2654435761) >>> 0) / 4294967295)
      if (has('source')) {
        const source = sample('source', (nearest % size + .5) / size, (Math.floor(nearest / size) + .5) / size)
        return source.map((channel, i) => i === 3 ? channel : channel * (sourceOnly ? jitterWeight : strength * jitterWeight))
      }
      return gray(strength * jitterWeight)
    }
    const signed = (inside?.[index] ?? 0) - outside.distance[index]
    if (kind === 'path_to_mask') return gray(clamp(1 - Math.abs(signed) / outlineWidth))
    if (kind === 'path_to_sdf') return gray(.5 + (text('mode', 'Fill') === 'Stroke' ? stroke / 2 - Math.abs(signed) : signed))
    return gray(.5 + signed / (kind === 'redistance' ? 1 : 2 * range))
  }
}
