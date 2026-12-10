import { definitions, orderedNodes, type Graph, type MaterialNode } from './graph'
import { ditherMatrixSize, ditherThreshold, extraKernel, type KernelContext } from './node-kernels'
import { spatialKernel } from './spatial'
import measuredPresets from './upstream/material-presets.json'
import { emptyPath, rasterizePath, simplifyVector, validPath, type PathSimplify, type VectorPath, type VectorTrace } from './vector-path'
import { traceContours } from './vector-trace'

type Pixel = readonly number[]
type Texture = Uint8ClampedArray<ArrayBuffer>
type FloatTexture = Float32Array<ArrayBuffer>
export type MaterialMaps = Record<string, Texture>
export type FloatMaps = Record<string, FloatTexture>
const black = [0, 0, 0, 1]
const white = [1, 1, 1, 1]
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const fract = (x: number) => x - Math.floor(x)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (x: number) => x * x * (3 - 2 * x)
const gray = (x: number): Pixel => [x, x, x, 1]
const luminance = (p: Pixel) => p[0] * .2126 + p[1] * .7152 + p[2] * .0722
const modulo = (x: number, m: number) => ((x % m) + m) % m
const hash = (x: number, y: number, seed: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1013904223)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const bounded = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

function noise(x: number, y: number, nx: number, ny: number, seed: number) {
  const i = Math.floor(x *= nx), j = Math.floor(y *= ny)
  const u = x - i, v = y - j
  const gradient = (dx: number, dy: number) => {
    const angle = hash(modulo(i + dx, nx), modulo(j + dy, ny), seed) * Math.PI * 2
    return Math.cos(angle) * (u - dx) + Math.sin(angle) * (v - dy)
  }
  return .5 + mix(mix(gradient(0, 0), gradient(1, 0), smooth(u)), mix(gradient(0, 1), gradient(1, 1), smooth(u)), smooth(v)) * .72
}

function simplex(x: number, y: number, seed: number) {
  const skew = (x + y) * .3660254038
  const i = Math.floor(x + skew), j = Math.floor(y + skew)
  const unskew = (i + j) * .2113248654
  const a = x - i + unskew, b = y - j + unskew
  function corner(dx: number, dy: number) {
    const shift = (dx + dy) * .2113248654
    const u = a - dx + shift, v = b - dy + shift
    const fall = Math.max(0, .5 - u * u - v * v)
    const angle = hash(i + dx, j + dy, seed) * Math.PI * 2
    return fall ** 4 * (Math.cos(angle) * u + Math.sin(angle) * v)
  }
  return .5 + 35 * (corner(0, 0) + corner(Number(a > b), Number(a <= b)) + corner(1, 1))
}

function fractal(x: number, y: number, nx: number, ny: number, seed: number, octaves: number, gain: number) {
  let result = 0, weight = 1, total = 0
  for (let i = 0; i < octaves; i++) {
    result += noise(x, y, nx << i, ny << i, seed + i * 31) * weight
    total += weight
    weight *= gain
  }
  return result / total
}

function cells(x: number, y: number, scale: number, jitter: number, seed: number, mode: string) {
  const ix = Math.floor(x *= scale), iy = Math.floor(y *= scale)
  let first = 9, second = 9
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = ix + dx, cy = iy + dy
    const hx = modulo(cx, scale), hy = modulo(cy, scale)
    const distance = (cx + mix(.5, hash(hx, hy, seed), jitter) - x) ** 2
      + (cy + mix(.5, hash(hx, hy, seed + 9), jitter) - y) ** 2
    if (distance < first) { second = first; first = distance }
    else if (distance < second) second = distance
  }
  const a = Math.sqrt(first), b = Math.sqrt(second)
  return mode === 'Edges' ? (b - a) * 1.5 : mode === 'F2' ? b : mode === 'F2-F1' ? b - a : a
}

function sample(texture: Texture | FloatTexture | undefined, size: number, x: number, y: number, fallback: Pixel = black): Pixel {
  if (!texture) return fallback
  const i = (Math.floor(fract(y) * size) * size + Math.floor(fract(x) * size)) * 4
  if (texture instanceof Float32Array) return [texture[i], texture[i + 1], texture[i + 2], texture[i + 3]]
  return [texture[i] / 255, texture[i + 1] / 255, texture[i + 2] / 255, texture[i + 3] / 255]
}

function gradient(stops: { position: number; color: number[] }[], x: number) {
  const right = stops.findIndex(s => s.position > x)
  if (right < 0) return stops.at(-1)?.color ?? black
  if (right === 0) return stops[0].color
  const a = stops[right - 1], b = stops[right]
  return a.color.map((c, i) => mix(c, b.color[i], (x - a.position) / (b.position - a.position)))
}

function normalize(x: number, y: number, z: number) {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

const presets = measuredPresets as unknown as Record<string, [Pixel, number, number]>

function buildKernel(node: MaterialNode, port: string, size: number, graphSeed: number, inputs: Record<string, Texture | FloatTexture>, directX: boolean, source?: Texture) {
  const value = (key: string) => node.params[key]?.value ?? definitions[node.kind].params[key]?.value
  const num = (key: string, fallback: number, min = -10000, max = 10000) => {
    const v = value(key)
    return bounded(typeof v === 'number' && Number.isFinite(v) ? v : fallback, min, max)
  }
  const str = (key: string, fallback: string) => {
    const v = value(key)
    return typeof v === 'string' ? v : fallback
  }
  const vec = (key: string, fallback: Pixel) => {
    const v = value(key)
    return Array.isArray(v) && v.length === fallback.length && v.every(n => typeof n === 'number' && Number.isFinite(n)) ? v as number[] : fallback
  }
  const integer = (key: string, fallback: number, max = 192) => Math.round(num(key, fallback, 1, max))
  const seed = (num('seed', 0, 0, 4294967295) + graphSeed) >>> 0
  const tiling = str('tiling_mode', 'Both (Seamless)')
  const wrapX = tiling.startsWith('Both') || tiling.startsWith('Horizontal')
  const wrapY = tiling.startsWith('Both') || tiling.startsWith('Vertical')
  const pix = (key: string, x: number, y: number, fallback?: Pixel) => sample(inputs[key], size,
    wrapX ? x : bounded(x, 0, 1 - .5 / size), wrapY ? y : bounded(y, 0, 1 - .5 / size), fallback)
  const depth = (key: string, x: number, y: number) => luminance(pix(key, x, y))
  const input = (x: number, y: number) => pix('input', x, y)
  const res = 1 / size
  const context: KernelContext = { kind: node.kind, port, seed, resolution: size, number: num, integer, string: str, value,
    sample: pix, has: key => Boolean(inputs[key]) }

  switch (node.kind) {
    case 'type_text':
    case 'image_import':
    case 'path':
      return (x: number, y: number) => sample(source, size, x, y)
    case 'simplex_noise': {
      const scale = integer('scale', 6), octaves = integer('octaves', 3, 8), persistence = num('persistence', .5, .01, 1)
      return (x: number, y: number) => {
        let sum = 0, total = 0, amp = 1, period = scale
        for (let i = 0; i < octaves; i++, amp *= persistence, period *= 2) {
          const a = x * period, b = y * period, s = seed + i * 19
          sum += amp * mix(mix(simplex(a, b, s), simplex(a - period, b, s), smooth(x)),
            mix(simplex(a, b - period, s), simplex(a - period, b - period, s), smooth(x)), smooth(y))
          total += amp
        }
        return gray(sum / total)
      }
    }
    case 'uniform_color': {
      const color = vec('color', white)
      return () => color
    }
    case 'perlin_noise':
    case 'clouds':
    case 'fractal_sum':
    case 'anisotropic_noise': {
      const scale = integer('scale', 8), nx = integer('scale_x', scale), ny = integer('scale_y', scale)
      const octaves = integer('octaves', node.kind === 'clouds' ? 5 : 3, 8)
      const gain = num('gain', num('persistence', num('softness', .5)), 0, 1)
      return (x: number, y: number) => gray(fractal(x, y, nx, ny, seed, octaves, gain))
    }
    case 'voronoi': {
      const scale = integer('scale', 8), jitter = num('jitter', .85, 0, 1), mode = str('mode', 'F1')
      return (x: number, y: number) => gray(cells(x, y, scale, jitter, seed, mode))
    }
    case 'tile_generator': {
      const columns = integer('columns', 6), rows = integer('rows', 6), offset = num('offset', .5)
      const gap = num('gap', .02, 0, .4), bevel = num('bevel', .08, .001, .5)
      const jitter = num('luminance_jitter', 0, 0, 1), sizes = num('size_jitter', 0, 0, .35)
      const herringbone = str('layout', 'Brick') === 'Herringbone'
      return (x: number, y: number) => {
        let u = x * columns, v = y * rows
        if (herringbone) {
          const a = x * columns + y * columns, b = y * columns - x * columns
          const flipped = modulo(Math.floor(a) + Math.floor(b), 2) === 1
          u = flipped ? b / 2 : a / 2
          v = flipped ? a * 2 : b * 2
        } else u += modulo(Math.floor(v), 2) * offset
        const j = modulo(Math.floor(v), herringbone ? columns * 2 : rows)
        const i = modulo(Math.floor(u), columns)
        const fu = fract(u), fv = fract(v)
        const distance = Math.min(fu, fv, 1 - fu, 1 - fv)
        const inset = gap + hash(i, j, seed + 1) * sizes
        return gray(smooth(clamp((distance - inset) / bevel)) * (1 - jitter * hash(i, j, seed)))
      }
    }
    case 'blend': {
      const mode = str('mode', 'Copy'), opacity = num('opacity', 1, 0, 1)
      return (x: number, y: number) => {
        const base = pix('base', x, y), over = pix('blend', x, y)
        const weight = opacity * (inputs.mask ? depth('mask', x, y) : 1)
        return base.map((a, i) => {
          const b = over[i]
          if (i === 3) return mix(a, b, weight)
          switch (mode) {
            case 'Multiply': return mix(a, a * b, weight)
            case 'Overlay': return mix(a, a < .5 ? 2 * a * b : 1 - 2 * (1 - a) * (1 - b), weight)
            case 'Add': return a + b * weight
            case 'Subtract': return a - b * weight
            case 'Max': return mix(a, Math.max(a, b), weight)
            case 'Min': return mix(a, Math.min(a, b), weight)
            case 'Screen': return mix(a, 1 - (1 - a) * (1 - b), weight)
            default: return mix(a, b, weight)
          }
        })
      }
    }
    case 'levels': {
      const low = num('in_low', 0), high = num('in_high', 1), gamma = num('gamma', 1, .01, 10)
      const outLow = num('out_low', 0), outHigh = num('out_high', 1)
      return (x: number, y: number) => input(x, y).map((p, i) => i === 3 ? p : mix(outLow, outHigh, clamp((p - low) / Math.max(.001, high - low)) ** (1 / gamma)))
    }
    case 'invert':
      return (x: number, y: number) => input(x, y).map((p, i) => i === 3 ? p : 1 - p)
    case 'threshold': {
      const threshold = num('threshold', .5)
      return (x: number, y: number) => gray(depth('input', x, y) >= threshold ? 1 : 0)
    }
    case 'gradient_map': {
      const v = value('gradient')
      const stops = (Array.isArray(v) ? v : []).filter(s => Number.isFinite(s?.position) && Array.isArray(s?.color) && s.color.length === 4 && s.color.every(Number.isFinite)).slice(0, 64)
        .sort((a, b) => a.position - b.position)
      return (x: number, y: number) => stops.length ? gradient(stops, depth('input', x, y)) : input(x, y)
    }
    case 'material_preset': {
      const [color, roughness, metal] = presets[str('preset', 'Brick')] ?? presets.Brick
      const amount = num('amount', 1, 0, 1)
      if (port === 'metallic') return (x: number, y: number) => gray(inputs.metallic ? mix(depth('metallic', x, y), metal, amount) : metal)
      if (port === 'roughness') return (x: number, y: number) => gray(inputs.roughness ? mix(depth('roughness', x, y), roughness, amount) : roughness)
      return (x: number, y: number) => pix('base_color', x, y, color).map((p, i) => mix(p, color[i], amount))
    }
    case 'directional_blur': {
      const angle = num('angle', 0) * Math.PI / 180, radius = num('radius', .04, 0, .5)
      const dx = Math.cos(angle) * radius / 6, dy = Math.sin(angle) * radius / 6
      return (x: number, y: number) => {
        const result = [0, 0, 0, 0]
        for (let j = -6; j <= 6; j++) {
          const color = input(x + dx * j, y + dy * j)
          for (let k = 0; k < 4; k++) result[k] += color[k] * (7 - Math.abs(j)) / 49
        }
        return result
      }
    }
    case 'height_to_normal': {
      const strength = num('intensity', 1, 0, 20) * 5
      const sign = directX || str('format', '') === 'DirectX' ? -1 : 1
      return (x: number, y: number) => {
        const dx = depth('input', x - res, y) - depth('input', x + res, y)
        const dy = depth('input', x, y + res) - depth('input', x, y - res)
        return [...normalize(dx * strength, dy * strength * sign, 1).map(n => .5 + .5 * n), 1]
      }
    }
    case 'height_to_ao':
    case 'bevel': {
      const bevel = node.kind === 'bevel'
      const radius = bevel ? num('distance', .02, .001, .15) : num('radius', .007, .001, .1)
      const intensity = num(bevel ? 'convexity' : 'intensity', 1, .01, 8)
      return (x: number, y: number) => {
        const center = depth('input', x, y)
        const around = [depth('input', x + radius, y), depth('input', x - radius, y), depth('input', x, y + radius), depth('input', x, y - radius)]
        const average = (around[0] + around[1] + around[2] + around[3]) / 4
        return gray(bevel ? mix(center, average, clamp(intensity * .65)) : 1 - Math.max(0, average - center) * intensity)
      }
    }
    case 'warp': {
      const amount = num('amount', .04, -1, 1)
      return (x: number, y: number) => input(x + (depth('intensity', x + res, y) - depth('intensity', x - res, y)) * amount,
        y + (depth('intensity', x, y + res) - depth('intensity', x, y - res)) * amount)
    }
    case 'thread_shape': {
      const plies = integer('plies', 3, 16)
      return (x: number, y: number) => {
        const t = fract(x + y) * plies
        return gray(port === 'ply_id' ? Math.floor(t) / plies : Math.sqrt(Math.max(0, 1 - (2 * fract(t) - 1) ** 2)))
      }
    }
    case 'fabric_generator': {
      const columns = integer('columns', 24), rows = integer('rows', 24), weave = str('weave_type', 'Plain Weave')
      return (x: number, y: number) => {
        const u = fract(x * columns), v = fract(y * rows)
        const i = Math.floor(x * columns), j = Math.floor(y * rows)
        const warp = weave === 'Plain Weave' ? (i + j) % 2 === 0 : modulo(i - j, 4) < 2
        const section = warp ? u : v
        const profile = Math.sqrt(Math.max(0, 1 - ((section - .5) * 2.15) ** 2))
        const detail = depth(port === 'ply_id' ? 'fiber_ply_id' : 'fiber', section, warp ? y : x)
        return gray(port === 'ply_id' ? (warp ? .5 : 0) + detail * .5 : profile * (.55 + detail * .25) + (warp ? .12 : .035))
      }
    }
    case 'block_shift': {
      const columns = integer('columns', 12), rows = integer('rows', 12), amount = num('amount', .25, 0, 1)
      const offset = num('max_offset', .08, 0, 1), direction = str('direction', 'Both')
      return (x: number, y: number) => {
        const i = Math.floor(x * columns), j = Math.floor(y * rows)
        if (hash(i, j, seed) >= amount) return pix('image', x, y)
        return pix('image', x + (direction === 'Vertical' ? 0 : (hash(i, j, seed + 1) * 2 - 1) * offset),
          y + (direction === 'Horizontal' ? 0 : (hash(i, j, seed + 2) * 2 - 1) * offset))
      }
    }
    case 'channel_split': {
      const offsets = [vec('offset_r', [.015, 0]), vec('offset_g', [0, 0]), vec('offset_b', [-.015, 0])]
      const strength = num('strength', 1, 0, 1)
      return (x: number, y: number) => [...offsets.map(([dx, dy], i) => pix('image', x + dx * strength, y + dy * strength)[i]), pix('image', x, y)[3]]
    }
    case 'ordered_dither': {
      const pattern = str('pattern', 'Bayer 4x4')
      const matrix = ditherMatrixSize(pattern), count = Math.ceil(integer('cells', 96, 1024) / matrix) * matrix
      const levels = integer('levels', 5, 64) - 1 || 1
      const spread = num('spread', .8, 0, 2), perChannel = str('mode', 'Luminance') === 'Per Channel'
      const bias = num('bias', 0, -.5, .5)
      return (x: number, y: number) => {
        const i = Math.floor(x * count), j = Math.floor(y * count)
        const threshold = ditherThreshold(pattern, i, j, seed)
        const p = pix('image', x, y)
        const quantize = (v: number) => clamp(Math.round(v * levels + (threshold - .5 + bias) * spread) / levels)
        const luma = luminance(p), ratio = luma > .0001 ? quantize(luma) / luma : 0
        return p.map((v, k) => k === 3 ? v : perChannel ? quantize(v) : luma > .0001 ? v * ratio : quantize(luma))
      }
    }
    case 'panel_layout': {
      const division = integer('grid_div', 4, 30)
      const columns = Math.max(2, Math.round(division * .75)), rows = Math.max(2, Math.round(division * .5))
      const gap = num('gap', .01, 0, .12)
      return (x: number, y: number) => {
        const v = y * rows, row = Math.floor(v)
        const u = x * columns + row % 2 * .5
        const distance = Math.min(fract(u) / columns, (1 - fract(u)) / columns, fract(v) / rows, (1 - fract(v)) / rows)
        if (port === 'panel_id' || port === 'panel_index') return gray(hash(modulo(Math.floor(u), columns), row, seed))
        if (port === 'uv_u') return gray(fract(u))
        if (port === 'uv_v') return gray(fract(v))
        if (port === 'seam') return gray(clamp(1 - distance / Math.max(gap, res)))
        return gray(clamp((distance - gap / 2) * 12))
      }
    }
    case 'bevel_profile': {
      const width = num('width', .006, .0001, .5) * 12, amount = num('depth', .5, 0, 1)
      const preset = str('preset', 'Round')
      const wall = num('wall', .35, 0, 1)
      return (x: number, y: number) => {
        const distance = clamp(depth('sdf', x, y) / width)
        const profile = preset === 'Round' ? Math.sqrt(1 - (1 - distance) ** 2) : distance
        if (port === 'u') return gray(distance)
        if (port === 'edge') return gray(1 - distance)
        if (port === 'top') return gray(Number(distance >= 1))
        return gray(amount * mix(profile, distance > 0 ? 1 : 0, wall))
      }
    }
    case 'fasteners': {
      const spacing = num('spacing', .045, .005, .5), radius = num('head_radius', .0055, .001, .06)
      const height = num('head_height', .22, 0, 1), missing = num('missing', .04, 0, 1)
      const kind = str('kind', 'Rivet Dome')
      const along = Math.max(2, Math.round(1 / spacing))
      return (x: number, y: number) => {
        const row = Math.round(y * 3), column = Math.floor(x * along)
        const dx = (fract(x * along) - .5) / along, dy = y - row / 3 - .012
        const nearPath = !inputs.path || depth('path', x, y) < .24
        const distance = kind === 'Hex Bolt' ? Math.max(Math.abs(dy), Math.abs(dx) * .866 + Math.abs(dy) * .5) : Math.hypot(dx, dy)
        const shape = !nearPath || hash(column, modulo(row, 3), seed) < missing ? 0 : Math.max(0, 1 - distance / radius)
        const profile = kind === 'Rivet Dome' ? Math.sqrt(shape) : Math.min(1, shape * 3)
        return gray(port === 'fastener_id' ? (shape > 0 ? hash(column, row, seed) : 0) : port === 'mask' ? Number(shape > 0) : depth('base', x, y) + profile * height)
      }
    }
    case 'edge_wear': {
      const amount = num('amount', .45, 0, 1)
      return (x: number, y: number) => {
        const sdf = depth('sdf', x, y), wear = clamp(1 - Math.abs(sdf - .085) * 17) * amount * noise(x, y, 96, 96, seed)
        return gray(port === 'wear' ? wear : port === 'cavity' ? clamp(1 - sdf * 24) : depth('height', x, y) - wear)
      }
    }
    default:
      return extraKernel(context) ?? spatialKernel(context) ?? input
  }
}

export type Selection = { id: number; port: string }
export type RenderOverrides = { processed: ReadonlySet<number>; maps: FloatMaps }
export type VectorOutputs = { trace?: VectorTrace; simplify?: PathSimplify; path?: VectorPath }
export function renderGraph(graph: Graph, size: number, selected?: Selection, precision?: false, sources?: MaterialMaps, overrides?: RenderOverrides, vectors?: VectorOutputs): MaterialMaps
export function renderGraph(graph: Graph, size: number, selected: Selection | undefined, precision: true, sources?: MaterialMaps, overrides?: RenderOverrides, vectors?: VectorOutputs): FloatMaps
export function renderGraph(graph: Graph, size: number, selected?: Selection, precision = false, sources: MaterialMaps = {}, overrides?: RenderOverrides, vectors?: VectorOutputs) {
  const maps: Record<string, Texture | FloatTexture> = {}
  const textures: Record<string, Texture | FloatTexture> = {}
  const outgoing = new Map<string, number>()
  const incoming = new Map<number, typeof graph.connections>()
  const paths = new Map<number, VectorPath>()
  const scalePixels = (pixels: Texture) => precision ? Float32Array.from(pixels, c => c / 255) : pixels
  for (const link of graph.connections) {
    const key = link.from_node + ':' + link.from_port
    outgoing.set(key, (outgoing.get(key) ?? 0) + 1)
    const links = incoming.get(link.to_node) ?? []
    links.push(link)
    incoming.set(link.to_node, links)
  }
  for (const id of orderedNodes(graph)) {
    const node = graph.nodes[id]
    const links = incoming.get(id) ?? []
    const inputs = Object.fromEntries(links.map(l => [l.to_port, textures[l.from_node + ':' + l.from_port]]))
    const vectorInput = links.find(link => link.to_port === 'input' && link.from_port === 'path')
    const incomingPath = vectorInput ? paths.get(vectorInput.from_node) : undefined
    const getParam = (key: string) => node.params[key]?.value ?? definitions[node.kind].params[key]?.value
    const number = (key: string, fallback: number) => {
      const value = getParam(key)
      return typeof value === 'number' && Number.isFinite(value) ? value : fallback
    }
    let path: VectorPath | undefined
    if (node.kind === 'path') {
      const value = getParam('path')
      path = validPath(value) ? value : emptyPath
    } else if (node.kind === 'image_trace') {
      const source = inputs.image
      if (source) {
        const pixels = source instanceof Float32Array ? Uint8ClampedArray.from(source, c => c * 255) : source
        const trace = vectors?.trace ?? traceContours
        path = trace(pixels, size, size, {
          threshold: clamp(number('threshold', .5)), invert: getParam('invert') === true,
          policy: Math.max(0, ['Minority', 'Majority', 'Black', 'White', 'Left', 'Right'].indexOf(String(getParam('turn_policy')))),
          despeckle: Math.max(0, Math.min(100000, Math.round(number('despeckle', 2)))),
          alphaMax: bounded(number('alpha_max', 1), 0, 3), optimize: getParam('optimize') !== false, tolerance: bounded(number('opt_tolerance', .2), 0, 10),
        })
      } else path = emptyPath
    } else if (node.kind === 'path_simplify') {
      path = incomingPath ? (vectors?.simplify ?? simplifyVector)(incomingPath, bounded(number('tolerance', .002), 0, 1)) : emptyPath
    }
    if (path) {
      paths.set(id, path)
      if (vectors && selected?.id === id) vectors.path = path
    }
    if (node.kind.startsWith('output_')) {
      if (inputs.input) maps[node.kind.slice(7)] = inputs.input
      if (selected?.id === id && inputs.input) maps.node = inputs.input
    } else for (const port of definitions[node.kind].outputs) {
      const key = id + ':' + port
      const show = selected?.id === id && selected.port === port
      if (!outgoing.has(key) && !show) continue
      if (path && (port === 'path' || port === 'preview_mask')) {
        const pixels = scalePixels(rasterizePath(path, size, undefined, port === 'preview_mask' && node.kind === 'path'))
        if (outgoing.has(key)) textures[key] = pixels
        if (show) maps.node = pixels
        continue
      }
      if (incomingPath && node.kind === 'path_to_mask') {
        const width = getParam('mode') === 'Outline' ? bounded(number('outline_width', .015), .0001, 1) : undefined
        const pixels = scalePixels(rasterizePath(incomingPath, size, width))
        if (outgoing.has(key)) textures[key] = pixels
        if (show) maps.node = pixels
        continue
      }
      if (overrides?.processed.has(id)) {
        const computed = overrides.maps[key]
        if (computed) {
          const pixels = precision ? computed : Uint8ClampedArray.from(computed, value => value * 255)
          if (outgoing.has(key)) textures[key] = pixels
          if (show) maps.node = pixels
        }
        continue
      }
      const pixels = precision ? new Float32Array(size * size * 4) : new Uint8ClampedArray(size * size * 4)
      const scale = precision ? 1 : 255
      const kernel = buildKernel(node, port, size, graph.settings.seed, inputs, graph.settings.normal_format === 'DirectX', sources[id])
      for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
        const p = kernel((x + .5) / size, (y + .5) / size)
        pixels[i] = clamp(p[0]) * scale
        pixels[i + 1] = clamp(p[1]) * scale
        pixels[i + 2] = clamp(p[2]) * scale
        pixels[i + 3] = clamp(p[3]) * scale
      }
      if (outgoing.has(key)) textures[key] = pixels
      if (show) maps.node = pixels
    }
    for (const link of links) {
      const key = link.from_node + ':' + link.from_port
      const remaining = (outgoing.get(key) ?? 1) - 1
      if (remaining === 0) delete textures[key]
      outgoing.set(key, remaining)
    }
  }
  return maps
}

export function renderObject(maps: MaterialMaps, size: number, width: number, yaw: number, pitch: number, shape: string, directX: boolean) {
  const pixels = new Uint8ClampedArray(width * width * 4)
  const scale = width * .43
  const light = normalize(-.45, .6, .78)
  const half = normalize(light[0], light[1], light[2] + 1)
  const ca = Math.cos(pitch), sa = Math.sin(pitch)
  const co = Math.cos(yaw), si = Math.sin(yaw)
  for (let y = 0, i = 0; y < width; y++) for (let x = 0; x < width; x++, i += 4) {
    const sx = (x - width / 2) / scale, sy = (width / 2 - y) / scale
    const sq = sx * sx + sy * sy
    if (shape === 'plane' ? Math.max(Math.abs(sx), Math.abs(sy)) > 1 : sq > 1) continue
    const sz = shape === 'plane' ? 1 : Math.sqrt(1 - sq)
    const ry = sy * ca - sz * sa, rz = sy * sa + sz * ca
    const u = shape === 'plane' ? .5 + sx * .499 + yaw / 4 : .5 + Math.atan2(sx * co + rz * si, rz * co - sx * si) / (2 * Math.PI)
    const v = shape === 'plane' ? .5 - sy * .499 + pitch / 4 : .5 - Math.asin(bounded(ry, -1, 1)) / Math.PI
    const color = sample(maps.base_color, size, u, v, [.55, .57, .6, 1])
    const normal = sample(maps.normal, size, u, v, [.5, .5, 1, 1])
    const roughness = sample(maps.roughness, size, u, v, [.55])[0]
    const metallic = sample(maps.metallic, size, u, v)[0]
    const ao = sample(maps.ambient_occlusion, size, u, v, white)[0]
    const emissive = sample(maps.emissive, size, u, v)
    const n = normalize((shape === 'plane' ? 0 : sx) + (normal[0] - .5) * .9, (shape === 'plane' ? 0 : sy) + (normal[1] - .5) * (directX ? -.9 : .9), sz)
    const diffuse = Math.max(0, n[0] * light[0] + n[1] * light[1] + n[2] * light[2])
    const specular = Math.max(0, n[0] * half[0] + n[1] * half[1] + n[2] * half[2]) ** (5 + (1 - roughness) ** 2 * 70)
    for (let c = 0; c < 3; c++) pixels[i + c] = 255 * (color[c] * (.23 * ao + diffuse * (.82 - metallic * .43)) + specular * mix(.18, color[c] + .5, metallic) + emissive[c])
    pixels[i + 3] = 255 * color[3] * sample(maps.alpha, size, u, v, white)[0]
  }
  return pixels
}
