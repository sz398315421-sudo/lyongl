import originalBlueNoise from './upstream/blue-noise.json'

export type Pixel = readonly number[]
export type Kernel = (x: number, y: number) => Pixel
export type KernelContext = {
  kind: string; port: string; seed: number; resolution: number
  number: (key: string, fallback: number, min?: number, max?: number) => number
  integer: (key: string, fallback: number, max?: number) => number
  string: (key: string, fallback: string) => string
  value: (key: string) => unknown
  sample: (port: string, x: number, y: number, fallback?: Pixel) => Pixel
  has: (port: string) => boolean
}

export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export const gray = (x: number): Pixel => [x, x, x, 1]
export const luminance = (p: Pixel) => .2126 * p[0] + .7152 * p[1] + .0722 * p[2]
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const fract = (x: number) => x - Math.floor(x)
const tau = 2 * Math.PI
const hash = (x: number, y: number, seed: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1013904223)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function bayer(x: number, y: number, n: number) {
  let rank = 0
  for (let bit = 1; bit < n; bit <<= 1) {
    const a = x & bit ? 1 : 0, b = y & bit ? 1 : 0
    rank = rank * 4 + (a ^ b) * 2 + b
  }
  return (rank + .5) / (n * n)
}

const blueNoise = Uint8Array.from(atob(originalBlueNoise), character => character.charCodeAt(0))
export function ditherMatrixSize(pattern: string) {
  return pattern === 'Blue Noise' ? 64 : pattern === 'Bayer 8x8' ? 8 : pattern === 'Bayer 4x4' ? 4 : 2
}
export function ditherThreshold(pattern: string, x: number, y: number, seed: number) {
  if (pattern === 'Blue Noise') return blueNoise[((y + seed * 31) & 63) * 64 + ((x + seed * 17) & 63)] / 255
  return bayer(x, y, ditherMatrixSize(pattern))
}

function hsl(p: Pixel) {
  const [r, g, b] = p
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  const l = (max + min) / 2
  if (d < 1e-7) return [0, 0, l]
  const h = max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d
  return [fract(h / 6), d / (1 - Math.abs(2 * l - 1)), l]
}

function fromHsl(h: number, s: number, l: number, alpha: number) {
  const a = s * Math.min(l, 1 - l)
  const channel = (offset: number) => {
    const k = (offset + fract(h) * 12) % 12
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return [channel(0), channel(8), channel(4), alpha]
}

export function extraKernel({ kind, port, seed, resolution, number: n, integer: count, string: text, value, sample, has }: KernelContext): Kernel | undefined {
  const input: Kernel = (x, y) => sample('input', x, y)
  const light = (p: string, x: number, y: number) => luminance(sample(p, x, y))
  const l = (x: number, y: number) => light('input', x, y)
  const scale = 1 / resolution
  switch (kind) {
    case 'white_noise': {
      const nx = count('scale_x', 64), ny = count('scale_y', 64)
      return (x, y) => gray(hash(Math.floor(x * nx), Math.floor(y * ny), seed))
    }
    case 'gabor_noise': {
      const cells = count('cells', 12, 96), frequency = n('frequency', 5, .1, 200)
      const angle = n('angle', 0) * Math.PI / 180, spread = n('spread', .3, 0, 180) * Math.PI / 180
      const impulses = count('impulses', 3, 8)
      return (x, y) => {
        const ix = Math.floor(x * cells), iy = Math.floor(y * cells)
        let real = 0, imaginary = 0
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (let k = 0; k < impulses; k++) {
          const cx = (ix + i + cells) % cells, cy = (iy + j + cells) % cells
          const dx = x * cells - ix - i - hash(cx, cy, seed + k * 17)
          const dy = y * cells - iy - j - hash(cx, cy, seed + k * 17 + 1)
          const a = angle + (hash(cx, cy, seed + k * 17 + 2) - .5) * spread
          const phase = tau * (frequency * (Math.cos(a) * dx + Math.sin(a) * dy) + hash(cx, cy, seed + k * 17 + 3))
          const envelope = Math.exp(-10 * (dx * dx + dy * dy))
          real += Math.cos(phase) * envelope
          imaginary += Math.sin(phase) * envelope
        }
        if (port === 'phase') return gray(.5 + Math.atan2(imaginary, real) / tau)
        if (port === 'intensity') return gray(1 - Math.exp(-Math.hypot(real, imaginary)))
        if (port === 'phasor') return [.5 + real * .35, .5 + imaginary * .35, .5, 1]
        return gray(.5 + real * .35)
      }
    }
    case 'checker': {
      const cells = count('scale', 8)
      return (x, y) => gray((Math.floor(x * cells * 2) + Math.floor(y * cells * 2)) % 2)
    }
    case 'gradient_linear': {
      const angle = Number.parseInt(text('rotation', '0°'), 10)
      return (x, y) => gray(angle === 90 ? y : angle === 180 ? 1 - x : angle === 270 ? 1 - y : x)
    }
    case 'gradient_radial': {
      const radius = n('radius', .5, .001, 2)
      return (x, y) => gray(1 - Math.hypot(x - .5, y - .5) / radius)
    }
    case 'shape': {
      const shape = text('kind', 'Disc'), size = n('size', .7, .001, 4) * .5, sides = count('sides', 5, 48)
      const rotation = n('rotation', 0) * Math.PI / 180
      const sx = n('scale_x', 1, .001, 10), sy = n('scale_y', 1, .001, 10)
      const ox = n('offset_x', 0), oy = n('offset_y', 0), edge = Math.max(scale, n('softness', 0, 0, 1))
      const depth = n('point_depth', .45, .05, 1)
      return (x, y) => {
        const dx = (x - .5 - ox) / sx, dy = (y - .5 - oy) / sy
        const angle = Math.atan2(dy, dx) - rotation, r = Math.hypot(dx, dy)
        let d = size - r
        if (shape === 'Square') d = size - Math.max(Math.abs(Math.cos(angle) * r), Math.abs(Math.sin(angle) * r))
        if (shape === 'Polygon') d = size * Math.cos(Math.PI / sides) - r * Math.cos((fract(angle * sides / tau + .5) - .5) * tau / sides)
        if (shape === 'Star') d = size * mix(depth, 1, 1 - Math.abs(fract(angle * sides / tau + .5) * 2 - 1)) - r
        if (shape === 'Leaf') {
          const a = Math.cos(angle) * r / size, b = Math.sin(angle) * r / size
          d = size * ((1 - a * a) * n('leaf_width', .65, .05, 2) - Math.abs(b))
        }
        return gray(clamp(.5 + d / edge))
      }
    }
    case 'circular_pattern': {
      const copies = count('count', 8, 64), radius = n('radius', .3, 0, 1), stamp = n('stamp_size', .16, .001, 1)
      const start = n('start_angle', 0) * Math.PI / 180
      const ox = .5 + n('offset_x', 0), oy = .5 + n('offset_y', 0)
      const centers = Array.from({ length: copies }, (_, i) => {
        const angle = start + i * tau / copies
        return [ox + Math.cos(angle) * radius, oy + Math.sin(angle) * radius, angle]
      })
      return (x, y) => {
        let result = 0
        for (const [cx, cy, angle] of centers) {
          const dx = value('wrap') ? fract(x - cx + .5) - .5 : x - cx, dy = value('wrap') ? fract(y - cy + .5) - .5 : y - cy
          const a = value('align_to_tangent') ? angle + Math.PI / 2 : 0
          const u = (Math.cos(a) * dx + Math.sin(a) * dy) / stamp + .5
          const v = (-Math.sin(a) * dx + Math.cos(a) * dy) / stamp + .5
          if (u > 0 && u < 1 && v > 0 && v < 1) result = Math.max(result, has('stamp') ? light('stamp', u, v) : clamp((.5 - Math.hypot(u - .5, v - .5)) / scale))
        }
        return gray(result)
      }
    }
    case 'scattered_streaks': {
      const cells = count('cells', 14, 96), perCell = count('per_cell', 2, 5)
      const length = n('length', .6, .01, 4), width = n('width', .08, .003, 2)
      const angle = n('angle', 0) * Math.PI / 180, spread = n('angle_spread', 0) * Math.PI / 180
      return (x, y) => {
        const ix = Math.floor(x * cells), iy = Math.floor(y * cells)
        let best = 0, id = 0, along = 0, direction = angle
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (let k = 0; k < perCell; k++) {
          const cx = (ix + i + cells) % cells, cy = (iy + j + cells) % cells
          const r = (offset: number) => hash(cx, cy, seed + k * 21 + offset)
          const dx = x * cells - ix - i - r(0), dy = y * cells - iy - j - r(1)
          const a = angle + (r(2) - .5) * spread + (has('angle_map') ? light('angle_map', x, y) * tau : 0)
          const u = (dx * Math.cos(a) + dy * Math.sin(a)) / (length * mix(1, .3 + r(3), n('length_random', 0, 0, 1)))
          const v = ((-dx * Math.sin(a) + dy * Math.cos(a)) + u * u * n('bend', 0)) / width
          const h = clamp(1 - Math.hypot(u * 2, v * 2)) * mix(1, r(4), n('brightness_random', 0, 0, 1))
          if (h > best) { best = h; id = r(5); along = u + .5; direction = a }
        }
        return gray(port === 'streak_id' ? id : port === 'along' ? along : port === 'direction' ? fract(direction / tau) : port === 'mask' ? Number(best > 0) : best)
      }
    }
    case 'knit':
    case 'stitch': {
      const nx = count('wales', kind === 'knit' ? 16 : 12, 128), ny = count('courses', 21, 128)
      const thickness = n('thickness', .17, .01, .7), plies = count('plies', 3, 12)
      const style = text(kind === 'knit' ? 'preset' : 'stitch', '')
      return (x, y) => {
        const row = Math.floor(y * ny), col = Math.floor(x * nx)
        const u = fract(x * nx) - .5, v = fract(y * ny)
        const side = Math.sign(u)
        const bend = style === 'zigzag' ? .5 - Math.abs(v - .5) : .24 * Math.sin(Math.PI * v)
        const horizontal = kind === 'stitch' && (style === 'running' || style === 'bean')
        const distance = horizontal ? Math.hypot(Math.max(0, Math.abs(u) - .28), (v - .5) * 1.7) : Math.abs(Math.abs(u) - .08 - bend)
        const spread = clamp(1 - distance / thickness)
        const fiber = Math.cos(tau * (v * plies + u * (side < 0 ? plies : -plies))) * .1 + .9
        const id = hash(col, row, seed)
        if (port === 'mask') return gray(Number(spread > 0))
        if (port === 'ply_id') return gray(Math.floor(fract(v + u) * plies) / plies)
        if (port === 'direction') return gray(side < 0 ? .25 : .75)
        if (port === 'order') return gray(v)
        if (port.endsWith('_id') || port === 'stitch_type') return gray(id)
        return gray(Math.sqrt(spread) * fiber)
      }
    }
    case 'histogram_scan': {
      const position = n('position', .5, 0, 1), contrast = n('contrast', .5, 0, 1)
      return (x, y) => gray(clamp(.5 + (l(x, y) - position) / Math.max(.001, 1 - contrast)))
    }
    case 'clamp': {
      const low = n('low', 0), high = n('high', 1)
      return (x, y) => input(x, y).map((c, i) => i === 3 ? c : Math.max(low, Math.min(high, c)))
    }
    case 'grayscale_conversion':
      return (x, y) => gray(l(x, y))
    case 'curve': {
      const anchors = [0, .25, .5, .75, 1].map((v, i) => n('v' + i, v))
      return (x, y) => input(x, y).map((c, i) => {
        if (i === 3) return c
        const at = clamp(c) * 4, k = Math.min(3, Math.floor(at))
        return mix(anchors[k], anchors[k + 1], at - k)
      })
    }
    case 'hsl_adjust': {
      const hue = n('hue_shift', 0) / 360, sat = n('saturation', 1), level = n('lightness', 0)
      return (x, y) => { const p = input(x, y); const [h, s, l] = hsl(p); return fromHsl(h + hue, clamp(s * sat), clamp(l + level), p[3]) }
    }
    case 'color_match': {
      const amount = n('amount', 1, 0, 1), sat = n('saturation', 1, 0, 3)
      const average = (key: string) => {
        const sum = [0, 0, 0]
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
          const color = sample(key, (x + .5) / 8, (y + .5) / 8)
          for (let c = 0; c < 3; c++) sum[c] += color[c] / 64
        }
        return sum
      }
      const base = average('input'), target = average('reference')
      return (x, y) => input(x, y).map((c, i, p) => i === 3 ? c : mix(luminance(p), c, sat) + (target[i] - base[i]) * (has('reference') ? amount : 0))
    }
    case 'transform2d': {
      const a = n('rotation', 0) * Math.PI / 180
      const sx = n('scale_x', 1, .001, 128) * (value('flip_x') ? -1 : 1), sy = n('scale_y', 1, .001, 128) * (value('flip_y') ? -1 : 1)
      const ox = .5 + n('offset_x', 0), oy = .5 + n('offset_y', 0)
      return (x, y) => {
        const dx = x - ox, dy = y - oy
        return input((dx * Math.cos(a) + dy * Math.sin(a)) / sx + .5, (-dx * Math.sin(a) + dy * Math.cos(a)) / sy + .5)
      }
    }
    case 'directional_warp': {
      const angle = n('angle', 0) * Math.PI / 180, amount = n('amount', .1, -2, 2)
      return (x, y) => {
        const shift = (light('intensity', x, y) - .5) * amount
        return input(x + Math.cos(angle) * shift, y + Math.sin(angle) * shift)
      }
    }
    case 'blur':
    case 'slope_blur': {
      const slope = kind === 'slope_blur', radius = Math.max(scale, n('radius', .01, 0, .35))
      const strength = n('strength', 1, 0, 8), mode = text('mode', 'Blur')
      return (x, y) => {
        const dx = slope ? (light('control', x + scale, y) - light('control', x - scale, y)) * strength * radius : radius
        const dy = slope ? (light('control', x, y + scale) - light('control', x, y - scale)) * strength * radius : radius
        const p = input(x, y)
        const color = [0, 0, 0, 0]
        for (let i = 0; i < 8; i++) {
          const a = i * tau / 8, v = input(x + Math.cos(a) * dx, y + Math.sin(a) * dy)
          for (let j = 0; j < 4; j++) color[j] += (mode === 'Min' ? Math.min(p[j], v[j]) : mode === 'Max' ? Math.max(p[j], v[j]) : v[j]) / 8
        }
        return p.map((v, i) => mix(v, color[i], .8))
      }
    }
    case 'outline': {
      const width = Math.max(scale, n('width', .005, 0, .4)), threshold = n('threshold', .1, 0, 1)
      const invert = Boolean(value('invert')), softness = Math.max(.01, n('softness', .05, 0, 1))
      return (x, y) => {
        const center = l(x, y)
        const contrast = Math.max(...[l(x - width, y), l(x + width, y), l(x, y + width), l(x, y - width)].map(v => Math.abs(v - center)))
        const edge = clamp((contrast - threshold) / softness)
        return gray(invert ? 1 - edge : edge)
      }
    }
    case 'curvature_from_normal': {
      const amount = n('intensity', 1, 0, 20)
      return (x, y) => gray(.5 + amount * (input(x + scale, y)[0] - input(x - scale, y)[0] - input(x, y + scale)[1] + input(x, y - scale)[1]) / 2)
    }
    case 'channel_pack':
      return (x, y) => [light('r', x, y), light('g', x, y), light('b', x, y), has('a') ? light('a', x, y) : 1]
    case 'scanline_jitter': {
      const lines = count('lines', 64, 1024), amount = n('amount', .2, 0, 1), max = n('max_offset', .03, 0, 1)
      const vertical = text('orientation', 'Horizontal') === 'Vertical'
      return (x, y) => {
        const line = Math.floor((vertical ? x : y) * lines), mask = has('mask') ? light('mask', x, y) : 1
        const offset = hash(line, 0, seed) < amount ? (hash(line, 1, seed) * 2 - 1) * max * mask : 0
        return sample('image', x + (vertical ? 0 : offset), y + (vertical ? offset : 0))
      }
    }
    case 'data_corrupt': {
      const cols = count('columns', 12), rows = count('rows', 12), amount = n('amount', .2, 0, 1), effect = text('effect', 'Mix')
      return (x, y) => {
        const i = Math.floor(x * cols), j = Math.floor(y * rows), p = sample('image', x, y)
        if (hash(i, j, seed) >= amount * (has('mask') ? light('mask', x, y) : 1)) return p
        const selected = effect === 'Mix' ? ['Invert', 'Posterize', 'Channel Swap'][Math.floor(hash(i, j, seed + 1) * 3)] : effect
        if (selected === 'Channel Swap') return [p[1], p[2], p[0], p[3]]
        return p.map((v, index) => index === 3 ? v : selected === 'Invert' ? 1 - v : Math.round(v * 2) / 2)
      }
    }
    case 'dither_pattern':
    case 'palette_dither': {
      const pattern = text('pattern', 'Bayer 4x4'), dimension = count('cells', 96, 1024)
      const cols = count('cells_x', dimension, 1024), rows = count('cells_y', dimension, 1024)
      const entries = value('palette')
      const palette = Array.isArray(entries) ? entries.map(entry => entry.color).filter(Array.isArray) as number[][] : []
      const thickness = n('dot_size', .6, .01, 2), spread = n('spread', 1, 0, 2)
      return (x, y) => {
        const i = Math.floor(x * cols), j = Math.floor(y * rows)
        const d = pattern === 'Dot' ? Number(Math.hypot(fract(x * cols) - .5, fract(y * rows) - .5) * 2 < thickness)
          : ditherThreshold(pattern, i, j, seed)
        if (kind === 'dither_pattern') return gray(d)
        const p = sample('image', (i + .5) / cols, (j + .5) / rows)
        let nearest: Pixel = p, distance = Infinity
        for (const color of palette) {
          const bias = (d - .5) * spread * .25
          const error = (p[0] + bias - color[0]) ** 2 + (p[1] + bias - color[1]) ** 2 + (p[2] + bias - color[2]) ** 2
          if (error < distance) { nearest = color; distance = error }
        }
        return [nearest[0], nearest[1], nearest[2], p[3]]
      }
    }
  }
}
