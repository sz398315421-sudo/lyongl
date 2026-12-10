import { fieldPresets } from './field-presets'
import { advancedPresets } from './advanced-presets'
import { renderModes } from './fields'
import { baseCurves, baseParams, id } from './model'
import type { Curves, Layer, Params, Project } from './model'

export type Preset = { id: string; name: string; tag: string; params: Params; curves: Curves }
const palette = (colors: string[]) => colors.map((color, i) => ({color, position: i / (colors.length - 1), alpha: 1}))
function preset(id: string, name: string, tag: string, colors: string[], params: Partial<Params>, amplitude?: number[][]): Preset {
  const curves = baseCurves()
  if (amplitude) curves.amplitude = amplitude.map(([x,y]) => ({x,y}))
  return {id, name, tag, params: {...baseParams, stops: palette(colors), bodyColor: colors[1], ...params}, curves}
}

export const waveformPresets = [
  preset('silver', '银白光波', '单色', ['#6e798a','#dce5f2','#9daaba'], {
    coreColor: '#ffffff', haloColor: '#9daec3', edgeColor: '#737e8c', count: 327, height: 60, thickness: 1.25,
    bloom: 34, halo: 26, core: 82, frequency: 3.7, seed: 112, animation: 'Breathing',
  }, [[0,.04],[.12,.43],[.25,.7],[.39,.36],[.56,.88],[.73,.41],[.9,.53],[1,.03]]),
  preset('blue', '蓝色能量波', '发光', ['#1440af','#398bff','#465fff'], baseParams),
  preset('solar', '太阳光场', '暖光', ['#a02209','#ff7025','#ffad44','#fb5319'], {
    coreColor: '#ffe5a9', haloColor: '#ff5517', edgeColor: '#b63614', count: 256, thickness: 2.25, height: 77,
    amplitude: 87, frequency: 2.15, vertical: -30, bend: 32, twist: -29, distribution: 22, energy: 55,
    bloom: 81, radius: 13, seed: 88, animation: 'Organic motion',
  }, [[0,.01],[.17,.33],[.37,.56],[.57,.94],[.69,.5],[.83,.29],[1,.03]]),
  preset('neon', '霓虹脉冲', '高对比', ['#3921ec','#b437ff','#7239ff'], {
    coreColor: '#f4b9ff', haloColor: '#8428ff', edgeColor: '#6135b2', wave: 'Sine', peaks: 9, frequency: 3.4,
    height: 81, amplitude: 107, bloom: 96, radius: 9, contrast: 137, count: 186, animation: 'Pulse', speed: 2,
  }),
  preset('breath', '呼吸光波', '柔和', ['#245a66','#69eacb','#4f99a8'], {
    coreColor: '#c4f6eb', haloColor: '#278f82', edgeColor: '#397075', height: 36, frequency: 1.9,
    amplitude: 54, count: 200, thickness: 1.35, bloom: 40, opacity: 74, animation: 'Breathing', motion: 16,
  }),
  preset('digital', '数字信号', '分段', ['#456324','#a6fb5b','#6dc83f'], {
    coreColor: '#e5ffb6', haloColor: '#5ba62e', edgeColor: '#5f8031', lineMode: 'Dash', wave: 'Cosine', count: 128,
    height: 56, frequency: 3, jitter: 0, lengthRandom: 0, bend: 0, thickness: 2.6, particleDensity: 34,
    bloom: 37, animation: 'Traveling wave',
  }),
  preset('particle', '粒子波', '扩散', ['#4828b0','#9d69ff','#439afa'], {
    coreColor: '#ded1ff', haloColor: '#6d55f8', edgeColor: '#6249b3', lineMode: 'Particle', count: 153,
    height: 75, amplitude: 100, particleSize: 2.8, particleDensity: 27, spread: 16, bloom: 49, animation: 'Dissolve',
  }),
  preset('aurora', '极光波场', '叠层', ['#177a98','#37edcd','#466dff','#9b49fc'], {
    coreColor: '#adfff7', haloColor: '#395bff', edgeColor: '#3a4ac4', lineMode: 'Arc', count: 361, height: 68,
    amplitude: 81, bend: 48, radial: 33, twist: 23, depth: 38, thickness: 1.6, noise: 16,
    bloom: 60, animation: 'Flow', phaseMotion: 45,
  }),
]

// Keep archived defaults addressable for reset and old project or preset imports.
export const presetCatalog = [...waveformPresets, ...fieldPresets, ...advancedPresets]
const archivedPresetIds=new Set(['blue-reactor','crimson-field','aurora','solar','golden-ribbon','violet-silk','deep-blue','warm-sunrise','ice-prism','breath','particle',
  'silver-mesh','hyper-drive','aurora-fiber','fluid-topography'])
export const presets = presetCatalog.filter(preset=>renderModes.includes(preset.params.field?.mode??'Waveform')&&!archivedPresetIds.has(preset.id))

export function makeLayer(source = presets[1]): Layer {
  return {id:id(), name:source.name, preset:source.id, visible:true, locked:false, blend:'Normal', params:structuredClone(source.params), curves:structuredClone(source.curves), keyframes:[]}
}
export const projectDefaults = { width: 1920, height: 1080, duration: 5, fps: 30 }

export function newProject(): Project {
  const base = makeLayer()
  return {version:1,name:'未命名音波',preset:'blue',...projectDefaults,background:'#080910',transparent:false,layers:[base],selected:base.id}
}
