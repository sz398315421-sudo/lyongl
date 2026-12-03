import { rgb } from './model'
import type { Project } from './model'
import type { Renderer } from './renderer'
import { canvasRenderer, gpuRenderer } from './renderer'
import { makeWave, strandPoint } from './wave'

export type Format='PNG'|'SVG'|'WebM'|'MP4'|'PNG Sequence'|'JSON'
export type ExportSettings={format:Format;width:number;height:number;multiplier:number;fps:number;duration:number;transparent:boolean;time:number}
type Progress=(value:number)=>void
const rect=(w:number,h:number,color:string)=>`<rect width="${w}" height="${h}" fill="${color}"/>`
const num=(n:number)=>Number(n.toFixed(3))
const rgbText=(value:number[])=>`rgb(${value.map(c=>Math.round(c*255)).join(',')})`

function vector(project:Project,time:number,width:number,height:number){
  const sx=width/project.width,sy=height/project.height
  const body=[project.transparent?'':rect(width,height,project.background),`<g transform="scale(${num(sx)} ${num(sy)})">`]
  const defs=[]
  let scratch:{canvas:HTMLCanvasElement;renderer:Renderer}|undefined
  try{
  for(const [i,layer] of project.layers.entries()){
    if(!layer.visible)continue
    const blend=({Normal:'normal',Add:'plus-lighter',Screen:'screen',Multiply:'multiply'})[layer.blend]
    if(layer.params.field){
      if(!scratch){
        const canvas=document.createElement('canvas')
        canvas.width=width;canvas.height=height
        scratch={canvas,renderer:gpuRenderer(canvas)??canvasRenderer(canvas)}
      }
      scratch.renderer.draw({...project,transparent:true,layers:[{...layer,blend:'Normal'}]},time)
      const data=scratch.canvas.toDataURL('image/png')
      body.push(`<image href="${data}" width="${project.width}" height="${project.height}" style="mix-blend-mode:${blend}"/>`)
      continue
    }
    const wave=makeWave(layer,project.width,project.height,time,project.duration),p=wave.params
    body.push(`<g transform="rotate(${num(p.rotation)} ${project.width/2} ${project.height/2})" style="mix-blend-mode:${blend}">`)
    for(const [j,strand] of wave.strands.entries()){
      const [x1,y1]=strandPoint(strand,-1),[x2,y2]=strandPoint(strand,1)
      const gradient=`g${i}_${j}`
      const stops=p.stops.toSorted((a,b)=>a.position-b.position)
      const vertical=p.mapping==='Vertical'&&p.colorMode!=='Solid'
      const edgeA=vertical?rgb(stops[0].color):strand.color,edgeB=vertical?rgb(stops.at(-1)!.color):strand.color
      const opacity=Math.min(1,strand.light*strand.alpha*p.opacity/100*2**p.exposure)
      defs.push(`<linearGradient id="${gradient}" gradientUnits="userSpaceOnUse" x1="${num(x1)}" y1="${num(y1)}" x2="${num(x2)}" y2="${num(y2)}"><stop stop-color="${rgbText(edgeA)}" stop-opacity="${num(1-p.fadeTop/100)}"/><stop offset=".5" stop-color="${rgbText(wave.core)}"/><stop offset="1" stop-color="${rgbText(edgeB)}" stop-opacity="${num(1-p.fadeBottom/100)}"/></linearGradient>`)
      if(p.lineMode==='Dot'||p.lineMode==='Particle'){
        const radius=p.particleSize*Math.min(project.width/1920,project.height/1080)/2
        for(let k=0;k<p.particleDensity;k++){
          const [x,y]=strandPoint(strand,(k+.5)/p.particleDensity*2-1)
          body.push(`<circle cx="${num(x+(p.lineMode==='Particle'?strand.dotOffset*Math.sin(k*2.4):0))}" cy="${num(y)}" r="${num(radius)}" fill="url(#${gradient})" opacity="${num(opacity)}"/>`)
        }
      }else{
        const d=Array.from({length:17},(_,k)=>strandPoint(strand,k/8-1).map(num).join(' ')).join(' L')
        const segment=(strand.top+strand.bottom)/p.particleDensity
        const dash=p.lineMode==='Dash'?` stroke-dasharray="${num(segment*.5)} ${num(segment*.5)}"`:''
        body.push(`<path d="M${d}" fill="none" stroke="url(#${gradient})" stroke-width="${num(strand.weight)}" opacity="${num(opacity)}"${dash}/>`)
      }
    }
    body.push('</g>')
  }
  }finally{scratch?.renderer.dispose()}
  body.push('</g>')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${defs.join('')}</defs>${body.join('')}</svg>`
}
const png=(canvas:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('当前分辨率无法完成 PNG 编码，请降低分辨率。')),'image/png'))
const yieldUi=()=>new Promise<void>(resolve=>setTimeout(resolve,0))

export async function exportProject(project:Project,settings:ExportSettings,progress:Progress,signal:AbortSignal){
  const {format,fps,duration,time}=settings
  const width=Math.round(settings.width*settings.multiplier),height=Math.round(settings.height*settings.multiplier)
  const scene={...project,width:settings.width,height:settings.height,transparent:settings.transparent}
  const basename=project.name.replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-+|-+$/g,'')||'wave'
  if(format==='JSON')return {blob:new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),name:basename+'.json'}
  if(width<1||height<1||width>16384||height>16384||width*height>36_000_000)throw new Error('请选择不超过 3600 万像素且单边不超过 16384 像素的尺寸。')
  if(format==='SVG')return {blob:new Blob([vector(scene,time,width,height)],{type:'image/svg+xml'}),name:basename+'.svg'}
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const renderer=gpuRenderer(canvas)??canvasRenderer(canvas)
  try{
    signal.throwIfAborted()
    if(format==='PNG'){renderer.draw(scene,time);return {blob:await png(canvas),name:basename+'.png'}}
    const frameCount=Math.max(1,Math.round(fps*duration)), seconds=frameCount/fps
    const draw=(frame:number)=>renderer.draw(scene,frame/frameCount*project.duration)
    if(format==='PNG Sequence'){
      const {Zip,ZipPassThrough,strToU8}=await import('fflate')
      const parts:BlobPart[]=[]
      let bytes=0
      const zip=new Zip((error,data)=>{if(error)throw error;bytes+=data.length;parts.push(Uint8Array.from(data))})
      for(let i=0;i<frameCount;i++){
        signal.throwIfAborted();draw(i)
        const entry=new ZipPassThrough(`frame_${String(i+1).padStart(5,'0')}.png`)
        zip.add(entry);entry.push(new Uint8Array(await (await png(canvas)).arrayBuffer()),true)
        if(bytes>650_000_000)throw new Error('PNG 序列超过内存上限，请降低分辨率、帧率或缩短时长。')
        progress((i+1)/frameCount)
        if(i%4===0)await yieldUi()
      }
      const metadata=new ZipPassThrough('sequence.json')
      zip.add(metadata);metadata.push(strToU8(JSON.stringify({width,height,fps,duration:seconds,frames:frameCount},null,2)),true);zip.end()
      return {blob:new Blob(parts,{type:'application/zip'}),name:basename+'-frames.zip'}
    }
    if(settings.transparent&&format==='MP4')throw new Error('请选择 WebM 或 PNG 图片序列导出带透明通道的动画。')
    if(width%2||height%2)throw new Error('视频的宽高必须是偶数。')
    const m=await import('mediabunny')
    const codec=format==='WebM'?'vp9':'avc'
    if(!await m.canEncodeVideo(codec,{width,height,bitrate:m.QUALITY_HIGH}))throw new Error(`当前浏览器无法按此分辨率编码 ${format}，请降低分辨率或改用 PNG 图片序列。`)
    const output=new m.Output({format:format==='WebM'?new m.WebMOutputFormat():new m.Mp4OutputFormat(),target:new m.BufferTarget()})
    const source=new m.CanvasSource(canvas,{codec,bitrate:m.QUALITY_HIGH,alpha:settings.transparent?'keep':'discard',latencyMode:'quality'})
    output.addVideoTrack(source,{frameRate:fps})
    try{
      await output.start()
      for(let i=0;i<frameCount;i++){
        signal.throwIfAborted();draw(i);await source.add(i/fps,1/fps)
        progress((i+1)/frameCount)
        if(i%4===0)await yieldUi()
      }
      source.close();await output.finalize()
      return {blob:new Blob([output.target.buffer!],{type:format==='WebM'?'video/webm':'video/mp4'}),name:basename+'.'+format.toLowerCase()}
    }catch(error){await output.cancel().catch(()=>{});throw error}
  }finally{renderer.dispose()}
}

export function download(blob:Blob,name:string){
  const url=URL.createObjectURL(blob),link=document.createElement('a')
  link.href=url;link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
