import { getFitRect } from '../canvas-settings'
import { clamp, mix } from './model'
import type { Artboard, ImageSettings } from './model'
import type { ImageSource } from './image-source'

type SampledMatrix = {
  columns: number; rows: number
  rgba: Uint8ClampedArray
  values: Float32Array
  edges: Float32Array
  angles: Float32Array
}

const cache = new WeakMap<ImageSource, Map<string, SampledMatrix>>()

function luminance(r: number, g: number, b: number) { return .2126 * r + .7152 * g + .0722 * b }

export function imageRect(source: ImageSource, settings: ImageSettings, board: Artboard) {
  const fit = getFitRect(source, board, settings.fit)
  const width = fit.width * settings.zoom / 100, height = fit.height * settings.zoom / 100
  return { width, height, x: (board.width - width) / 2 + board.width * settings.x / 100,
    y: (board.height - height) / 2 + board.height * settings.y / 100 }
}

export function matrixRows(settings: ImageSettings, board: Artboard) {
  return settings.autoRows ? clamp(Math.round(settings.columns * board.height / board.width), 4, 200) : settings.rows
}

export function sampleMatrix(source: ImageSource, settings: ImageSettings, width: number, height: number, factor: number) {
  const { fit, zoom, x, y, blur, contrast, brightness, gamma, saturation, grid, invert } = settings
  const columns = clamp(Math.round(settings.columns * factor), 4, 200)
  const rows = clamp(Math.round(matrixRows(settings, { width, height }) * factor), 4, 200)
  const key = [columns, rows, width / height, fit, zoom, x, y, blur, contrast, brightness, gamma, saturation, grid, invert].join(':')
  let images = cache.get(source)
  if (!images) { images = new Map(); cache.set(source, images) }
  const hit = images.get(key)
  if (hit) return hit

  const stagger = grid === 'staggered'
  const raster = document.createElement('canvas')
  raster.width = stagger ? columns * 2 : columns
  raster.height = rows
  const ctx = raster.getContext('2d', { willReadFrequently: true })!
  const rect = imageRect(source, settings, { width, height })
  const sx = raster.width / width, sy = raster.height / height
  ctx.imageSmoothingQuality = 'high'
  if (blur) ctx.filter = 'blur(' + blur / 10 + 'px)'
  ctx.drawImage(source.surface, rect.x * sx, rect.y * sy, rect.width * sx, rect.height * sy)
  const pixels = ctx.getImageData(0, 0, raster.width, rows).data
  const rgba = new Uint8ClampedArray(columns * rows * 4)
  const values = new Float32Array(columns * rows)
  const contrastFactor = (100 + contrast) / (100 - contrast)
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const column = stagger ? i * 2 + (j & 1) : i
      const offset = (j * raster.width + column) * 4
      const index = j * columns + i
      const a = pixels[offset + 3]
      const bOffset = offset + 4
      const bAlpha = stagger && column + 1 < raster.width ? pixels[bOffset + 3] : 0
      const channels = [0, 1, 2].map(channel => {
        if (!stagger) return pixels[offset + channel]
        const first = pixels[offset + channel] * a
        const second = bAlpha ? pixels[bOffset + channel] * bAlpha : 0
        return (first + second) / Math.max(1, a + bAlpha)
      })
      const [r, g, b] = channels.map(v =>
        clamp(((v / 255 - .5) * contrastFactor + .5 + brightness / 100)) ** (1 / gamma))
      const gray = luminance(r, g, b)
      const rgb = [r, g, b].map(v => clamp(mix(gray, v, saturation / 100)))
      for (let channel = 0; channel < 3; channel++) {
        rgba[index * 4 + channel] = 255 * (invert ? 1 - rgb[channel] : rgb[channel])
      }
      rgba[index * 4 + 3] = stagger ? (a + bAlpha) / 2 : a
      values[index] = invert ? gray : 1 - gray
    }
  }

  const edges = new Float32Array(columns * rows), angles = new Float32Array(columns * rows)
  const value = (x: number, y: number) => {
    const i = clamp(y, 0, rows - 1) * columns + clamp(x, 0, columns - 1)
    return values[i] * rgba[i * 4 + 3] / 255
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = value(i + 1, j - 1) - value(i - 1, j - 1)
    const b = 2 * (value(i + 1, j) - value(i - 1, j))
    const c = value(i + 1, j + 1) - value(i - 1, j + 1)
    const dx = (a + b + c) / 4
    const dy = (value(i - 1, j + 1) + 2 * value(i, j + 1) + value(i + 1, j + 1)
      - value(i - 1, j - 1) - 2 * value(i, j - 1) - value(i + 1, j - 1)) / 4
    edges[j * columns + i] = Math.hypot(dx, dy)
    angles[j * columns + i] = Math.atan2(dy, dx) + Math.PI / 2
  }
  const result = { columns, rows, rgba, values, edges, angles }
  if (images.size >= 6) images.delete(images.keys().next().value!)
  images.set(key, result)
  return result
}

export function cellRandom(index: number, seed: number) {
  let value = Math.imul((seed ^ index) | 0, 0x9e3779b1)
  value = Math.imul(value ^ value >>> 16, 0x21f0aaad)
  return ((value ^ value >>> 15) >>> 0) / 4294967296
}
