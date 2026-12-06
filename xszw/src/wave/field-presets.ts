import { fieldNames } from './fields'
import { isAdvanced } from './advanced-config'
import { advancedPresetCurves } from './advanced-presets'
import type { FieldMode, FieldSettings } from './fields'
import { baseCurves, baseParams } from './model'
import type { Curves, Params } from './model'
import type { Preset } from './presets'

const line = (values:number[][]) => values.map(([x,y])=>({x,y}))
export function fieldCurves(mode:FieldMode):Curves {
  if(isAdvanced(mode))return advancedPresetCurves()
  const curves=baseCurves()
  if(mode==='SolarField')curves.amplitude=line([[0,.7],[.27,.7],[.46,.7],[.72,.7],[1,.7]])
  if(mode==='AuroraRibbon')curves.center=line([[0,.48],[.19,.54],[.41,.49],[.68,.51],[1,.49]])
  if(mode==='HorizonEnergy'){
    curves.center=line([[0,.5],[.33,.5],[.67,.5],[1,.5]])
    curves.amplitude=line([[0,.10],[.16,.21],[.32,.61],[.45,.92],[.56,.77],[.66,.48],[.83,.31],[1,.11]])
  }
  return curves
}

function fieldPreset(
  id:string,name:string,mode:FieldMode, colors:[string,string,string,string],
  gradient:string[], values:FieldSettings['values']={}, overrides:Partial<Params>={}, amplitude?:number[][],
):Preset {
  const [edgeColor,bodyColor,coreColor,haloColor]=colors
  const curves=fieldCurves(mode)
  if(amplitude)curves.amplitude=line(amplitude)
  return {
    id,name,tag:fieldNames[mode],curves,
    params:{
      ...baseParams, field:{mode,values}, mapping:mode==='AuroraRibbon'?'Horizontal':'Brightness', core:100, opacity:100, bloom:68, glowOpacity:88, exposure:0,
      edgeColor,bodyColor,coreColor,haloColor,
      stops:gradient.map((color,i)=>({color,position:i/(gradient.length-1),alpha:1})),
      ...overrides,
    },
  }
}

export const fieldPresets = [
  fieldPreset('solar-core','金橙太阳核心','SolarField',['#500800','#ff6606','#fff4c3','#ff3d0c'],
    ['#220400','#ae1302','#ff5c10','#ffae32','#fff6bc'],
    {solarX:50,solarY:50,solarRange:28,solarIntensity:100,beamCount:17,beamWidth:4.8,beamCurve:0,beamDirection:0,
      beamAttract:8,solarFalloff:59,beamNoise:0,beamLength:121,fieldScale:100,fieldX:0},
    {animation:'Flow',motion:23,phaseMotion:43,lightMotion:28,seed:16}),
  fieldPreset('blue-reactor','蓝色反应堆','SolarField',['#030762','#1859ff','#ddfbff','#254dff'],
    ['#020524','#1325a1','#155bfd','#5bcfff','#e8ffff'],{solarX:42,solarRange:12,solarY:42,beamCount:41,beamCurve:35,beamAttract:54,beamNoise:38,beamWidth:3.2},
    {animation:'Converge',motion:31,seed:245}),
  fieldPreset('crimson-field','深红能量场','SolarField',['#30030f','#e00a2d','#ffad92','#fc003d'],
    ['#200009','#8c001f','#ff1134','#ff653c','#ffd2b6'],{solarX:64,solarY:60,solarRange:13,beamCount:32,beamCurve:67,beamDirection:0,beamLength:100,beamWidth:4.8},
    {animation:'Pulse',lightMotion:35,seed:102}),

  fieldPreset('northern-aurora','青绿极光','AuroraRibbon',['#064440','#329b89','#abffee','#1f8c86'],
    ['#04756d','#65dbc9','#309a98','#77a2bb','#9c73ae'],{}, {animation:'Organic motion',motion:19,phaseMotion:38,lightMotion:16,seed:51}),
  fieldPreset('violet-silk','蓝紫丝带','AuroraRibbon',['#26194e','#6353ca','#eee4ff','#503ba9'],
    ['#3b5ec8','#7369ff','#8671f1','#ab6ce3','#cb81bf'],{ribbonRolls:2.4,ribbonAmplitude:69,ribbonTwist:61,curtainHeight:51,ribbonPerspective:42,curtainAngle:-9},
    {animation:'Flow',motion:29,lightMotion:15,seed:99}),
  fieldPreset('golden-ribbon','暖金光幕','AuroraRibbon',['#56260f','#bd7539','#fff0ca','#aa571e'],
    ['#8c3e10','#ffae5c','#ffdd8b','#c17e49','#a65d35'],{ribbonRolls:2.8,ribbonAmplitude:44,curtainHeight:39,curtainAngle:14,ribbonWidth:94,ribbonFluid:25},
    {animation:'Breathing',motion:27,phaseMotion:42,lightMotion:22,seed:173}),

  fieldPreset('deep-blue','深蓝弥散光','AmbientGlow',['#070e45','#2d48cb','#f3f6ff','#1831a6'],
    ['#02051d','#101d75','#273cc8','#6179ee','#f4f5ff'],{lightCount:4,lightY:111,lightSpreadY:32,lightSpreadX:47,lightFalloff:43,lightIntensity:105,lightNoise:20}, {animation:'Breathing',motion:19,phaseMotion:36,lightMotion:13,seed:57}),
  fieldPreset('warm-sunrise','暖色日出','AmbientGlow',['#370a16','#d04c28','#fff2c8','#8f352d'],
    ['#130419','#4e1325','#aa422d','#f58e4d','#fff3c4'],{lightX:42,lightY:101,lightCount:4,lightSpreadX:44,lightSpreadY:27,lightDirection:9,lightNoise:19},
    {animation:'Flow',motion:28,lightMotion:21,seed:78}),
  fieldPreset('frost-white','银白空间光','AmbientGlow',['#18222d','#8eaec4','#f7fdff','#3c5b72'],
    ['#060b16','#233449','#617786','#b8cfdf','#f5ffff'],
    {lightCount:1,lightX:-36,lightY:99,lightSpreadX:52,lightSpreadY:54,lightShape:2,lightSoftness:86,fieldScale:100},
    {animation:'Organic motion',motion:25,lightMotion:16,seed:22}),

  fieldPreset('emerald-glass','绿色光学玻璃','OpticalGrating',['#075250','#36a89b','#d7ffbe','#12666f'],
    ['#021518','#104c50','#357b6f','#a8e688','#eaffce'],
    {gratingCount:15,gratingWidth:100,gratingGap:0,gratingRound:100,refraction:100,refractionAngle:48},
    {animation:'Flow',motion:22,phaseMotion:47,lightMotion:19,seed:156,radius:4,halo:41}),
  fieldPreset('ice-prism','冰蓝折射','OpticalGrating',['#123b57','#468ccc','#e2fbff','#356484'],
    ['#05111d','#17394f','#3c749c','#8ecce9','#e9fcff'],{gratingCount:27,gratingAngle:7,gratingRound:79,refraction:76,glassX:52,glassY:56,dispersion:23},
    {animation:'Traveling wave',motion:36,lightMotion:22,seed:107}),
  fieldPreset('amber-grating','琥珀色栅格','OpticalGrating',['#623005','#c4772c','#fff0c7','#8d4818'],
    ['#1a0b05','#6b370d','#b06525','#e4ac61','#ffedbe'],
    {gratingCount:15,gratingWidth:100,gratingGap:0,gratingRound:100,refraction:100,refractionAngle:45,gratingEdge:37,
      gratingShadow:100,glassOpacity:100,glassSoftness:21,glassX:55,glassY:57,glassSpread:42,gratingAngle:-11,dispersion:0},
    {animation:'Organic motion',motion:24,phaseMotion:54,seed:52}),

  fieldPreset('golden-horizon','金色地平线','HorizonEnergy',['#603114','#d69652','#ffedb2','#c78343'],
    ['#331607','#8e4b25','#bd773e','#efb677','#fff0ba'],{}, {animation:'Traveling wave',motion:23,phaseMotion:48,lightMotion:24,seed:363}),
  fieldPreset('blue-dawn','蓝色晨曦','HorizonEnergy',['#0a261e','#3388d1','#dcffff','#2966b0'],
    ['#041126','#164779','#448cdd','#81d2ff','#e4ffff'],{horizonY:91,horizonCurve:9,horizonFocus:53,columnCount:363,columnMax:83,horizonParticles:46,showParticles:1},
    {animation:'Flow',motion:34,lightMotion:23,seed:419}),
  fieldPreset('silver-energy','银白能量幕','HorizonEnergy',['#25262e','#a1a4b2','#ffffff','#858d9b'],
    ['#0f131b','#49545f','#7f8a96','#b0bac5','#fffefe'],
    {horizonY:0,horizonCurve:0,columnDirection:1,columnCount:346,columnMax:135,columnMin:39,columnLightNoise:72,
      horizonFog:34,horizonParticles:17,horizonFocus:59,showParticles:1},
    {animation:'Breathing',motion:31,lightMotion:29,seed:181,core:114},
    [[0,.1],[.16,.21],[.32,.61],[.4644808743169399,1],[.5683060109289617,.9196428571428571],[.66,.48],[.83,.31],[1,.11]]),
]
