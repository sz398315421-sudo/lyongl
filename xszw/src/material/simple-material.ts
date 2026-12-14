import { templates } from './material-presets'
import { definitions, orderedNodes, type Graph, type MaterialNode } from './graph'

type Control = {
  label: string
  id: number
  key: string
  range?: [number, number, number]
  options?: Record<string, string>
  stop?: number
  gray?: boolean
}

const slider = (label: string, id: number, key: string, min = 0, max = 1, step = .01): Control =>
  ({ label, id, key, range: [min, max, step] })
const tint = (label: string, id: number, stop?: number): Control =>
  ({ label, id, key: stop === undefined ? 'color' : 'gradient', stop })
const relief = (id: number) => slider('凹凸感', id, 'intensity', 0, 4, .05)
const matte = (id: number) => ({ ...slider('磨砂感', id, 'color'), gray: true })

export const controls: Record<string, Control[]> = {
  bricks: [
    tint('砖块颜色', 2), tint('砖缝颜色', 1),
    slider('每行砖数', 0, 'columns', 1, 24, 1), slider('砖墙行数', 0, 'rows', 1, 32, 1),
    slider('砖缝宽度', 0, 'gap', 0, .2, .005), slider('错位程度', 0, 'offset'),
    slider('色斑深浅', 5, 'opacity'), relief(6),
  ],
  metal: [
    { label: '金属种类', id: 4, key: 'preset', options: { 'Stainless Steel': '不锈钢', Gold: '黄金', Copper: '铜', Aluminum: '铝', Iron: '铁', Silver: '银' } },
    slider('拉丝方向', 1, 'angle', 0, 180, 1), slider('拉丝长度', 1, 'radius', 0, .22, .005),
    slider('纹路密度', 0, 'scale', 4, 64, 1), slider('金属原色占比', 4, 'amount'), relief(2),
  ],
  fabric: [
    tint('底线颜色', 4, 0), tint('亮线颜色', 4, 1), tint('交织颜色', 5, 1),
    { label: '编织方式', id: 1, key: 'weave_type', options: { 'Plain Weave': '平纹', Twill: '斜纹' } },
    slider('横线密度', 1, 'rows', 4, 80, 1), slider('竖线密度', 1, 'columns', 4, 80, 1),
    slider('混色比例', 6, 'opacity'), relief(7), matte(8),
  ],
  rock: [
    tint('石头暗部', 9, 0), tint('石头亮部', 9, 2), tint('苔藓颜色', 16),
    slider('石块密度', 0, 'scale', 2, 24, 1), slider('裂纹深浅', 8, 'opacity'),
    slider('苔藓浓度', 17, 'opacity'), relief(18), matte(19),
  ],
  wood: [
    tint('木板颜色', 1, 2), tint('木纹颜色', 10),
    { label: '铺设方式', id: 0, key: 'layout', options: { Herringbone: '人字拼', Grid: '直铺' } },
    slider('木板数量', 0, 'columns', 2, 24, 1), slider('板缝宽度', 0, 'gap', 0, .2, .005),
    slider('木纹密度', 6, 'scale_y', 2, 80, 1), slider('木纹深浅', 13, 'opacity'), relief(14), matte(16),
  ],
  panels: [
    tint('面板颜色', 8), tint('磨损颜色', 9), tint('铆钉颜色', 13),
    slider('分块密度', 0, 'grid_div', 4, 28, 1), slider('接缝宽度', 0, 'gap', 0, .05, .001),
    slider('铆钉大小', 4, 'head_radius', .002, .035, .0005), slider('磨损程度', 5, 'amount'), relief(6), matte(16),
  ],
  nature: [
    slider('纹理密度', 0, 'scale', 1, 32, 1), slider('扰动密度', 1, 'scale', 1, 32, 1),
    slider('流动幅度', 2, 'amount', 0, 2, .01), slider('流动方向', 2, 'angle', 0, 180, 1),
    relief(4), matte(5),
  ],
  glitch: [
    tint('暗部颜色', 1, 0), tint('主色', 1, 1), tint('亮部颜色', 1, 2),
    slider('色块密度', 0, 'scale', 1, 24, 1), slider('错位比例', 2, 'amount'),
    slider('错位距离', 2, 'max_offset', 0, .4, .01), slider('彩边强度', 3, 'strength'),
    slider('颜色层次', 4, 'levels', 2, 16, 1), slider('颗粒感', 4, 'spread', 0, 2, .05),
  ],
}

export function presetControls(preset: string, graph: Graph) {
  if (preset !== 'nature') return controls[preset]
  const stops = graph.nodes[3].params.gradient?.value
  const colors = Array.isArray(stops) ? stops.map((_, i) => tint('纹理色 ' + (i + 1), 3, i)) : []
  return [...colors, ...controls.nature]
}

export function setValue(graph: Graph, id: number, key: string, value: unknown): Graph {
  const node = graph.nodes[id]
  const param = node.params[key] ?? definitions[node.kind].params[key]
  const params = { ...node.params, [key]: { ...param, value } }
  return { ...graph, nodes: { ...graph.nodes, [id]: { ...node, params } } }
}

export const effects = [
  { id: 100, label: '划痕', kind: 'scattered_streaks', port: 'height', mode: 'Screen', params: { cells: 9, width: .09, length: 1.4, angle: -35, angle_spread: 25 } },
  { id: 102, label: '细颗粒', kind: 'white_noise', port: 'output', mode: 'Overlay', params: { scale_x: 110, scale_y: 110 } },
  { id: 104, label: '斑驳', kind: 'clouds', port: 'output', mode: 'Multiply', params: { scale: 5, softness: .7 } },
]

function effectOrder(graph: Graph) {
  const order = orderedNodes(graph)
  return effects.filter(e => graph.nodes[e.id]).sort((a,b) => order.indexOf(a.id + 1) - order.indexOf(b.id + 1))
}

// Use ordinary editable nodes. Only the base colour branch needs rewiring.
export function toggleEffect(graph: Graph, id: number): Graph {
  const nodes = { ...graph.nodes }
  const target = Number(Object.keys(nodes).find(key => nodes[key].kind === 'output_base_color'))
  const removed = new Set(effects.map(effect => effect.id + 1))
  const base = graph.connections.find(link => (link.to_node === target || (removed.has(link.to_node) && link.to_port === 'base')) && !removed.has(link.from_node))!
  const connections = graph.connections.filter(l => l.to_node !== target && !removed.has(l.to_node))
  let from = base.from_node, port = base.from_port
  const [x, y] = nodes[target].position
  const right = Math.max(...Object.values(nodes).filter(n => n !== nodes[target]).map(n => n.position[0]))
  const make = (kind: string, position: [number, number]): MaterialNode => ({ kind, position: [Math.min(50000, position[0]), Math.max(-50000, position[1])], params: structuredClone(definitions[kind].params) })
  const chain = effectOrder(graph).filter(e => e.id !== id)
  if (nodes[id]) {
    delete nodes[id]
    delete nodes[id + 1]
  } else {
    const effect = effects.find(item => item.id === id)!
    chain.push(effect)
    const source = make(effect.kind, [right + 210, y - 220])
    const blend = make('blend', [right + 420, y])
    for (const [key, value] of Object.entries(effect.params)) source.params[key].value = value
    blend.params.mode.value = effect.mode
    blend.params.opacity.value = .45
    nodes[id] = source
    nodes[id + 1] = blend
    nodes[target] = { ...nodes[target], position: [Math.min(50000, Math.max(x, right + 630)), y] }
  }
  for (const effect of chain) {
    connections.push({ from_node: from, from_port: port, to_node: effect.id + 1, to_port: 'base' },
      { from_node: effect.id, from_port: effect.port, to_node: effect.id + 1, to_port: 'blend' })
    from = effect.id + 1
    port = 'output'
  }
  connections.push({ from_node: from, from_port: port, to_node: target, to_port: 'input' })
  return { ...graph, nodes, connections }
}

// Recognise saved projects by topology, never by filename or a stale preset id.
export function simplePreset(graph: Graph) {
  const signature = (g: Graph) => g.connections.map(l => [l.from_node, l.from_port, l.to_node, l.to_port].join(':')).sort().join('|')
  return templates.find(example => {
    if (Object.entries(example.graph.nodes).some(([id, n]) => graph.nodes[id]?.kind !== n.kind)) return false
    let expected = example.graph
    for (const e of effectOrder(graph)) {
      if (graph.nodes[e.id].kind !== e.kind || graph.nodes[e.id + 1]?.kind !== 'blend' || graph.nodes[e.id + 1].params.mode?.value !== e.mode) return false
      expected = toggleEffect(expected, e.id)
    }
    if (Object.keys(graph.nodes).length !== Object.keys(expected.nodes).length || signature(graph) !== signature(expected)) return false
    return presetControls(example.id, graph).every(({ id, key, stop, gray }) => {
      const v = graph.nodes[id].params[key]?.value ?? definitions[graph.nodes[id].kind].params[key]?.value
      if (stop !== undefined) return Array.isArray(v) && Array.isArray(v[stop]?.color) && v[stop].color.length === 4 && v[stop].color.every(Number.isFinite)
      if (key === 'color') return Array.isArray(v) && v.length === 4 && v.every(Number.isFinite)
      return !gray && (typeof v === 'string' || Number.isFinite(v))
    })
  })
}
