import { emptyPath, simplifyVector, type Coordinate, type PathSimplify, type VectorPath, type VectorPoint, type VectorTrace } from './vector-path'

type TraceEngine = WebAssembly.Exports & {
  memory: WebAssembly.Memory
  input: (length: number) => number
  trace_image: (width: number, height: number, threshold: number, invert: number, policy: number,
    despeckle: number, alphaMax: number, optimize: number, tolerance: number) => number
  output: () => number
  simplify_path: (tolerance: number) => number
}

let loaded: Promise<{ trace: VectorTrace; simplify: PathSimplify } | undefined> | undefined
export function originalTrace() {
  loaded ??= (async () => {
    const response = await fetch(import.meta.env.BASE_URL + 'material-trace.wasm')
    if (!response.ok) return
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer())
    const wasm = instance.exports as TraceEngine
    const kinds = ['corner', 'smooth', 'symmetric'] as const
    const read = (length: number): VectorPath => {
      if (length < 5) return emptyPath
      const bytes = new DataView(wasm.memory.buffer, wasm.output(), length)
      const subpaths: VectorPath['subpaths'] = []
      let offset = 5
      const count = bytes.getUint32(1, true)
      for (let i = 0; i < count; i++) {
        const points: VectorPoint[] = []
        const closed = Boolean(bytes.getUint8(offset))
        const size = bytes.getUint32(offset + 1, true)
        offset += 5
        for (let j = 0; j < size; j++) {
          const pair = (at: number): Coordinate => [bytes.getFloat64(at, true), bytes.getFloat64(at + 8, true)]
          points.push({ pos: pair(offset), h_in: pair(offset + 16), h_out: pair(offset + 32),
            kind: kinds[bytes.getUint8(offset + 48)] ?? 'corner', width: bytes.getFloat32(offset + 49, true) })
          offset += 53
        }
        if (points.length) subpaths.push({ points, closed })
      }
      return { subpaths, wrap: Boolean(bytes.getUint8(0)) }
    }
    const trace: VectorTrace = (pixels, width, height, options) => {
      const ptr = wasm.input(pixels.byteLength)
      new Uint8Array(wasm.memory.buffer, ptr, pixels.byteLength).set(pixels)
      return read(wasm.trace_image(width, height, options.threshold, Number(options.invert), options.policy, options.despeckle,
        options.alphaMax, Number(options.optimize), options.tolerance))
    }
    const simplify: PathSimplify = (path, tolerance) => {
      const size = 5 + path.subpaths.reduce((sum, subpath) => sum + 5 + subpath.points.length * 53, 0)
      if (size > 16 * 1024 * 1024) return simplifyVector(path, tolerance)
      const ptr = wasm.input(size)
      const out = new DataView(wasm.memory.buffer, ptr, size)
      out.setUint8(0, Number(path.wrap))
      out.setUint32(1, path.subpaths.length, true)
      let offset = 5
      for (const subpath of path.subpaths) {
        out.setUint8(offset, Number(subpath.closed))
        out.setUint32(offset + 1, subpath.points.length, true)
        offset += 5
        for (const point of subpath.points) {
          const values = [...point.pos, ...(point.h_in ?? [0, 0]), ...(point.h_out ?? [0, 0])]
          values.forEach((value, i) => out.setFloat64(offset + i * 8, value, true))
          out.setUint8(offset + 48, Math.max(0, kinds.indexOf(point.kind ?? 'corner')))
          out.setFloat32(offset + 49, point.width ?? 1, true)
          offset += 53
        }
      }
      return read(wasm.simplify_path(tolerance))
    }
    return { trace, simplify }
  })().catch(() => undefined)
  return loaded
}

// JavaScript fallback uses the original contour walk and turn policies.
export const traceContours: VectorTrace = (pixels, width, height, options) => {
  const original = new Uint8Array(width * height)
  for (let i = 0; i < original.length; i++) {
    const at = i * 4, alpha = pixels[at + 3] / 255
    const lum = (pixels[at] * .2126 + pixels[at + 1] * .7152 + pixels[at + 2] * .0722) * alpha / 255 + 1 - alpha
    original[i] = Number((lum < options.threshold) !== options.invert)
  }
  const live = original.slice(), subpaths: VectorPath['subpaths'] = []
  const sample = (mask: Uint8Array, x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] !== 0
  function chooseRight(x: number, y: number, signed: boolean) {
    if (options.policy === 2) return signed
    if (options.policy === 3) return !signed
    if (options.policy === 4) return false
    if (options.policy === 5) return true
    let count = 0
    for (let j = -2; j < 2; j++) for (let i = -2; i < 2; i++) count += Number(sample(original, x + i, y + j))
    const minority = (count <= 8) === signed
    return options.policy === 1 ? !minority : minority
  }
  for (let start = 0; start < live.length; start++) {
    if (!live[start]) continue
    const startX = start % width, startY = Math.floor(start / width)
    const positive = Boolean(original[start])
    let x = startX, y = startY, dx = 0, dy = 1, area = 0
    const vertices: Coordinate[] = []
    const flips = new Map<number, number[]>()
    do {
      vertices.push([x, y])
      if (dy) {
        const row = Math.min(y, y + dy)
        area += x * dy
        const edges = flips.get(row) ?? []
        edges.push(x)
        flips.set(row, edges)
      }
      x += dx; y += dy
      if (x === startX && y === startY) break
      const lx = dy, ly = -dx
      const al = sample(live, Math.floor(x + (dx + lx) / 2), Math.floor(y + (dy + ly) / 2))
      const ar = sample(live, Math.floor(x + (dx - lx) / 2), Math.floor(y + (dy - ly) / 2))
      if (al && !ar) continue
      const right = al && ar || (!al && ar && chooseRight(x, y, positive))
      dx = right ? -lx : lx; dy = right ? -ly : ly
    } while (vertices.length <= live.length * 4)
    for (const [row, edges] of flips) {
      if (row < 0 || row >= height) continue
      edges.sort((a, b) => a - b)
      for (let i = 0; i + 1 < edges.length; i += 2) {
        for (let j = Math.max(0, edges[i]); j < Math.min(width, edges[i + 1]); j++) live[row * width + j] ^= 1
      }
    }
    if (Math.abs(area) < options.despeckle || vertices.length < 3) continue
    const corners = vertices.filter((current, i) => {
      const prev = vertices[(i + vertices.length - 1) % vertices.length], next = vertices[(i + 1) % vertices.length]
      return (current[0] - prev[0]) * (next[1] - current[1]) !== (current[1] - prev[1]) * (next[0] - current[0])
    })
    if (!positive) corners.reverse()
    const scale = 1 / Math.max(width, height)
    const points: VectorPoint[] = corners.map(([x, y]) => ({ pos: [x * scale, y * scale], kind: options.alphaMax > 0 ? 'smooth' : 'corner' }))
    subpaths.push({ points, closed: true })
    if (subpaths.length >= 4096) break
  }
  return options.optimize ? simplifyVector({ subpaths, wrap: true }, options.tolerance / Math.max(width, height)) : { subpaths, wrap: true }
}
