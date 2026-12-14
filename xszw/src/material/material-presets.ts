import { blankGraph, definitions, examples, type Graph } from './graph'

const categories: Record<string, string> = {
  bricks: '砖瓦', wood: '木材', rock: '石材', metal: '金属',
  fabric: '织物', panels: '面板', glitch: '像素', nature: '自然',
}
export const materialCategories = Object.values(categories)
const color = (hex: string) => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).concat(1)
const ramp = (palette: string[], stops?: number[]) => palette.map((hex, i) => ({
  position: stops?.[i] ?? i / (palette.length - 1), color: color(hex),
}))

// Noise and directional distortion drive both the pigment and the relief.
function naturalGraph(): Graph {
  const graph = blankGraph()
  const kinds = ['fractal_sum', 'perlin_noise', 'directional_warp', 'gradient_map', 'height_to_normal',
    'uniform_color', 'output_base_color', 'output_normal', 'output_roughness', 'output_height']
  const positions = [[0,0],[0,300],[275,100],[560,0],[560,270],[560,540],[840,0],[840,270],[840,540],[560,-250]]
  kinds.forEach((kind, id) => {
    graph.nodes[id] = { kind, params: structuredClone(definitions[kind].params), position: positions[id] as [number, number] }
  })
  function link(from_node: number, to_node: number, to_port = 'input') {
    graph.connections.push({ from_node, from_port: 'output', to_node, to_port })
  }
  link(0,2); link(1,2,'intensity'); link(2,3); link(2,4); link(2,9)
  link(3,6); link(4,7); link(5,8)
  return graph
}

export const templates = [...examples, { id: 'nature', name: '自然纹理', graph: naturalGraph() }]
type Changes = Record<number, Record<string, unknown>>
function variant(family: string, id: string, name: string, changes: Changes, depth: number) {
  const graph = structuredClone(templates.find(t => t.id === family)!.graph)
  graph.xszw_preset = id
  graph.settings.height_scale = depth
  graph.settings.resolution = 512
  for (const [key, fields] of Object.entries(changes)) {
    const node = graph.nodes[key]
    for (const [field, value] of Object.entries(fields)) {
      const param = node.params[field] ?? definitions[node.kind].params[field]
      node.params[field] = { type: param.type, value }
    }
  }
  return { family, id, name, graph, category: categories[family] }
}

const brick = (id: string, name: string, face: string, grout: string, columns: number, rows: number, offset: number, gap: number, aging: number) =>
  variant('bricks', id, name, {
    0: { columns, rows, offset, gap, bevel: .045, size_jitter: aging * .08, luminance_jitter: aging },
    1: { color: color(grout) }, 2: { color: color(face) }, 5: { opacity: aging },
    6: { intensity: .65 }, 15: { opacity: aging }, 16: { distance: .01 }, 21: { amount: 0 },
  }, .025)

const wood = (id: string, name: string, tones: string[], columns: number, rows: number, grain: number, rough: string, herringbone = false) =>
  variant('wood', id, name, {
    0: { columns, rows, layout: herringbone ? 'Herringbone' : 'Grid', gap: .005, bevel: .018, offset: .5, luminance_jitter: .22 },
    1: { gradient: ramp(tones) }, 6: { scale_y: grain, octaves: 4 }, 9: { amount: .035 },
    10: { color: color(tones[0]) }, 13: { opacity: .94 }, 16: { color: color(rough) },
  }, .018)

const stone = (id: string, name: string, tones: string[], size: number, cracks: number, moss: number, rough: string) =>
  variant('rock', id, name, {
    0: { scale: size }, 4: { scale: size + 1 }, 5: { scale: size * 2 }, 8: { opacity: cracks },
    9: { gradient: ramp(tones, [0, .37, .8]) }, 17: { opacity: moss }, 18: { intensity: .8 },
    19: { color: color(rough) },
  }, .045)

const metal = (id: string, name: string, preset: string, scale: number, angle: number, radius: number, amount: number) =>
  variant('metal', id, name, {
    0: { scale }, 1: { angle, radius }, 2: { intensity: .25 }, 4: { preset, amount },
  }, .008)

const cloth = (id: string, name: string, tones: string[], rows: number, columns: number, twill: boolean, plies: number) =>
  variant('fabric', id, name, {
    0: { plies }, 1: { rows, columns, weave_type: twill ? 'Twill' : 'Plain Weave' },
    4: { gradient: ramp([tones[0], tones[2]]) }, 5: { gradient: ramp(tones) },
    6: { opacity: .65 }, 7: { intensity: .55 },
  }, .02)

const panel = (id: string, name: string, paint: string, seam: string, bolt: string, count: number, radius: number, wear: number) =>
  variant('panels', id, name, {
    0: { grid_div: count, gap: .016 }, 4: { head_radius: radius, spacing: .09 },
    5: { amount: wear }, 8: { color: color(paint) }, 9: { color: color(bolt) },
    10: { color: color(seam) }, 13: { color: color(bolt) }, 14: { opacity: .9 },
  }, .04)

const pixel = (id: string, name: string, tones: string[], scale: number, blocks: number, shift: number, levels: number) =>
  variant('glitch', id, name, {
    0: { scale }, 1: { gradient: ramp(tones) }, 2: { amount: shift, rows: blocks, columns: blocks },
    3: { strength: shift }, 4: { levels, cells: blocks * 6 },
  }, 0)

const nature = (id: string, name: string, tones: string[], points: number[], scale: number, warp: number, angle: number, strength: number) =>
  variant('nature', id, name, {
    0: { scale, octaves: 5, gain: .52 }, 1: { scale: 4, octaves: 3 },
    2: { amount: warp, angle }, 3: { gradient: ramp(tones, points) }, 4: { intensity: strength },
    5: { color: color('bbbbbb') },
  }, .022)

const originals = examples.map(e => ({ ...e, family: e.id, category: categories[e.id] }))

export const materialPresets = [
  originals[0],
  nature('jade', '青玉流纹', ['0b3935','307f6d','b2e9cf','ecfff3','4c8a73'], [0,.35,.49,.51,.7], 3, .72, 30, .25),
  wood('oak', '浅橡木', ['70471f','c29564','ffe1ad'], 2, 9, 42, 'aaaaaa'),
  stone('slate', '深灰板岩', ['181c23','414c5a','91a0a7'], 4, .52, 0, '999999'),
  metal('gold', '细拉丝金', 'Gold', 58, 0, .09, .83),
  cloth('linen', '本色亚麻', ['5c4937','d0b38d','fff4da'], 18, 22, false, 2),
  panel('hull', '星舰舱板', 'bcc9d1','253247','5b6b77', 9, .013, .3),
  pixel('arcade', '霓虹街机', ['090729','bc2897','59f2ff'], 5, 8, .55, 6),
  ...originals.slice(1),
  brick('subway', '白瓷面砖', 'f6f4ec', 'a5a8a8', 3, 7, .5, .025, .04),
  brick('indigo', '青砖古墙', '66737a','262e2e', 5, 14, .5, .04, .42),
  brick('mosaic', '海蓝马赛克', '32bdc7','d6f2ef', 15, 15, 0, .045, .35),
  brick('terra', '赤陶方砖', 'd7754a','f2c7a3', 5, 5, 0, .035, .22),
  brick('charcoal', '炭黑长砖', '393938','aaa395', 3, 16, .25, .015, .18),
  wood('walnut', '黑胡桃木', ['230f0b','66412f','a26c49'], 2, 13, 58, '646464'),
  wood('maple', '枫木拼花', ['824324','cb7953','f8bb76'], 6, 6, 28, '777777', true),
  wood('ash', '漂白白蜡木', ['978878','d7cdc2','fff8ec'], 2, 7, 65, 'cfcfcf'),
  wood('cedar', '红雪松', ['341410','932f1e','d96037'], 2, 12, 19, '929292'),
  stone('sandstone', '金色砂岩', ['754c32','ce9e68','ffedc9'], 8, .2, 0, 'dedede'),
  stone('granite', '浅灰花岗岩', ['535251','c0bdb5','fbfbf6'], 22, .24, 0, 'a0a0a0'),
  stone('moss', '苔藓卵石', ['19211b','646250','c5bc98'], 3, .93, 1, 'dfdfdf'),
  stone('lava', '熔岩裂隙', ['ff7024','351d20','161421'], 6, .92, 0, 'cbcbcb'),
  metal('copper', '斜纹红铜', 'Copper', 28, 45, .12, .78),
  metal('iron', '粗磨铁', 'Iron', 40, 15, .005, .35),
  metal('silver', '银丝竖纹', 'Silver', 16, 90, .16, .66),
  metal('aluminium', '磨砂铝', 'Aluminum', 64, 0, .01, .48),
  cloth('denim', '靛蓝牛仔', ['06132f','285493','aac2de'], 36, 36, true, 3),
  cloth('canvas', '橄榄帆布', ['161e0c','586534','c0be89'], 14, 14, false, 4),
  cloth('wine', '酒红斜纹', ['300921','99213e','ffa483'], 22, 30, true, 2),
  cloth('basket', '藤色粗编', ['3b2110','a76829','ffe0a3'], 8, 8, false, 5),
  panel('oxide', '锈蚀钢板', '8e462a','321810','f5a34d', 6, .026, .95),
  panel('marine', '深海蓝舱门', '173350','071429','76bed6', 5, .021, .4),
  panel('safety', '工程黄面板', 'ebad36','2c2923','28241c', 8, .02, .63),
  panel('carbon', '黑色机箱', '242528','050509','838995', 12, .016, .12),
  pixel('game', '复古掌机', ['082e25','5d8c42','d7ea82'], 4, 10, .03, 4),
  pixel('ice', '极地信号', ['101936','1597ca','ecffff'], 9, 19, .68, 7),
  pixel('mono', '黑白网点', ['070707','777777','ffffff'], 3, 7, 0, 3),
  pixel('candy', '糖果像素', ['692185','ff7bb8','fff79d'], 7, 6, .19, 5),
  nature('marble', '白色大理石', ['faf8ef','dcdad6','555761','ece9e1','fffdf3'], [0,.45,.48,.51,1], 3, .38, 105, .1),
  nature('cloud', '晴空云层', ['205cd1','58adf1','e2f2ff','ffffff'], [.14,.46,.61,.8], 4, .09, 0, .18),
  nature('dune', '流沙', ['8e4521','d08b47','f6d2a3','cd8242','ffddaa'], [.12,.39,.48,.54,.72], 2, 1.26, 90, .6),
  nature('ink', '水墨晕染', ['111920','32404a','c3c5ba','f9f6e7'], [.24,.42,.54,.67], 3, .23, 45, .15),
  nature('agate', '紫晶玛瑙', ['190e32','803ba8','edbbff','673699','b49bdb','271441'], [.2,.4,.46,.5,.55,.76], 2, .86, 135, .35),
]
