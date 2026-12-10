import { zipSync } from 'fflate'
import { encodeExr, encodePng16 } from './encoders'
import type { Graph } from './graph'
import { renderGraph, type FloatMaps, type MaterialMaps, type VectorOutputs } from './render'
import { rasterSources } from './raster-sources'
import { originalTextile } from './original-textile'
import { originalTrace } from './vector-trace'
import type { VectorPath } from './vector-path'

export type TextureFormat = 'png8' | 'png16' | 'exr'

export type Job = {
  id: number
  graph: Graph
  size: number
  selected?: { id: number; port: string }
  export?: { channel?: string; preset: string; format: TextureFormat }
}
export type Result =
  | { id: number; maps: MaterialMaps; size: number; path?: VectorPath; engine?: 'gpu' | 'approximate' }
  | { id: number; file: Blob; extension: string }
  | { id: number; error: string }

const suffixes: Record<string, string> = {
  base_color: 'BaseColor', normal: 'Normal', height: 'Height', roughness: 'Roughness',
  metallic: 'Metallic', ambient_occlusion: 'AO', emissive: 'Emissive', alpha: 'Alpha', orm: 'ORM',
}

async function png(pixels: Uint8ClampedArray<ArrayBuffer>, size: number) {
  const canvas = new OffscreenCanvas(size, size)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('此浏览器无法编码贴图。')
  context.putImageData(new ImageData(pixels, size, size), 0, 0)
  return canvas.convertToBlob({ type: 'image/png' })
}

type Pixels = MaterialMaps[string] | FloatMaps[string]

async function encode(pixels: Pixels, size: number, format: TextureFormat): Promise<Blob> {
  if (pixels instanceof Float32Array) {
    if (format === 'exr') return new Blob([encodeExr(pixels, size)], { type: 'image/x-exr' })
    return new Blob([encodePng16(pixels, size)], { type: 'image/png' })
  }
  return png(pixels, size)
}

async function pack(maps: MaterialMaps | FloatMaps, size: number, preset: string, format: TextureFormat) {
  const images: Record<string, Uint8Array> = {}
  const extension = format === 'exr' ? 'exr' : 'png'
  for (const [key, pixels] of Object.entries(maps)) {
    if (preset === 'unreal' && ['ambient_occlusion', 'roughness', 'metallic'].includes(key)) continue
    const file = preset === 'painter' ? `${suffixes[key]}/${suffixes[key]}.${extension}` : `${suffixes[key]}.${extension}`
    images[file] = new Uint8Array(await (await encode(pixels, size, format)).arrayBuffer())
  }
  if (preset === 'unreal' && !maps.orm && (maps.ambient_occlusion || maps.roughness || maps.metallic)) {
    const orm = format === 'png8' ? new Uint8ClampedArray(size * size * 4) : new Float32Array(size * size * 4)
    const scale = format === 'png8' ? 255 : 1
    for (let i = 0; i < orm.length; i += 4) {
      orm[i] = maps.ambient_occlusion?.[i] ?? scale
      orm[i + 1] = maps.roughness?.[i] ?? scale * .5
      orm[i + 2] = maps.metallic?.[i] ?? 0
      orm[i + 3] = scale
    }
    images[`ORM.${extension}`] = new Uint8Array(await (await encode(orm, size, format)).arrayBuffer())
  }
  return new Blob([new Uint8Array(zipSync(images, { level: 0 }))], { type: 'application/zip' })
}

self.onmessage = async (event: MessageEvent<Job>) => {
  const { id, graph, size, selected } = event.data
  try {
    const sources = await rasterSources(graph, size)
    const textile = await originalTextile(graph, size, selected)
    const vectorEngine = Object.values(graph.nodes).some(node => node.kind === 'image_trace' || node.kind === 'path_simplify') ? await originalTrace() : undefined
    const vectors: VectorOutputs = vectorEngine ? { ...vectorEngine } : {}
    if (!event.data.export) {
      const maps = renderGraph(graph, size, selected, false, sources, textile, vectors)
      const buffers = [...new Set(Object.values(maps).map(pixels => pixels.buffer))]
      const engine = textile?.processed.size ? 'gpu' : Object.values(graph.nodes).some(n => n.kind === 'fabric_generator' || n.kind === 'thread_shape') ? 'approximate' : undefined
      self.postMessage({ id, maps, size, path: vectors.path, engine } satisfies Result, { transfer: buffers })
      return
    }
    const { channel, preset, format } = event.data.export
    const maps = format === 'png8' ? renderGraph(graph, size, selected, false, sources, textile, vectors) : renderGraph(graph, size, selected, true, sources, textile, vectors)
    if (!Object.keys(maps).length || (channel && !maps[channel])) throw new Error('请先将节点连到贴图输出。')
    const file = channel ? await encode(maps[channel], size, format) : await pack(maps, size, preset, format)
    self.postMessage({ id, file, extension: channel ? format === 'exr' ? 'exr' : 'png' : 'zip' } satisfies Result)
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : '材质渲染失败。' } satisfies Result)
  }
}
