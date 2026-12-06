import { clamp, hash, hexValid } from './model'
import type { Numeric } from './model'
import { advancedChoices, advancedControls, advancedKeys, advancedNames, advancedSwitches } from './advanced-config'

export const fieldNames = {
  SolarField: '太阳能量场', AuroraRibbon: '极光丝带', AmbientGlow: '弥散光场',
  OpticalGrating: '光学栅格', HorizonEnergy: '地平线光幕',
  ...advancedNames,
} as const
export type FieldMode = keyof typeof fieldNames
export const fieldModes = Object.keys(fieldNames) as FieldMode[]
export type RenderMode = 'Waveform' | FieldMode
export const renderModes:readonly RenderMode[] = ['Waveform', ...fieldModes.filter(mode=>mode!=='LiquidField')]

export type FieldSpec = readonly [label: string, value: number, min: number, max: number, step: number, unit?: string]
const percent = (label: string, value: number, min = 0, max = 100): FieldSpec => [label,value,min,max,1,'%']
const angle = (label: string, value: number): FieldSpec => [label,value,-180,180,1,'°']
const count = (label: string, value: number, min: number, max: number): FieldSpec => [label,value,min,max,1]
const pixels = (label: string, value: number, min: number, max: number): FieldSpec => [label,value,min,max,.1,'像素']
const toggle = (label: string, value: boolean): FieldSpec => [label,Number(value),0,1,1]

export const fieldControls = {
  solarX: percent('能量中心 X', 27), solarY: percent('能量中心 Y', 52),
  solarRange: percent('聚集范围', 15, 2, 65), solarIntensity: percent('聚集强度', 117, 0, 180),
  beamCount: count('光束数量', 27, 4, 160), beamWidth: pixels('光束宽度', 4.1, .5, 22),
  beamCurve: percent('光束弯曲', 48), beamDirection: count('弯曲方向', 1, 0, 1),
  beamAttract: percent('光束吸附', 38), solarFalloff: percent('衰减范围', 26, 3, 100),
  beamNoise: percent('分布随机性', 28), beamLength: percent('光束长度', 125, 5, 180),
  ribbonRolls: ['翻卷数量', 3.2, .2, 9, .1] as FieldSpec, ribbonAmplitude: percent('翻卷幅度', 56),
  ribbonTwist: percent('扭转强度', 50), ribbonWidth: percent('丝带宽度', 100, 15, 145),
  curtainHeight: percent('光幕高度', 53, 4, 110), curtainAngle: angle('光幕方向', 0),
  ribbonEdge: percent('边缘锐度', 72), curtainSoftness: percent('光幕柔度', 65),
  ribbonDepth: percent('纵深强度', 57), ribbonPerspective: percent('透视强度', 26),
  ribbonFluid: percent('流体扰动', 13),
  lightCount: count('光源数量', 3, 1, 5), lightX: percent('光源 X', 51, -45, 145),
  lightY: percent('光源 Y', 105, -45, 145), lightSpreadX: percent('水平扩散', 53, 3, 120),
  lightSpreadY: percent('垂直扩散', 24, 3, 120), lightShape: count('光源形状', 1, 0, 2),
  lightIntensity: percent('光源强度', 112, 0, 220), lightFalloff: percent('扩散曲线', 51),
  lightDirection: angle('渐变方向', 0), lightSoftness: percent('柔化程度', 72), lightNoise: percent('噪声强度', 8),
  gratingCount: count('栅格数量', 34, 3, 160), gratingWidth: percent('栅格宽度', 98, 20, 100),
  gratingGap: percent('栅格间距', 2, 0, 60), gratingRound: percent('栅格圆润度', 64),
  refraction: percent('折射强度', 59), refractionAngle: angle('折射方向', 13),
  gratingEdge: percent('边缘高光', 75), gratingShadow: percent('暗部强度', 79),
  glassOpacity: percent('材质透明度', 85), glassSoftness: percent('表面柔度', 35),
  glassX: percent('背景光场 X', 47, -25, 125), glassY: percent('背景光场 Y', 47, -25, 125),
  glassSpread: percent('背景光场范围', 44, 5, 120), gratingAngle: angle('栅格角度', 0),
  dispersion: percent('色散', 12),
  horizonY: percent('地平线位置', 97, 0, 110), horizonCurve: percent('地平线弧度', 0, -100, 100),
  columnDirection: count('光柱方向', 0, 0, 2), columnCount: count('光柱数量', 294, 8, 520),
  columnMax: percent('最大高度', 87, 3, 135), columnMin: percent('最小高度', 4, 0, 115),
  columnHeightNoise: percent('高度随机性', 82), columnLightNoise: percent('亮度随机性', 87),
  horizonBand: pixels('底部光带宽度', 4.5, .3, 35), horizonGlow: percent('底部发光强度', 93, 0, 175),
  horizonFog: percent('光雾扩散', 55), horizonParticles: count('粒子密度', 22, 0, 150),
  horizonFocus: percent('能量聚集位置', 43),
  showColumns: toggle('光柱', true), showBand: toggle('底部光带', true),
  showFog: toggle('光雾', true), showParticles: toggle('粒子', false),
  fieldScale: percent('整体缩放', 100, 10, 300),
  fieldX: percent('水平位置', 0, -100, 100), fieldY: percent('垂直位置', 0, -100, 100),
  flipX: toggle('水平翻转', false), flipY: toggle('垂直翻转', false),
  ...advancedControls,
} satisfies Record<string, FieldSpec>

export type FieldKey = keyof typeof fieldControls
export const fieldKeys = {
  SolarField: ['solarX','solarY','solarRange','solarIntensity','beamCount','beamWidth','beamCurve','beamDirection','beamAttract','solarFalloff','beamNoise','beamLength'],
  AuroraRibbon: ['ribbonRolls','ribbonAmplitude','ribbonTwist','ribbonWidth','curtainHeight','curtainAngle','ribbonEdge','curtainSoftness','ribbonDepth','ribbonPerspective','ribbonFluid'],
  AmbientGlow: ['lightCount','lightX','lightY','lightSpreadX','lightSpreadY','lightShape','lightIntensity','lightFalloff','lightDirection','lightSoftness','lightNoise'],
  OpticalGrating: ['gratingCount','gratingWidth','gratingGap','gratingRound','refraction','refractionAngle','gratingEdge','gratingShadow','glassOpacity','glassSoftness','glassX','glassY','glassSpread','gratingAngle','dispersion'],
  HorizonEnergy: ['horizonY','horizonCurve','columnDirection','columnCount','columnMax','columnMin','columnHeightNoise','columnLightNoise','horizonBand','horizonGlow','horizonFog','horizonParticles','horizonFocus','showColumns','showBand','showFog','showParticles'],
  ...advancedKeys,
} as const satisfies Record<FieldMode,readonly FieldKey[]>

export const transformKeys = ['fieldScale','fieldX','fieldY','flipX','flipY'] as const
export const switchKeys = new Set<FieldKey>(['flipX','flipY','showColumns','showBand','showFog','showParticles',...advancedSwitches])
export const fieldChoices: Partial<Record<FieldKey, readonly string[]>> = {
  beamDirection:['向左弯曲','向右弯曲'],
  lightShape:['圆形','椭圆形','条形'],
  columnDirection:['向上','向下','双向'],
  ...advancedChoices,
}
export const fieldGlowKeys = ['opacity','core','bloom','radius','halo','exposure','contrast','glowOpacity'] as const satisfies readonly Numeric[]
export const fieldTimelineKeys = ['rotation',...fieldGlowKeys,'motion','phaseMotion','lightMotion','organic'] as const satisfies readonly Numeric[]

export type FieldLight = { x?: number; y?: number; color?: string }
export type FieldSettings = { mode:FieldMode; values:Partial<Record<FieldKey,number>>; lights?:FieldLight[] }
export const fieldValue = (field:FieldSettings,key:FieldKey) => field.values[key] ?? fieldControls[key][1]
export const normalizeFieldValue = (key:FieldKey,value:number) => {
  const [,fallback,min,max,step] = fieldControls[key]
  return Number((Math.round(clamp(Number.isFinite(value)?value:fallback,min,max)/step)*step).toFixed(3))
}
const record = (value:unknown):value is Record<string,unknown> => typeof value==='object' && value!==null && !Array.isArray(value)
export function readField(data:unknown):FieldSettings|undefined {
  if(!record(data))return
  const mode=fieldModes.find(item=>item===data.mode)
  if(!mode)return
  const values:FieldSettings['values']={}
  if(record(data.values)){
    for(const key of [...fieldKeys[mode],...transformKeys]){
      const value=data.values[key]
      if(typeof value==='number')values[key]=normalizeFieldValue(key,value)
    }
  }
  const settings:FieldSettings={mode,values}
  if(mode==='AmbientGlow'&&Array.isArray(data.lights)){
    settings.lights=data.lights.slice(0,5).map(light=>{
      if(!record(light))return {}
      return {
        ...(typeof light.x==='number'&&Number.isFinite(light.x)?{x:clamp(light.x,-100,100)}:{}),
        ...(typeof light.y==='number'&&Number.isFinite(light.y)?{y:clamp(light.y,-100,100)}:{}),
        ...(hexValid(light.color)?{color:light.color}:{}),
      }
    })
  }
  return settings
}

export function lightPlacement(field:FieldSettings,index:number,seed:number) {
  const offsets = [[0,0],[-.65,.11],[.69,.14],[.37,-.19],[-.45,-.14]]
  const [x,y]=offsets[index]
  const custom=field.lights?.[index]
  const jitter=index===0?0:(hash(index,seed)-.5)*.14
  return {
    x:custom?.x ?? (x+jitter)*fieldValue(field,'lightSpreadX'),
    y:custom?.y ?? y*fieldValue(field,'lightSpreadY'),
    color:custom?.color,
    weight:index===0?1:index<3?.57:.42,
  }
}
