import { readField } from './fields'
import { analogousPalette } from './palette'
import { localName } from './labels'
import { baseCurves, baseParams, blends, clamp, colorModes, controls, hexValid, id, normalizeNumber } from './model'
import type { CurveId, Layer, Numeric, Params, Point, Project, Stop } from './model'

const isObject = (value:unknown): value is Record<string,unknown> => typeof value==='object' && value!==null && !Array.isArray(value)
const finite = (value:unknown, fallback:number) => typeof value==='number' && Number.isFinite(value) ? value : fallback
const text = (value:unknown, fallback:string) => typeof value==='string' && value.trim() ? value.trim().slice(0,80) : fallback

const options = {
  wave:['Sine','Cosine','Multi sine','Gaussian','Exponential decay','Noise','FBM','Custom Bézier'],
  lineMode:['Straight','Arc','Dash','Dot','Particle'], layout:['Fit width','Fixed spacing'],
  mapping:['Horizontal','Vertical','Radial','Height','Brightness'], colorMode:colorModes,
  animation:['Static','Breathing','Flow','Traveling wave','Organic motion','Pulse','Reveal','Converge','Dissolve'],
  direction:['Forward','Reverse'], easing:['Linear','Smooth','Ease in / out'],
} as const

export function readParams(data:unknown):Params {
  const p=structuredClone(baseParams)
  if(!isObject(data))return p
  for(const key of Object.keys(controls) as Numeric[]) p[key]=normalizeNumber(key,finite(data[key],p[key]))
  for(const key of Object.keys(options) as Array<keyof typeof options>){
    if((options[key] as readonly unknown[]).includes(data[key])) Object.assign(p,{[key]:data[key]})
  }
  for(const key of ['coreColor','bodyColor','edgeColor','haloColor'] as const){
    const value=data[key]
    if(hexValid(value))p[key]=value
  }
  const stops:Stop[] = Array.isArray(data.stops) ? data.stops.slice(0,8).flatMap(stop=>
    isObject(stop)&&hexValid(stop.color) ? [{color:stop.color,position:clamp(finite(stop.position,0)),alpha:clamp(finite(stop.alpha,1))}] : []) : []
  if(stops.length>=2)p.stops=stops.sort((a,b)=>a.position-b.position)
  if(hexValid(data.paletteMain))p.paletteMain=data.paletteMain
  // Earlier analogous palettes were derived during rendering and only stored the main color.
  if(p.colorMode==='Analogous'&&!p.paletteMain)Object.assign(p,analogousPalette(p.bodyColor))
  const field=readField(data.field)
  if(field)p.field=field
  p.symmetric=data.symmetric===true
  p.seed=Math.round(clamp(finite(data.seed,p.seed),0,2147483647))
  return p
}

function handle(value:unknown):[number,number]|undefined {
  return Array.isArray(value)&&value.length===2 ? [clamp(finite(value[0],0)),clamp(finite(value[1],0))] : undefined
}

function readLayer(data:Record<string,unknown>,preset:string):Layer {
  const curves=baseCurves()
  const curveData=data.curves
  if(isObject(curveData)){
    for(const key of Object.keys(curves) as CurveId[]){
      const raw=curveData[key]
      if(!Array.isArray(raw))continue
      const parsed:Point[]=raw.slice(0,64).filter(isObject).map(point=>({
        x:clamp(finite(point.x,0)),y:clamp(finite(point.y,.5)),linear:typeof point.linear==='boolean'?point.linear:undefined,in:handle(point.in),out:handle(point.out),
      })).sort((a,b)=>a.x-b.x)
      const points=parsed.filter((point,i)=>i===0 || point.x-parsed[i-1].x>=.005)
      if(points.length<2)continue
      points[0].x=0
      points[points.length-1].x=1
      curves[key]=points
    }
  }
  const frames=Array.isArray(data.keyframes)?data.keyframes.slice(0,3000).filter(isObject).flatMap(frame=>{
    if(typeof frame.parameter!=='string'||!Object.hasOwn(controls,frame.parameter))return []
    const parameter=frame.parameter as Numeric
    return [{parameter,time:clamp(finite(frame.time,0),0,120),value:normalizeNumber(parameter,finite(frame.value,controls[parameter][1]))}]
  }):[]
  return {
    id:text(data.id,id()),name:localName(text(data.name,'音波图层')),preset:text(data.preset,preset),visible:data.visible!==false,locked:data.locked===true,
    blend:blends.find(mode=>mode===data.blend)??'Normal',params:readParams(data.params),curves,keyframes:frames,
  }
}

export function readProject(data:unknown):Project {
  if(!isObject(data)||data.version!==1||!Array.isArray(data.layers)||!data.layers.length)throw new Error('请选择有效的音波项目 JSON 文件。')
  const duration=clamp(finite(data.duration,5),.1,120)
  const layers=data.layers.slice(0,32).filter(isObject).map(layer=>readLayer(layer,layer.id===data.selected?text(data.preset,'custom'):'custom'))
  if(!layers.length)throw new Error('项目至少需要一个音波图层。')
  const ids=new Set<string>()
  for(const layer of layers){
    if(ids.has(layer.id))layer.id=id()
    ids.add(layer.id)
  }
  return {
    version:1,name:localName(text(data.name,'未命名音波')),preset:text(data.preset,'custom'),width:Math.round(clamp(finite(data.width,1920),64,8192)),
    height:Math.round(clamp(finite(data.height,1080),64,8192)),background:hexValid(data.background)?data.background:'#080910',
    transparent:data.transparent===true,duration,fps:Math.round(clamp(finite(data.fps,30),1,120)),
    layers,selected:layers.find(layer=>layer.id===data.selected)?.id??layers[0].id,
  }
}
