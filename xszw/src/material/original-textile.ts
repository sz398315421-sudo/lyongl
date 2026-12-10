/// <reference types="@webgpu/types" />
import { definitions, orderedNodes, type Graph, type MaterialNode } from './graph'
import type { FloatMaps, RenderOverrides, Selection } from './render'
import common from './upstream/shaders/common.wgsl?raw'
import thread from './upstream/shaders/thread_shape.wgsl?raw'
import fabric from './upstream/shaders/fabric_generator.wgsl?raw'
import fractal from './upstream/shaders/fractal_sum.wgsl?raw'
import normal from './upstream/shaders/height_to_normal.wgsl?raw'
import gradient from './upstream/shaders/gradient_map.wgsl?raw'
import blend from './upstream/shaders/blend.wgsl?raw'
import uniform from './upstream/shaders/uniform_color.wgsl?raw'

const shaders: Record<string, string> = {
  thread_shape: thread, fabric_generator: fabric, fractal_sum: fractal,
  height_to_normal: normal, gradient_map: gradient, blend, uniform_color: uniform,
}
let context: Promise<GPUDevice | undefined> | undefined
const pipelines = new Map<string, Promise<GPUComputePipeline>>()
async function device() {
  context ??= (async () => {
    const adapter = await navigator.gpu?.requestAdapter()
    if (!adapter) return
    const device = await adapter.requestDevice()
    void device.lost.then(() => { pipelines.clear(); context = undefined })
    return device
  })().catch(() => undefined)
  return context
}
const outputNames = ['height', 'ply_id', 'fiber', 'mask']
const text = (node: MaterialNode, key: string) => node.params[key]?.value
function scalar(node: MaterialNode, key: string, fallback: number, min = -25000, max = 25000) {
  const value = text(node, key)
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
}
const tiling = (node: MaterialNode) => ({ 'Horizontal Only': 1, 'Vertical Only': 2, Off: 0 })[String(text(node, 'tiling_mode')) as 'Off'] ?? 3
const index = (node: MaterialNode, key: string, list: string[]) => Math.max(0, list.indexOf(String(text(node, key))))

function uniformBytes(length: number) {
  const bytes = new ArrayBuffer(length)
  const view = new DataView(bytes)
  const uint = (offset: number, n: number) => view.setUint32(offset, n, true)
  const float = (offset: number, n: number) => view.setFloat32(offset, n, true)
  return { bytes, uint, float }
}

// Ports Rust's uniform preparation only. The compute source is unmodified.
function packThread(size: number, node: MaterialNode) {
  const { bytes, uint, float } = uniformBytes(80)
  const n = (key: string, fallback: number, low?: number, high?: number) => scalar(node, key, fallback, low, high)
  const f = Math.fround
  const rows = Math.floor(n('threads', 4, 1, 512)), plies = Math.floor(n('plies', 2, 1, 32))
  const r0 = f(f(.5 * f(n('thickness', .8, 0, 1))) * f(1 / rows))
  const sign = text(node, 'ply_direction') === 'Z' ? -1 : 1
  const groups = Math.floor(n('cable_groups', 0, 0, 16)), cable = groups >= 2
  const packing = (radius: number, count: number) => {
    if (count <= 1) return [0, radius]
    const s = f(Math.sin(f(f(Math.PI) / count)))
    const r = f(radius / f(1 + f(1 / s)))
    return [f(r / s), r]
  }
  const turns = (angle: number, radius: number) => radius <= 1e-9 ? 1 : Math.max(1,
    Math.round(f(f(Math.tan(f(f(angle) * f(Math.PI / 180)))) / f(f(2 * f(Math.PI)) * radius))))
  const [bigA, groupRadius] = cable ? packing(r0, groups) : [0, r0]
  const [a, r] = packing(groupRadius, plies)
  const plyTurns = turns(n('twist_angle', 30, 0, 89), cable || plies > 1 ? a : r0)
  const mode = text(node, 'fiber_mode') ?? 'Balanced'
  let fiberSign = 0, fiberTurns = 0
  if (mode !== 'None' && r > 0) {
    fiberSign = a <= 1e-9 || mode === 'Crepe' ? sign : -sign
    fiberTurns = a <= 1e-9 ? plyTurns : Math.max(1, Math.round(f(f(f(mode === 'Crepe' ? f(1.6 * a) : a) * plyTurns) / r)))
  }
  const ints = [size, rows, plies, sign, plyTurns, n('fibers_per_ply', 7, 1, 32), Number(cable), groups,
    cable ? -sign : 1, cable ? turns(n('cable_angle', 25, 0, 89), bigA) : 0, n('seed', 1, 0, 4294967295), fiberSign]
  ints.forEach((value, i) => uint(i * 4, value))
  ;[r0, a, r, fiberTurns, n('fiber_depth', .12, 0, 1), bigA].forEach((value, i) => float(48 + i * 4, value))
  return bytes
}

function pack(size: number, node: MaterialNode): ArrayBuffer {
  if (node.kind === 'thread_shape') return packThread(size, node)
  const dimensions: Record<string, number> = { fabric_generator: 48, fractal_sum: 32, height_to_normal: 16, gradient_map: 176, blend: 16, uniform_color: 32 }
  const { bytes, uint, float } = uniformBytes(dimensions[node.kind])
  const n = (key: string, fallback: number, min?: number, max?: number) => scalar(node, key, fallback, min, max)
  uint(0, size)
  switch (node.kind) {
    case 'fabric_generator':
      uint(4, n('rows', 24, 1, 512)); uint(8, n('columns', 24, 1, 512))
      uint(12, n('seed', 0, 0, 4294967295))
      uint(16, index(node, 'weave_type', ['Plain Weave', 'Twill', 'Herringbone', 'Rib Knit', 'Stockinette']))
      float(20, n('thread_width', .85, 0, 1))
      uint(28, n('thread_group_size', 1, 1, 128)); uint(32, n('twill_count', 4, 1, 128)); uint(36, n('rib_width', 1, 1, 128))
      float(40, n('size_jitter', .06, 0, 1)); float(44, n('luminance_jitter', .1, 0, 1))
      break
    case 'fractal_sum':
      uint(4, Number(text(node, 'base') === 'Voronoi')); uint(8, n('scale', 4, 1, 512)); uint(12, n('octaves', 4, 1, 8))
      float(16, n('lacunarity', 2, 1, 4)); float(20, n('gain', .5, 0, 1))
      uint(24, n('seed', 0, 0, 4294967295)); uint(28, tiling(node))
      break
    case 'height_to_normal':
      float(4, n('intensity', 1, 0, 20)); uint(8, Number(text(node, 'format') === 'DirectX')); uint(12, tiling(node))
      break
    case 'gradient_map': {
      const value = text(node, 'gradient') ?? definitions.gradient_map.params.gradient.value
      const stops = (Array.isArray(value) ? value : []).filter(stop => Number.isFinite(stop?.position) && Array.isArray(stop.color) && stop.color.length === 4)
        .slice(0, 8).sort((a, b) => a.position - b.position)
      uint(4, Math.max(1, stops.length))
      stops.forEach(({ position, color }, i) => {
        float(16 + i * 4, position)
        color.forEach((channel: number, j: number) => float(48 + i * 16 + j * 4, channel))
      })
      break
    }
    case 'blend':
      uint(4, index(node, 'mode', ['Copy', 'Add', 'Subtract', 'Multiply', 'Screen', 'Overlay', 'Max', 'Min', 'Difference']))
      float(8, n('opacity', 1, 0, 1))
      break
    case 'uniform_color': {
      const color = text(node, 'color') ?? definitions.uniform_color.params.color.value
      if (Array.isArray(color)) color.slice(0, 4).forEach((value, i) => float(16 + i * 4, value))
      break
    }
  }
  return bytes
}

const half = (n: number) => {
  const sign = n & 32768 ? -1 : 1, exponent = (n >> 10) & 31, fraction = n & 1023
  return sign * (exponent === 0 ? fraction * 2 ** -24 : (1 + fraction / 1024) * 2 ** (exponent - 15))
}

export async function originalTextile(graph: Graph, size: number, selected?: Selection): Promise<RenderOverrides | undefined> {
  if (!Object.values(graph.nodes).some(node => node.kind === 'thread_shape' || node.kind === 'fabric_generator')) return
  const gpu = await device()
  if (!gpu) return
  const textures = new Map<string, GPUTexture>()
  const resources: { destroy: () => void }[] = []
  const processed = new Set<number>()
  const reads: { key: string; buffer: GPUBuffer }[] = []
  const makeTexture = (label: string) => {
    const texture = gpu.createTexture({ label, size: [size, size], format: 'rgba16float',
      usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC })
    resources.push(texture)
    return texture
  }
  async function dispatch(kind: string, bytes: ArrayBuffer, targets: GPUTexture[], encoder: GPUCommandEncoder) {
    if (!pipelines.has(kind)) pipelines.set(kind, gpu!.createComputePipelineAsync({
      layout: 'auto', compute: { module: gpu!.createShaderModule({ label: kind, code: common + '\n' + shaders[kind] }), entryPoint: 'main' },
    }))
    const pipeline = (await pipelines.get(kind))!
    const uniform = gpu!.createBuffer({ size: bytes.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    resources.push(uniform)
    gpu!.queue.writeBuffer(uniform, 0, bytes)
    const bindings = gpu!.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{
      binding: 0, resource: { buffer: uniform },
    }, ...targets.map((texture, i) => ({ binding: i + 1, resource: texture.createView() }))] })
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, bindings)
    pass.dispatchWorkgroups(Math.ceil(size / 8), Math.ceil(size / 8))
    pass.end()
  }
  gpu.pushErrorScope('validation')
  let scopeOpen = true
  try {
    const encoder = gpu.createCommandEncoder()
    const white = makeTexture('white mask')
    await dispatch('uniform_color', pack(size, { kind: 'uniform_color', position: [0, 0], params: { color: { type: 'Color', value: [1, 1, 1, 1] } } }), [white], encoder)
    for (const id of orderedNodes(graph)) {
      const node = graph.nodes[id]
      if (!Object.hasOwn(shaders, node.kind)) continue
      const links = graph.connections.filter(link => link.to_node === id)
      if (links.some(link => !textures.has(link.from_node + ':' + link.from_port))) continue
      const input = (port: string) => {
        const link = links.find(link => link.to_port === port)
        return link && textures.get(link.from_node + ':' + link.from_port)
      }
      if ((node.kind === 'blend' && (!input('base') || !input('blend')))
        || (['height_to_normal', 'gradient_map'].includes(node.kind) && !input('input'))) continue
      const outputs = node.kind === 'thread_shape' ? outputNames : node.kind === 'fabric_generator' ? ['output', 'ply_id'] : ['output']
      const destinations = outputs.map(port => makeTexture(id + ':' + port))
      let bindings = destinations
      if (node.kind === 'blend') bindings = [input('base')!, input('blend')!, input('mask') ?? white, ...destinations]
      if (['height_to_normal', 'gradient_map'].includes(node.kind)) bindings = [input('input')!, ...destinations]
      if (node.kind === 'fabric_generator') {
        let fiber = input('fiber'), plyId = input('fiber_ply_id')
        if (!fiber) {
          const defaults = outputNames.map(port => makeTexture('default ' + port))
          await dispatch('thread_shape', packThread(size, { kind: 'thread_shape', position: [0, 0], params: {
            threads: { type: 'Int', value: 1 }, plies: { type: 'Int', value: 1 },
            thickness: { type: 'Float', value: scalar(node, 'thread_width', .85, 0, 1) },
            fiber_mode: { type: 'Enum', value: 'None' },
          } }), defaults, encoder)
          fiber = defaults[0]
          plyId ??= defaults[1]
        }
        bindings = [fiber, destinations[0], plyId ?? white, destinations[1]]
      }
      const uniforms = pack(size, node)
      if (node.kind === 'height_to_normal' && graph.settings.normal_format === 'DirectX') new DataView(uniforms).setUint32(8, 1, true)
      await dispatch(node.kind, uniforms, bindings, encoder)
      outputs.forEach((port, i) => textures.set(id + ':' + port, destinations[i]))
      processed.add(id)
    }
    const needed = new Set(graph.connections.filter(link => !processed.has(link.to_node)).map(link => link.from_node + ':' + link.from_port))
    if (selected) needed.add(selected.id + ':' + selected.port)
    const stride = Math.ceil(size * 8 / 256) * 256
    for (const key of needed) {
      const texture = textures.get(key)
      if (!texture) continue
      const buffer = gpu.createBuffer({ size: stride * size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
      resources.push(buffer)
      encoder.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: stride, rowsPerImage: size }, [size, size])
      reads.push({ key, buffer })
    }
    gpu.queue.submit([encoder.finish()])
    scopeOpen = false
    const error = await gpu.popErrorScope()
    if (error) throw error
    await Promise.all(reads.map(({ buffer }) => buffer.mapAsync(GPUMapMode.READ)))
    const maps: FloatMaps = {}
    for (const { key, buffer } of reads) {
      const source = new Uint16Array(buffer.getMappedRange())
      const converted = new Float32Array(size * size * 4)
      for (let y = 0; y < size; y++) for (let x = 0; x < size * 4; x++) converted[y * size * 4 + x] = half(source[y * stride / 2 + x])
      maps[key] = converted
      buffer.unmap()
    }
    return { processed, maps }
  } catch (error) {
    if (scopeOpen) await gpu.popErrorScope().catch(() => undefined)
    console.warn('原版纺织着色器暂不可用。', error)
  } finally {
    resources.forEach(resource => resource.destroy())
  }
}
