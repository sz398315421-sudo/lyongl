import bricks from './upstream/bricks.json'
import metal from './upstream/brushed_metal.json'
import fabric from './upstream/fabric.json'
import glitch from './upstream/glitch_dither_demo.json'
import panels from './upstream/hardsurface_demo.json'
import rock from './upstream/rock.json'
import wood from './upstream/wooden_planks.json'
import upstreamDefs from './upstream/node-defs.json'
import { otherPorts } from './zh'

export type Param = { type: string; value: unknown }
export type MaterialNode = { kind: string; params: Record<string, Param>; position: [number, number]; label?: string }
export type Link = { from_node: number; from_port: string; to_node: number; to_port: string }
export type Graph = {
  xszw_preset?: string
  format_version: number
  settings: { resolution: number; seed: number; normal_format?: string; height_scale?: number }
  nodes: Record<string, MaterialNode>
  connections: Link[]
  comments: unknown
  frames: unknown
}

export const examples = [
  { id: 'bricks', name: '砖墙', data: bricks },
  { id: 'metal', name: '拉丝金属', data: metal },
  { id: 'fabric', name: '织物', data: fabric },
  { id: 'rock', name: '岩石', data: rock },
  { id: 'wood', name: '木板', data: wood },
  { id: 'panels', name: '硬表面', data: panels },
  { id: 'glitch', name: '故障抖色', data: glitch },
].map(({ id, name, data }) => ({ id, name, graph: data as unknown as Graph }))

export const channelLabels: Record<string, string> = {
  base_color: '基础色', height: '高度', normal: '法线', roughness: '粗糙度',
  metallic: '金属度', ambient_occlusion: '环境遮蔽', alpha: '透明度', emissive: '自发光', orm: '遮蔽、粗糙、金属合成',
}

const labels: Record<string, string> = {
  tile_generator: '砖块与拼板', uniform_color: '纯色', blend: '混合', clouds: '云状噪声',
  height_to_normal: '高度转法线', bevel: '倒角', height_to_ao: '高度转环境遮蔽',
  invert: '反相', material_preset: '材质预设', fractal_sum: '分形噪声', directional_blur: '方向模糊',
  levels: '色阶', thread_shape: '纱线截面', fabric_generator: '织物生成', gradient_map: '渐变映射',
  perlin_noise: '柏林噪声', block_shift: '块偏移', channel_split: '通道分离',
  ordered_dither: '有序抖色', panel_layout: '面板布局', bevel_profile: '倒角轮廓',
  fasteners: '紧固件', edge_wear: '边缘磨损', voronoi: '沃罗诺伊', threshold: '阈值',
  warp: '扭曲', anisotropic_noise: '各向异性噪声',
  gabor_noise: '加博噪声', simplex_noise: '单纯形噪声', white_noise: '白噪声', scattered_streaks: '散布线纹',
  shape: '形状', circular_pattern: '环形阵列', checker: '棋盘格', gradient_linear: '线性渐变', gradient_radial: '径向渐变',
  type_text: '文字', image_import: '图像导入', knit: '针织', stitch: '刺绣线迹', path: '路径', image_trace: '图像描摹',
  path_simplify: '简化路径', path_to_mask: '路径转蒙版', path_to_sdf: '路径转距离场', redistance: '重建距离场',
  blur: '模糊', histogram_scan: '直方图扫描', clamp: '限制范围', grayscale_conversion: '灰度转换', curve: '曲线',
  hsl_adjust: '色相饱和度', color_match: '颜色匹配', transform2d: '二维变换', directional_warp: '方向扭曲',
  outline: '轮廓', slope_blur: '坡度模糊', distance_spread: '距离扩散', distance_field: '距离场',
  shape_boolean: '形状布尔', curvature_from_normal: '法线转曲率', channel_pack: '通道打包',
  dither_pattern: '抖色图案', palette_dither: '调色板抖色', scanline_jitter: '扫描线抖动', data_corrupt: '数据损坏',
  ...Object.fromEntries(Object.entries(channelLabels).map(([key, label]) => ['output_' + key, label + '输出'])),
}

type Field = Param & { name: string; options?: string[] }
export type Definition = { label: string; name: string; family: string; params: Record<string, Param>; fields: Record<string, Field>; inputs: string[]; outputs: string[] }
const catalog = upstreamDefs as Record<string, { label: string; family: string; fields: Record<string, Field>; inputs: {id: string; type: string}[]; outputs: {id: string; type: string}[] }>
export const definitions: Record<string, Definition> = Object.fromEntries(Object.entries(catalog).map(([kind, def]) => [
  kind, { name: def.label, label: labels[kind] ?? def.label, family: def.family, fields: def.fields, params: Object.fromEntries(Object.entries(def.fields).map(([key, { type, value }]) => [key, { type, value }])), inputs: def.inputs.map(p => p.id), outputs: def.outputs.map(p => p.id) },
]))

for (const { graph } of examples) {
  for (const [id, node] of Object.entries(graph.nodes)) {
    const definition = definitions[node.kind]
    for (const [key, param] of Object.entries(node.params)) definition.params[key] ??= param
    for (const link of graph.connections) {
      if (link.from_node === Number(id) && !definition.outputs.includes(link.from_port)) definition.outputs.push(link.from_port)
      if (link.to_node === Number(id) && !definition.inputs.includes(link.to_port)) definition.inputs.push(link.to_port)
    }
  }
}

export type Socket = { id: number; side: 'inputs' | 'outputs'; port: string }

export function socketLink(a: Socket, b: Socket): Link {
  const [from, to] = a.side === 'outputs' ? [a, b] : [b, a]
  return { from_node: from.id, from_port: from.port, to_node: to.id, to_port: to.port }
}

// Walking upstream from an output (downstream from an input) finds every
// node that would close a cycle. Compute this once per gesture, not per frame.
export function wireTargets(graph: Graph, origin: Socket) {
  const forward = origin.side === 'outputs'
  const blocked = new Set([origin.id])
  for (const id of blocked) {
    for (const link of graph.connections) {
      if (forward && link.to_node === id) blocked.add(link.from_node)
      if (!forward && link.from_node === id) blocked.add(link.to_node)
    }
  }
  const isPath = (socket: Socket) => catalog[graph.nodes[socket.id].kind][socket.side]
    .find(p => p.id === socket.port)?.type === 'Path'
  const path = isPath(origin)
  return (target: Socket) => {
    if (target.side === origin.side) return forward ? '请连接输入端口' : '请连接输出端口'
    if (blocked.has(target.id)) return '不能形成循环连线'
    if (path !== isPath(target)) return '路径只能连接路径端口'
    return ''
  }
}

export function exampleProject(graph: Graph): Graph {
  const nodes = Object.fromEntries(Object.entries(graph.nodes).map(([id, node]) => [id, {
    ...node,
    position: [Math.round(node.position[0] * .83), Math.round(node.position[1] * .47)],
  } satisfies MaterialNode]))
  return { ...graph, nodes }
}

export const portLabels: Record<string, string> = {
  ...otherPorts,
  input: '输入', output: '输出', base: '底图', blend: '叠加', mask: '蒙版', intensity: '强度图',
  image: '图像', fiber: '纤维', fiber_ply_id: '股线编号', ply_id: '股线编号',
  panel_id: '面板编号', sdf: '距离场', path: '路径', wear: '磨损', cavity: '凹槽',
  ...channelLabels,
}

export function blankGraph(): Graph {
  return {
    format_version: 1, settings: { resolution: 512, seed: 0, normal_format: 'OpenGl', height_scale: .05 },
    nodes: { 0: { kind: 'output_base_color', params: {}, position: [360, 190] } },
    connections: [], frames: [], comments: [],
  }
}

export function orderedNodes(graph: Graph) {
  const order: number[] = []
  const marked = new Map<number, boolean>()
  const incoming = new Map<number, Link[]>()
  for (const link of graph.connections) {
    const links = incoming.get(link.to_node) ?? []
    links.push(link)
    incoming.set(link.to_node, links)
  }
  function visit(id: number) {
    if (marked.get(id) === false) throw new Error('节点连线不能形成循环。')
    if (marked.has(id)) return
    marked.set(id, false)
    for (const link of incoming.get(id) ?? []) visit(link.from_node)
    marked.set(id, true)
    order.push(id)
  }
  for (const id of Object.keys(graph.nodes)) visit(Number(id))
  return order
}

export function parseGraph(text: string): Graph {
  const graph: Graph = JSON.parse(text)
  if (graph?.format_version !== 1 || !graph.settings || !graph.nodes || Array.isArray(graph.nodes)
    || !Array.isArray(graph.connections)) throw new Error('请选择版本一的材质工程。')
  if (!Number.isInteger(graph.settings.resolution) || graph.settings.resolution < 1
    || !Number.isSafeInteger(graph.settings.seed) || graph.settings.seed < 0) throw new Error('工程中的分辨率或随机种子无效。')
  const entries = Object.entries(graph.nodes)
  if (entries.length > 100 || graph.connections.length > 800) throw new Error('每个工程最多支持 100 个节点和 800 条连线。')
  for (const [id, node] of entries) {
    if (!/^\d+$/.test(id) || String(Number(id)) !== id || !Number.isSafeInteger(Number(id))
      || !node || typeof node.kind !== 'string' || !node.params || typeof node.params !== 'object' || Array.isArray(node.params) || !Array.isArray(node.position)
      || node.position.length !== 2 || node.position.some(value => !Number.isFinite(value) || Math.abs(value) > 50000)) {
      throw new Error('工程中的节点数据无效。')
    }
    if (!Object.hasOwn(definitions, node.kind)) throw new Error(`网页版暂未支持节点 ${node.kind}。`)
    for (const param of Object.values(node.params)) {
      if (!param || typeof param.type !== 'string' || !Object.hasOwn(param, 'value')) throw new Error('工程中的节点参数无效。')
      if (param.type === 'Gradient' && (!Array.isArray(param.value) || param.value.length > 64
        || param.value.some(stop => !stop || !Number.isFinite(stop.position) || !Array.isArray(stop.color)
          || stop.color.length !== 4 || !stop.color.every(Number.isFinite)))) throw new Error('工程中的渐变参数无效。')
    }
  }
  const occupied = new Set<string>()
  for (const link of graph.connections) {
    if (!link || !Object.hasOwn(graph.nodes, link.from_node) || !Object.hasOwn(graph.nodes, link.to_node)
      || !definitions[graph.nodes[link.from_node].kind].outputs.includes(link.from_port)
      || !definitions[graph.nodes[link.to_node].kind].inputs.includes(link.to_port)) {
      throw new Error('工程中的连线引用了无效或暂未支持的端口。')
    }
    const target = link.to_node + ':' + link.to_port
    if (occupied.has(target)) throw new Error('同一输入只能连接一个输出。')
    occupied.add(target)
  }
  orderedNodes(graph)
  return graph
}
