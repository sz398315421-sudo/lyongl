import { advancedNames } from './advanced-config'
import type { AdvancedMode } from './advanced-config'
import { normalizeFieldValue } from './fields'
import type { FieldKey, FieldSettings } from './fields'
import { baseCurves, baseParams } from './model'
import type { CurveId, Curves, Params } from './model'
import type { Preset } from './presets'

type Profiles = Partial<Record<CurveId,readonly (readonly [number,number])[]>>
const neutral = [[0,.5],[.33,.5],[.67,.5],[1,.5]] as const
export function advancedPresetCurves(overrides:Profiles={}):Curves {
  const curves=baseCurves()
  for(const key of Object.keys(curves) as CurveId[])curves[key]=(overrides[key]??neutral).map(([x,y])=>({x,y}))
  return curves
}
function preset(id:string,name:string,mode:AdvancedMode,colors:readonly string[],coreColor:string,haloColor:string,
  values:FieldSettings['values'],options:Partial<Params>,curves?:Profiles):Preset {
  const defaults=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,normalizeFieldValue(key as FieldKey,value)]))
  return {id,name,tag:advancedNames[mode],curves:advancedPresetCurves(curves),
    params:{...baseParams,coreColor,haloColor,edgeColor:colors[0],bodyColor:colors[1],field:{mode,values:defaults},
      opacity:100,core:100,glowOpacity:95,contrast:99,mapping:'Horizontal',bloom:65,motion:44,phaseMotion:36,lightMotion:17,
      stops:colors.map((color,index)=>({color,alpha:1,position:index/(colors.length-1)})),...options}}
}

export const advancedPresets=[
  preset('digital-ocean','数字海洋','ParticleSurface',['#0d255d','#387fdb','#76bcff','#dfedff'],'#effbff','#286cfa',
    {surfacePitch:25,surfacePerspective:92,surfaceRows:98,surfaceCols:151,surfaceAmp:55,surfaceSize:2.8,surfaceFade:78},
    {animation:'Flow',bloom:53,seed:219},{amplitude:[[0,.52],[.22,.60],[.48,.42],[.73,.62],[1,.50]]}),
  preset('data-terrain','数字山地','ParticleSurface',['#0b3b48','#22ad9a','#8fe9dc','#e3fff8'],'#dcfff1','#09aa95',
    {surfaceType:2,surfaceCols:102,surfaceRows:74,surfaceAmp:94,surfacePitch:37,surfaceYaw:19,surfaceNoise:37,surfaceGrid:1,surfaceGridAlpha:19,surfaceShape:2},
    {animation:'Organic motion',bloom:47,seed:924},{amplitude:[[0,.27],[.24,.46],[.50,.76],[.79,.39],[1,.27]]}),
  preset('gravity-ripple','引力涟漪','ParticleSurface',['#332255','#6650bd','#b99aea','#e6d9ff'],'#f4ebff','#7962df',
    {surfaceType:3,surfaceCols:122,surfaceRows:126,surfaceAmp:36,surfaceFreqZ:3.8,surfacePitch:66,surfaceYaw:1,surfacePerspective:24,surfaceSpacing:91,surfaceDepth:111,surfaceFade:19},
    {animation:'Traveling wave',bloom:53,seed:135},{center:[[0,.48],[.22,.36],[.49,.54],[.79,.57],[1,.50]]}),
  preset('silver-mesh','银白粒子网','ParticleSurface',['#263141','#8f9dab','#c6d4de','#f5f4f2'],'#ffffff','#aebacf',
    {surfaceType:0,surfaceCols:62,surfaceRows:53,surfaceShape:1,surfaceSize:2.9,surfaceWidth:99,surfaceDepth:126,surfacePitch:53,surfaceYaw:28,surfacePerspective:30,surfaceFade:30,surfaceGrid:1,surfaceGridAlpha:31,surfacePhase:0},
    {animation:'Reveal',bloom:30,motion:20,seed:702},{amplitude:[[0,.37],[.45,.64],[.67,.63],[1,.35]]}),
  preset('blue-silk','蓝色丝绸','FiberFlow',['#342d7b','#536cbc','#64bbff','#c2eaff','#55acef'],'#d0f6ff','#2b69ed',
    {fiberCount:37,fiberWidth:2.65,fiberFadeStart:0,fiberFadeEnd:4,fiberPathColor:41,fiberSpread:43},
    {animation:'Flow',bloom:91,halo:35,seed:385},{amplitude:[[0,.77],[.38,.60],[.63,.45],[1,.76]]}),
  preset('hyper-drive','超速光纤','FiberFlow',['#14166b','#2371ef','#97c7ff','#f0f8ff'],'#f4faff','#174fff',
    {fiberPath:6,fiberCount:91,fiberBundle:27,fiberWidth:1.25,fiberTwist:24,fiberNoise:7,fiberSpread:69,fiberEnergyLength:9,fiberEnergySpeed:4,fiberTrail:82,fiberOpacityNoise:64},
    {animation:'Pulse',bloom:84,seed:811},{center:[[0,.13],[.33,.21],[.68,.51],[1,.68]],amplitude:[[0,.75],[.64,.31],[1,.11]]}),
  preset('golden-stream','金色流光','FiberFlow',['#542a10','#cc7d29','#ffce7f','#fff0cc'],'#fff6de','#c86a23',
    {fiberPath:1,fiberCount:27,fiberWidth:3.0,fiberBundle:24,fiberTwist:42,fiberTwistFreq:.7,fiberSpread:32,fiberEnd:75,fiberStart:66,fiberFadeStart:15,fiberFadeEnd:15,fiberEnergyLength:35},
    {animation:'Breathing',seed:912,bloom:65},{center:[[0,.31],[.27,.47],[.71,.61],[1,.51]],amplitude:[[0,.34],[.45,.76],[1,.44]]}),
  preset('aurora-fiber','极光光纤','FiberFlow',['#15586d','#40c5c0','#478fef','#ac8bff','#e7b4f1'],'#e6fbff','#6e58de',
    {fiberPath:4,fiberCount:58,fiberBundle:49,fiberTwist:135,fiberTwistFreq:2.1,fiberDepth:72,fiberWidth:1.62,fiberNoise:10,fiberEnergySpeed:1},
    {animation:'Traveling wave',bloom:75,seed:16},{upper:[[0,.34],[.37,.66],[.69,.44],[1,.58]],brightness:[[0,.38],[.42,.71],[.81,.65],[1,.33]]}),
  preset('solar-burst','太阳放射','RadialField',['#6b2b09','#e49634','#ffcd74','#ffeaba'],'#fff8e5','#b96826',
    {radialCount:121,radialWidth:1.34,radialLength:104,radialCore:113,radialHalo:23,radialFadeOut:54,radialJitter:74},
    {animation:'Pulse',bloom:51,seed:61},{brightness:[[0,.53],[.26,.71],[.63,.64],[1,.39]]}),
  preset('warp-speed','蓝白跃迁','RadialField',['#182654','#285bd3','#86bbfd','#f2f9ff'],'#edf9ff','#3675f0',
    {radialType:5,radialStroke:3,radialX:57,radialY:52,radialCount:151,radialHole:24,radialLength:166,radialWidth:1.9,radialEllipse:72,radialPerspective:88,radialCore:7,radialFadeIn:34,radialFadeOut:41},
    {animation:'Traveling wave',bloom:83,motion:69,seed:74},{brightness:[[0,.18],[.21,.38],[.66,.77],[1,.81]]}),
  preset('singularity','引力奇点','RadialField',['#271249','#5743ab','#8466e5','#d6aaff'],'#f9dfff','#7457ea',
    {radialType:3,radialStroke:1,radialX:47,radialY:53,radialHole:15,radialCount:94,radialSpiral:58,radialJitter:51,radialLength:107,radialWidth:1.3,radialCore:41,radialHalo:36,radialEllipse:65,radialFadeOut:58},
    {animation:'Organic motion',bloom:89,motion:26,seed:671},{upper:[[0,.48],[.24,.67],[.72,.59],[1,.42]]}),
  preset('energy-fan','能量扇面','RadialField',['#183c3a','#238b79','#66dfb0','#d7fff0'],'#e9fffa','#178b78',
    {radialType:2,radialStroke:2,radialX:-3,radialY:92,radialAngle:-29,radialSpan:96,radialCount:64,radialLength:152,radialWidth:1.57,radialBend:23,radialCore:79,radialEllipse:89},
    {animation:'Flow',bloom:76,seed:669},{density:[[0,.31],[.34,.61],[.70,.65],[1,.36]]}),
  preset('neon-terrain','霓虹地形','ContourField',['#15236a','#264de0','#587ff8','#c5ceff'],'#e2e9ff','#183eff',
    {contourCount:43,contourWidth:1.12,contourPeaks:7,contourRange:38,contourWarp:54,contourNoise:37,contourEdge:0},
    {animation:'Flow',bloom:92,seed:319,mapping:'Height'},{brightness:[[0,.48],[.31,.75],[.55,.43],[1,.71]]}),
  preset('magnetic-field','磁场线','ContourField',['#152d44','#2a806c','#58c6a4','#d3fbdd'],'#dcffe9','#258e77',
    {contourType:4,contourCount:32,contourPeaks:5,contourWarp:32,contourStretch:140,contourNoise:12,contourFill:1,contourMajor:7,contourEdge:31},
    {animation:'Converge',bloom:56,seed:432},{brightness:[[0,.33],[.25,.70],[.62,.46],[1,.73]]}),
  preset('fluid-topography','流体地形','ContourField',['#332258','#7546ba','#b582e0','#e3bcf6'],'#f3d6ff','#9764df',
    {contourType:5,contourCount:57,contourPeaks:4,contourRange:52,contourNoise:64,contourNoiseScale:2.2,contourOctaves:4,contourWidth:.9,contourMajorWidth:2.0,contourWarp:72,contourEdge:22},
    {animation:'Dissolve',bloom:67,seed:73,motion:60,mapping:'Height'},{density:[[0,.35],[.27,.35],[.76,.64],[1,.67]]}),
  preset('golden-contour','金色等高线','ContourField',['#39240d','#a37127','#e6ae58','#fff0bd'],'#fff8df','#a35e21',
    {contourType:2,contourCount:21,contourPeaks:3,contourHeight:65,contourStretch:175,contourDash:29,contourWidth:1.35,contourMajorWidth:2.5,contourWarp:20,contourNoise:9,contourEdge:29},
    {animation:'Breathing',bloom:31,seed:30},{amplitude:[[0,.32],[.35,.52],[.75,.66],[1,.37]]}),
  preset('liquid-crystal','液态水晶','LiquidField',['#0c1854','#355993','#4968b7','#724dc4','#71bfe8'],'#d1e5ff','#5632d5',
    {liquidCount:3,liquidSize:65,liquidFusion:34,liquidDirection:-19,liquidTransparency:48,liquidSpecular:137,liquidHighlight:28},
    {animation:'Breathing',bloom:57,seed:76},{amplitude:[[0,.52],[.31,.35],[.67,.64],[1,.53]]}),
  preset('mercury-flow','水银流','LiquidField',['#111826','#56626d','#aabac9','#e5ecee'],'#f9faff','#7e92b4',
    {liquidMaterial:2,liquidCount:2,liquidSize:94,liquidFusion:55,liquidWarp:43,liquidDirection:23,liquidFrequency:1.3,liquidThickness:84,liquidRough:19,liquidTransparency:10,liquidDispersion:7,liquidHighlight:26},
    {animation:'Organic motion',bloom:28,seed:105},{amplitude:[[0,.40],[.43,.77],[.68,.34],[1,.48]]}),
  preset('neon-gel','霓虹凝胶','LiquidField',['#052c25','#20a786','#56e3a8','#bdfbdf'],'#dcffed','#04bd8a',
    {liquidMaterial:1,liquidCount:5,liquidSize:45,liquidFusion:52,liquidTension:76,liquidFrequency:2.3,liquidDirection:0,liquidWarp:92,liquidTransparency:26,liquidRough:57,liquidEmission:92,liquidThickness:86},
    {animation:'Converge',bloom:82,seed:924,motion:45},{brightness:[[0,.26],[.31,.69],[.66,.85],[1,.21]]}),
  preset('chromatic-fluid','虹彩流体','LiquidField',['#35335f','#544fc5','#d286db','#66c7f5','#bad7a1','#f8b260'],'#f1eaff','#9768ed',
    {liquidMaterial:3,liquidCount:4,liquidSize:73,liquidFusion:16,liquidWarp:88,liquidFrequency:1.4,liquidDirection:-31,liquidComplexity:84,liquidTension:47,liquidRough:36,liquidDispersion:83,liquidEmission:34},
    {animation:'Traveling wave',bloom:60,motion:65,seed:537},{density:[[0,.30],[.35,.61],[.62,.39],[1,.73]]}),
]
