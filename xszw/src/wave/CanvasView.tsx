import { ArrowsOutIcon as ArrowsOut } from '@phosphor-icons/react/ArrowsOut'
import { CornersOutIcon as CornersOut } from '@phosphor-icons/react/CornersOut'
import { CrosshairIcon as Crosshair } from '@phosphor-icons/react/Crosshair'
import { HandIcon as Hand } from '@phosphor-icons/react/Hand'
import { MinusIcon as Minus } from '@phosphor-icons/react/Minus'
import { PlusIcon as Plus } from '@phosphor-icons/react/Plus'
import { CursorIcon as Cursor } from '@phosphor-icons/react/Cursor'
import { ScanIcon as Scan } from '@phosphor-icons/react/Scan'
import { WaveformIcon as Waveform } from '@phosphor-icons/react/Waveform'
import { XIcon as X } from '@phosphor-icons/react/X'
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { AdvancedCenter, fieldCenters } from './AdvancedCenter'
import { isAdvanced } from './advanced-config'
import { fieldValue } from './fields'
import { clamp } from './model'
import type { Project } from './model'
import { sampleMusic, useMusic } from './music'
import { canvasRenderer, gpuRenderer } from './renderer'
import type { Renderer } from './renderer'
import { layerOf, useStudio } from './store'
import { playhead, useTransport } from './transport'
import { IconButton } from './ui'

function previewScale(project:Project){
  let quality=-1,includesLegacy=false
  for(const layer of project.layers){
    if(!layer.visible)continue
    const field=layer.params.field
    if(field&&isAdvanced(field.mode))quality=Math.max(quality,fieldValue(field,'previewQuality'))
    else includesLegacy=true
  }
  return quality<0?1:[.76,1,1.28][Math.max(quality,includesLegacy?1:0)]
}

export function CanvasView({canvas}:{canvas:RefObject<HTMLCanvasElement|null>}) {
  const stage=useRef<HTMLDivElement>(null)
  const renderer=useRef<Renderer|null>(null)
  const [kind,setKind]=useState('WebGL 2'), [error,setError]=useState(''), [fullscreen,setFullscreen]=useState(false)
  const [box,setBox]=useState({w:640,h:360}),[zoom,setZoom]=useState(1),[pan,setPan]=useState({x:0,y:0}),[hand,setHand]=useState(false)
  const [showCenter,setShowCenter]=useState(false)
  const drag=useRef<{x:number;y:number;px:number;py:number}|null>(null)
  const width=useStudio(s=>s.project.width), height=useStudio(s=>s.project.height)
  const transparent=useStudio(s=>s.project.transparent), name=useStudio(s=>layerOf(s.project).name)
  const selected=useStudio(s=>{
    const layer=layerOf(s.project)
    return layer.params.field?.mode&&layer.params.field.mode in fieldCenters?layer:undefined
  })
  const field=selected?.params.field
  const centerKeys=field&&field.mode in fieldCenters?fieldCenters[field.mode as keyof typeof fieldCenters]:undefined
  const fit=()=>{setPan({x:0,y:0});setZoom(1)}
  const changeZoom=(factor:number)=>setZoom(value=>clamp(value*factor,.25,4))

  useEffect(()=>{
    const el=stage.current!
    const observer=new ResizeObserver(([entry])=>setBox({w:entry.contentRect.width,h:entry.contentRect.height}))
    observer.observe(el)
    const onWheel=(e:WheelEvent)=>{e.preventDefault();setZoom(z=>clamp(z*Math.exp(-e.deltaY*.0018),.25,4))}
    const onFullscreen=()=>{setFullscreen(document.fullscreenElement===el);fit()}
    el.addEventListener('wheel',onWheel,{passive:false})
    document.addEventListener('fullscreenchange',onFullscreen)
    return ()=>{observer.disconnect();el.removeEventListener('wheel',onWheel);document.removeEventListener('fullscreenchange',onFullscreen)}
  },[])

  useEffect(()=>{
    const el=canvas.current!
    const start=()=>{try{renderer.current=gpuRenderer(el)??canvasRenderer(el);setKind(renderer.current.kind);setError('')}catch(err){setError((err as Error).message)}}
    start()
    let frame=0,previous=-Infinity,lastRendered=-1
    const draw=()=>{
      const engine=renderer.current
      if(!engine)return
      const time=playhead()
      const music=useTransport.getState().playing?undefined:sampleMusic()
      try {engine.draw(useStudio.getState().project,time,music,'preview');lastRendered=time;el.dataset.rendered='true';setError('')}catch(err){delete el.dataset.rendered;setError((err as Error).message)}
    }
    const playing=()=>useTransport.getState().playing||useMusic.getState().playing
    const tick=(now:number)=>{
      frame=0
      if(!playing())return
      const fps=useStudio.getState().project.fps
      const previewFps=useMusic.getState().playing?Math.max(30,fps):fps
      if(now-previous>=1000/previewFps-2){draw();previous=now}
      frame=requestAnimationFrame(tick)
    }
    const syncPlayback=()=>{
      if(playing()) {
        if(!frame){previous=-Infinity;frame=requestAnimationFrame(tick)}
      }else {
        cancelAnimationFrame(frame);frame=0
      }
    }
    let multiplier=previewScale(useStudio.getState().project)
    const synchronizeSize=()=>{
      const rect=el.getBoundingClientRect()
      const scale=Math.min((window.devicePixelRatio||1)*multiplier,1.5*multiplier,1920/Math.max(1,rect.width,rect.height))
      const w=Math.max(1,Math.round(rect.width*scale)),h=Math.max(1,Math.round(rect.height*scale))
      if(el.width===w&&el.height===h)return false
      el.width=w;el.height=h
      return true
    }
    const size=new ResizeObserver(()=>{if(synchronizeSize())draw()})
    size.observe(el)
    const unsub=useStudio.subscribe((s,p)=>{
      if(s.project===p.project)return
      const nextScale=s.project.layers===p.project.layers?multiplier:previewScale(s.project)
      if(nextScale!==multiplier){multiplier=nextScale;synchronizeSize()}
      draw()
    })
    const transport=useTransport.subscribe((s,p)=>{
      if(s.playing!==p.playing)syncPlayback()
      if(!s.playing&&lastRendered!==playhead())draw()
    })
    const music=useMusic.subscribe((s,p)=>{
      if(s.playing!==p.playing)syncPlayback()
      if(s.revision!==p.revision||s.strength!==p.strength)draw()
    })
    const lost=(e:Event)=>{e.preventDefault();delete el.dataset.rendered;setError('图形上下文已断开，正在等待恢复…')}
    const restore=()=>{start();draw()}
    el.addEventListener('webglcontextlost',lost)
    el.addEventListener('webglcontextrestored',restore)
    draw()
    return ()=>{cancelAnimationFrame(frame);size.disconnect();unsub();transport();music();el.removeEventListener('webglcontextlost',lost);el.removeEventListener('webglcontextrestored',restore);renderer.current?.dispose();renderer.current=null}
  },[canvas])

  const ratio=width/height
  const availableW=Math.max(60, box.w-(box.w>740?104:70)),availableH=Math.max(60,box.h-117)
  const designW=Math.min(availableW,availableH*ratio),designH=designW/ratio
  const startPan=(e:ReactPointerEvent<HTMLDivElement>)=>{
    if(e.button!==1&&(!hand||e.button!==0))return
    if((e.target as HTMLElement).closest('button'))return
    e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={x:e.clientX,y:e.clientY,px:pan.x,py:pan.y}
  }
  const movePan=(e:ReactPointerEvent<HTMLDivElement>)=>{
    const d=drag.current
    if(d)setPan({x:d.px+e.clientX-d.x,y:d.py+e.clientY-d.y})
  }
  const full=async()=>{
    if(document.fullscreenElement){await document.exitFullscreen();return}
    try{await stage.current?.requestFullscreen()}catch{setFullscreen(v=>!v)}
  }

  return <div ref={stage} className={`stage ${hand?'panning':''} ${fullscreen?'full':''}`} onPointerDown={startPan} onPointerMove={movePan} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}>
    <div className="stage-top"><span><Scan size={15}/> 画布</span><span className="graphics-status"><i/>{kind==='WebGL 2'?'实时 GPU':'Canvas 2D'}</span></div>
    <div className="artboard-center">
      <div className={`artboard ${transparent?'checker':''}`} style={{width:designW*zoom,height:designH*zoom,transform:`translate(${pan.x}px,${pan.y}px)`}}>
        <div className="artboard-name"><Waveform size={12}/>{name}</div>
        <canvas ref={canvas} role="img" aria-label="程序音波实时预览"/>
        {showCenter&&selected&&field&&centerKeys&&!selected.locked&&<AdvancedCenter key={selected.id+field.mode} canvas={canvas} field={field}
          keys={centerKeys} rotation={selected.params.rotation} aspect={ratio}/>}
        <i className="corner nw"/><i className="corner ne"/><i className="corner sw"/><i className="corner se"/>
      </div>
    </div>
    {error&&<div role="status" className="graphics-error">{error}</div>}
    <div className="stage-bottom">
      <div className="canvas-note"><span className="canvas-axis">＋</span><span>{width} × {height}</span></div>
      <div className="toolgroup">
        <IconButton label="指针工具" active={!hand} onClick={()=>setHand(false)}><Cursor size={15}/></IconButton>
        <IconButton label="平移工具" active={hand} onClick={()=>setHand(true)}><Hand size={16}/></IconButton>
        {centerKeys&&<IconButton label="编辑场中心" aria-pressed={showCenter} active={showCenter} disabled={selected?.locked} onClick={()=>setShowCenter(value=>!value)}><Crosshair size={16}/></IconButton>}
        <span className="vline"/>
        <IconButton label="缩小画布" onClick={()=>changeZoom(.8)}><Minus size={14}/></IconButton>
        <button className="zoom-readout" title="重置缩放" onClick={fit}>{Math.round(zoom*100)}%</button>
        <IconButton label="放大画布" onClick={()=>changeZoom(1.25)}><Plus size={14}/></IconButton>
        <span className="vline"/>
        <IconButton label="适应画布" onClick={fit}><CornersOut size={15}/></IconButton>
        <IconButton label={fullscreen?'退出全屏':'全屏预览'} onClick={()=>void full()}>{fullscreen?<X size={15}/>:<ArrowsOut size={15}/>}</IconButton>
      </div>
    </div>
  </div>
}
