import { fieldTimelineKeys } from './fields'
import { advancedCurves, fieldMotionLabel } from './advanced-config'
import type { FieldMode } from './fields'
import { fieldCurves } from './field-presets'
import { presetCatalog, projectDefaults } from './presets'
import { ArrowCounterClockwiseIcon as ArrowCounterClockwise } from '@phosphor-icons/react/ArrowCounterClockwise'
import { ArrowsLeftRightIcon as ArrowsLeftRight } from '@phosphor-icons/react/ArrowsLeftRight'
import { ArrowsDownUpIcon as ArrowsDownUp } from '@phosphor-icons/react/ArrowsDownUp'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { CaretUpIcon as CaretUp } from '@phosphor-icons/react/CaretUp'
import { DiamondIcon as Diamond } from '@phosphor-icons/react/Diamond'
import { DiceFiveIcon as DiceFive } from '@phosphor-icons/react/DiceFive'
import { GitBranchIcon as GitBranch } from '@phosphor-icons/react/GitBranch'
import { MinusIcon as Minus } from '@phosphor-icons/react/Minus'
import { MusicNotesIcon as MusicNotes } from '@phosphor-icons/react/MusicNotes'
import { PauseIcon as Pause } from '@phosphor-icons/react/Pause'
import { PlayIcon as Play } from '@phosphor-icons/react/Play'
import { PlusIcon as Plus } from '@phosphor-icons/react/Plus'
import { SquareIcon as Square } from '@phosphor-icons/react/Square'
import { TimerIcon as Timer } from '@phosphor-icons/react/Timer'
import { TrashIcon as Trash } from '@phosphor-icons/react/Trash'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { segmentHandles } from './curves'
import { baseCurves, clamp, controls, curveNames, hash, normalizeNumber, motions } from './model'
import type { CurveId, Numeric, Point } from './model'
import { pauseMusic, stopMusic, toggleMusic, useMusic } from './music'
import { MusicPlayer } from './MusicPlayer'
import { layerOf, useStudio } from './store'
import { pause, playhead, seek, stop, togglePlayback, useTransport } from './transport'
import { IconButton, NumberBox, Select } from './ui'

type Drag = {index:number; handle?:'in'|'out'}
const xPad=42, yPad=12
function curvePath(points:Point[],xOf:(x:number)=>number,yOf:(y:number)=>number){
  const xy=(point:Point)=>`${xOf(point.x)},${yOf(point.y)}`
  let path='M'+xy(points[0])
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1]
    if(a.linear&&b.linear){path+=' L'+xy(b);continue}
    const [out,incoming]=segmentHandles(points,i)
    path+=` C${xOf(out[0])},${yOf(out[1])} ${xOf(incoming[0])},${yOf(incoming[1])} ${xy(b)}`
  }
  return path
}
const invertHandle=(handle:Point['out'],axis:'x'|'y'):Point['out']=>handle?[axis==='x'?1-handle[0]:handle[0],axis==='y'?1-handle[1]:handle[1]]:undefined

const fieldCurveNames:Partial<Record<FieldMode,Partial<Record<CurveId,string>>>>={
  SolarField:{amplitude:'能量聚集'},
  AuroraRibbon:{center:'丝带路径'},
  HorizonEnergy:{amplitude:'高度包络',center:'地平线'},
  ...advancedCurves,
}
function CurveEditor(){
  const layer=useStudio(s=>layerOf(s.project))
  const mode=layer.params.field?.mode
  const labels=mode?(fieldCurveNames[mode]??{}):curveNames
  const entries=Object.entries(labels) as [CurveId,string][]
  const [curve,setCurve]=useState<CurveId>(entries[0]?.[0]??'amplitude'),[selected,setSelected]=useState<number|null>(null)
  const svg=useRef<SVGSVGElement>(null),drag=useRef<Drag|null>(null)
  const [size,setSize]=useState({width:880,height:154})
  useEffect(()=>{
    const graph=svg.current
    if(!graph)return
    const observer=new ResizeObserver(([entry])=>setSize({width:entry.contentRect.width,height:entry.contentRect.height}))
    observer.observe(graph)
    return ()=>observer.disconnect()
  },[])
  const graphW=Math.max(80,size.width),graphH=Math.max(55,size.height),xEnd=graphW-22,yEnd=graphH-27
  const xOf=(x:number)=>xPad+(xEnd-xPad)*x, yOf=(y:number)=>yEnd-(yEnd-yPad)*y
  const points=layer.curves[curve],path=curvePath(points,xOf,yOf), store=useStudio.getState()
  const selectedPoint=selected===null?undefined:points[selected]
  const locked=layer.locked
  const write=(next:Point[])=>store.patchLayer(l=>({...l,curves:{...l.curves,[curve]:next}}))
  const fromEvent=(e:{clientX:number;clientY:number})=>{
    const rect=svg.current!.getBoundingClientRect()
    return { x:clamp(((e.clientX-rect.left)*graphW/rect.width-xPad)/(xEnd-xPad)), y:clamp((yEnd-(e.clientY-rect.top)*graphH/rect.height)/(yEnd-yPad)) }
  }
  const begin=(e:ReactPointerEvent,index:number,handle?:Drag['handle'])=>{
    if(locked)return
    if(e.button!==0)return
    e.stopPropagation()
    svg.current?.setPointerCapture(e.pointerId)
    drag.current={index,handle};setSelected(index);store.begin()
  }
  const move=(e:ReactPointerEvent)=>{
    const d=drag.current
    if(!d)return
    const input=fromEvent(e), current=layerOf(useStudio.getState().project).curves[curve], point=current[d.index]
    if(d.handle){
      const low=d.handle==='in'?(current[d.index-1]?.x??0):point.x
      const high=d.handle==='in'?point.x:(current[d.index+1]?.x??1)
      write(current.map((node,i)=>i===d.index?{...node,linear:false,[d.handle!]:[clamp(input.x,low,high),input.y]}:node))
      return
    }
    const x=d.index===0?0:d.index===current.length-1?1:clamp(input.x,current[d.index-1].x+.006,current[d.index+1].x-.006)
    const shift=(h:Point['in']):Point['in']=>h?[clamp(h[0]+x-point.x),clamp(h[1]+input.y-point.y)]:undefined
    write(current.map((node,i)=>i===d.index?{...node,x,y:input.y,in:shift(node.in),out:shift(node.out)}:node))
  }
  const end=()=>{if(drag.current){drag.current=null;store.end()}}
  const add=(at:Point)=>{
    if(locked||points.length>=64||at.x<=.006||at.x>=.994||points.some(p=>Math.abs(at.x-p.x)<.006))return
    const next=[...points,at].sort((a,b)=>a.x-b.x)
    write(next);setSelected(next.indexOf(at))
  }
  const remove=()=>{
    if(locked||selected===null||selected===0||selected>=points.length-1)return
    write(points.filter((_,i)=>i!==selected));setSelected(null)
  }
  const transform=(axis:'x'|'y')=>{
    if(locked)return
    const next=points.map(point=>({...point,x:axis==='x'?1-point.x:point.x,y:axis==='y'?1-point.y:point.y,
      in:invertHandle(axis==='x'?point.out:point.in,axis),out:invertHandle(axis==='x'?point.in:point.out,axis)}))
    write(axis==='x'?next.toReversed():next);setSelected(null)
  }
  const handles=selected===null||!selectedPoint||selectedPoint.linear?[]:[
    ...(selected>0?[['in',segmentHandles(points,selected-1)[1]] as const]:[]),
    ...(selected<points.length-1?[['out',segmentHandles(points,selected)[0]] as const]:[]),
  ]
  if(!labels[curve])return <p className="curve-hint">此光场的形状由右侧参数控制。使用时间轴调整动画。</p>
  return <>
    <div className="curve-tools">
      <div className="curve-types">{entries.map(([key,label])=><button
        key={key} className={key===curve?'selected':''} onClick={()=>{setCurve(key);setSelected(null)}}>{label}</button>)}</div>
      <div className="curve-actions">
        <IconButton label="添加曲线节点" disabled={locked||points.length>=64} onClick={()=>{
          const gaps=points.slice(1).map((p,i)=>({a:points[i],b:p}))
          const {a,b}=gaps.reduce((best,gap)=>gap.b.x-gap.a.x>best.b.x-best.a.x?gap:best)
          add({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
        }}><Plus size={14}/></IconButton>
        <IconButton label="删除曲线节点" disabled={locked||selected===null||selected===0||selected===points.length-1} onClick={remove}><Minus size={14}/></IconButton>
        <IconButton label={selectedPoint?.linear?'设为平滑节点':'设为线性节点'} active={selectedPoint?.linear} disabled={locked||!selectedPoint} onClick={()=>write(points.map((p,i)=>i===selected?{...p,linear:!p.linear}:p))}><GitBranch size={13}/></IconButton>
        <IconButton label="水平镜像曲线" disabled={locked} onClick={()=>transform('x')}><ArrowsLeftRight size={14}/></IconButton>
        <IconButton label="垂直反转曲线" disabled={locked} onClick={()=>transform('y')}><ArrowsDownUp size={14}/></IconButton>
        <IconButton label="随机生成曲线" disabled={locked} onClick={()=>{
          const seed=crypto.getRandomValues(new Uint32Array(1))[0]
          write(points.map((p,i)=>({x:p.x,y:clamp(.45+(hash(i,seed)-.5)*.85)})))
        }}><DiceFive size={14}/></IconButton>
        <IconButton label="重置曲线" disabled={locked} onClick={()=>{write((mode?fieldCurves(mode):baseCurves())[curve]);setSelected(null)}}><ArrowCounterClockwise size={14}/></IconButton>
      </div>
    </div>
    {layer.params.symmetric&&(curve==='upper'||curve==='lower')&&<div className="curve-hint">在「曲线」参数中切换为独立上下边界后，此曲线才会生效。</div>}
    <svg className="curve-graph" viewBox={`0 0 ${graphW} ${graphH}`} preserveAspectRatio="none" ref={svg}
      aria-label={`${labels[curve]}曲线图`} tabIndex={0} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onKeyDown={e=>{if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove()}}}
      onDoubleClick={e=>{if(e.target===svg.current||!(e.target as SVGElement).closest('[data-point]'))add(fromEvent(e))}}>
      <defs><linearGradient id="graph-fill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#c6f66c" stopOpacity=".26"/><stop offset="1" stopColor="#c6f66c" stopOpacity=".015"/></linearGradient></defs>
      {[0,.25,.5,.75,1].map(value=><g key={value}><line className="graph-grid" x1={xPad} x2={xEnd} y1={yOf(value)} y2={yOf(value)}/><text x={xPad-11} y={yOf(value)+3} textAnchor="end">{value.toFixed(2)}</text></g>)}
      {Array.from({length:11},(_,i)=><g key={i}><line className="graph-grid" x1={xOf(i/10)} x2={xOf(i/10)} y1={yPad} y2={yEnd}/><text x={xOf(i/10)} y={yEnd+18} textAnchor="middle">{i*10}%</text></g>)}
      <path d={`${path} L${xEnd},${yEnd} L${xPad},${yEnd} Z`} fill="url(#graph-fill)"/>
      <path className="edit-curve" d={path}/>
      {handles.map(([handle,h])=><g key={handle} data-point=""><line className="handle-link" x1={xOf(selectedPoint!.x)} y1={yOf(selectedPoint!.y)} x2={xOf(h[0])} y2={yOf(h[1])}/>
        <circle className="handle-node" cx={xOf(h[0])} cy={yOf(h[1])} r="4" onPointerDown={e=>begin(e,selected!,handle)}/></g>)}
      {points.map((point,i)=><g key={i} data-point="" role="button" tabIndex={0} aria-label={`曲线节点 ${i+1}`} onKeyDown={e=>{
        if(e.key==='Enter'||e.key===' ') {e.preventDefault();setSelected(i)}
        if(!locked&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();write(points.map((p,j)=>i===j?{...p,y:clamp(p.y+(e.key==='ArrowUp'?.02:-.02))}:p))}
      }} onPointerDown={e=>begin(e,i)}>
        <circle className="node-hit" cx={xOf(point.x)} cy={yOf(point.y)} r="11"/>
        <circle className={i===selected?'edit-point selected':'edit-point'} cx={xOf(point.x)} cy={yOf(point.y)} r={i===selected?5:4}/></g>)}
    </svg>
  </>
}

function Timeline(){
  const project=useStudio(s=>s.project),time=useTransport(s=>s.time),layer=layerOf(project)
  const parameters=layer.params.field?fieldTimelineKeys:(Object.keys(controls) as Numeric[])
  const [parameter,setParameter]=useState<Numeric>(layer.params.field?'rotation':'amplitude'),[selected,setSelected]=useState<number|null>(null)
  const dragKey=useRef<{time:number;pointerX:number;moved:boolean}|null>(null)
  const keys=layer.keyframes.filter(k=>k.parameter===parameter&&k.time<project.duration)
  const current=selected===null?undefined:keys.find(k=>k.time===selected)
  const s=useStudio.getState()
  const frameTime=(raw:number)=>clamp(Math.round(raw*project.fps),0,Math.ceil(project.duration*project.fps)-1)/project.fps
  const add=()=>{
    const at=frameTime(playhead())
    pause();seek(at)
    s.patchLayer(l=>({...l,keyframes:[...l.keyframes.filter(k=>k.parameter!==parameter||k.time!==at),{time:at,parameter,value:l.params[parameter]}]}))
    setSelected(at)
  }
  const setKey=(value:number)=>s.patchLayer(l=>({...l,keyframes:l.keyframes.map(k=>k.parameter===parameter&&k.time===selected?{...k,value:normalizeNumber(parameter,value)}:k)}))
  const setTime=(raw:number,from=selected)=>{
    if(from===null)return frameTime(raw)
    const at=frameTime(raw)
    if(at===from || keys.some(key=>key.time===at))return from
    s.patchLayer(l=>({...l,keyframes:l.keyframes.map(k=>k.parameter===parameter&&k.time===from?{...k,time:at}:k)}))
    setSelected(at);pause();seek(at)
    return at
  }
  const setDuration=(duration:number)=>{
    s.update(p=>({...p,duration}));if(time>duration)seek(duration)
  }
  const seekPointer=(e:ReactPointerEvent)=>{
    const rect=e.currentTarget.getBoundingClientRect()
    pause();seek(clamp((e.clientX-rect.left)/rect.width)*project.duration)
  }
  return <div className="timeline">
    <div className="timeline-controls timeline-motion">
      <label>动画模式 <Select label="时间轴动画模式" items={motions} value={layer.params.animation} disabled={layer.locked}
        labelFor={value=>fieldMotionLabel(layer.params.field?.mode,value)}
        onChange={value=>s.param('animation',value)}/></label>
      <span className="timeline-spacer"/>
      <label>时长 <NumberBox label="循环时长" unit="秒" value={project.duration} defaultValue={projectDefaults.duration} min={.1} max={120} step={.1} onChange={setDuration}/></label>
      <Select label="循环时长预设" value={([3,5,10].includes(project.duration)?`${project.duration}s`:'Custom')}
        items={['3s','5s','10s','Custom']} onChange={value=>{
          if(value==='Custom')document.querySelector<HTMLInputElement>('[aria-label="循环时长"]')?.focus()
          else setDuration(parseInt(value))
        }}/>
      <label>帧率 <NumberBox label="项目帧率" value={project.fps} defaultValue={projectDefaults.fps} min={1} max={120} onChange={fps=>s.update(p=>({...p,fps:Math.round(fps)}))}/></label>
    </div>
    <div className="timeline-controls timeline-keys">
      <label>关键帧参数 <select aria-label="关键帧参数" value={parameter} onChange={e=>{setParameter(e.target.value as Numeric);setSelected(null)}}>
        {parameters.map(key=><option key={key} value={key}>{controls[key][0]}</option>)}
      </select></label>
      <button type="button" className="timeline-add" aria-label="添加或更新关键帧" disabled={layer.locked} onClick={add}><Diamond size={14}/> 添加关键帧</button>
      <IconButton label="删除关键帧" disabled={!current||layer.locked} onClick={()=>{s.patchLayer(l=>({...l,keyframes:l.keyframes.filter(k=>k.parameter!==parameter||k.time!==selected)}));setSelected(null)}}><Trash size={14}/></IconButton>
      {current&&<><label>数值 <NumberBox label="关键帧数值" value={current.value} defaultValue={presetCatalog.find(preset=>preset.id===layer.preset)?.params[parameter]??controls[parameter][1]} min={controls[parameter][2]} max={controls[parameter][3]} step={controls[parameter][4]} disabled={layer.locked} onChange={setKey}/></label>
        <label>时间 <NumberBox label="关键帧时间" unit="秒" value={current.time} defaultValue={0} min={0} max={project.duration} step={1/project.fps} disabled={layer.locked} onChange={setTime}/></label></>}
    </div>
    <div className="timeline-ruler" style={{'--time':`${time/project.duration*100}%`} as CSSProperties}>
      <div className="ruler-labels" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);seekPointer(e)}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))seekPointer(e)}}>
        {Array.from({length:6},(_,i)=><span key={i}>{Number((i*project.duration/5).toFixed(2))} 秒</span>)}</div>
      <input type="range" min="0" max={project.duration} step={Math.min(.01,1/project.fps)} value={time} aria-label="播放位置" onChange={e=>{pause();seek(+e.target.value)}}/>
      <div className="timeline-keytrack" onPointerMove={e=>{
        const drag=dragKey.current
        if(!drag)return
        if(!drag.moved&&Math.abs(e.clientX-drag.pointerX)<3)return
        drag.moved=true
        const rect=e.currentTarget.getBoundingClientRect()
        drag.time=setTime((e.clientX-rect.left)/rect.width*project.duration,drag.time)
      }} onPointerUp={()=>{if(dragKey.current){dragKey.current=null;s.end()}}}
      onLostPointerCapture={()=>{if(dragKey.current){dragKey.current=null;s.end()}}}>
        {keys.map(k=><IconButton key={k.time} className="timeline-key" style={{left:`${k.time/project.duration*100}%`}}
          label={`选择 ${k.time.toFixed(2)} 秒的关键帧`} active={k.time===selected}
          onPointerDown={e=>{
            if(layer.locked||e.button!==0)return
            e.currentTarget.parentElement?.setPointerCapture(e.pointerId)
            dragKey.current={time:k.time,pointerX:e.clientX,moved:false}
            s.begin();setSelected(k.time);pause();seek(k.time)
          }}
          onClick={()=>{setSelected(k.time);pause();seek(k.time)}}><Diamond size={14} weight="fill"/></IconButton>)}
      </div>
      <i className="playhead"/>
    </div>
    <p className="timeline-hint">{layer.params.animation==='Static'
      ? '静态模式下，为同一参数设置两个不同数值的关键帧即可生成动画。'
      : '点击播放预览查看动效，或拖动标尺查看任意时刻。菱形代表关键帧。'}</p>
  </div>
}
export function Editor(){
  const [tab,setTab]=useState<'curves'|'timeline'|'music'>('curves')
  const [collapsed,setCollapsed]=useState(false)
  const time=useTransport(s=>s.time),playing=useTransport(s=>s.playing)
  const musicPlaying=useMusic(s=>s.playing)
  const duration=useStudio(s=>s.project.duration)
  const activeKind=useStudio(s=>layerOf(s.project).params.field?.mode??'Waveform')
  const curveKey=useStudio(s=>{const layer=layerOf(s.project);return layer.id+':'+layer.preset})
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(e.code!=='Space'||e.repeat||e.defaultPrevented||(e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable],dialog,button,[role=button]'))return
      e.preventDefault()
      const music=useMusic.getState()
      if(music.playing||(tab==='music'&&music.name))void toggleMusic()
      else toggleAnimationPreview()
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[tab])
  return <section className={`editor ${collapsed?'collapsed':tab==='curves'?'':tab+'-open'}`} aria-label="曲线与动画编辑器">
    <div className="editor-heading">
      <div className="editor-tabs"><button className={tab==='curves'?'selected':''} onClick={()=>{setTab('curves');setCollapsed(false)}}><GitBranch size={15}/> 曲线编辑</button>
        <button className={tab==='timeline'?'selected':''} onClick={()=>{setTab('timeline');setCollapsed(false)}}><Timer size={15}/> 时间轴</button>
        <button className={tab==='music'?'selected':''} aria-pressed={tab==='music'} onClick={()=>{setTab('music');setCollapsed(false)}}><MusicNotes size={15}/> 音乐</button>
      </div>
      <div className="transport">
        {(tab!=='music'||playing||(collapsed&&musicPlaying))&&(musicPlaying?<>
          <button type="button" className="preview-play playing" aria-label="暂停音乐" onClick={()=>pauseMusic()}>
            <Pause size={13} weight="fill"/><span>暂停音乐</span>
          </button>
          <IconButton label="停止音乐" onClick={stopMusic}><Square size={11} weight="fill"/></IconButton>
          <span className="vline"/>
        </>:<>
          <button type="button" className={`preview-play ${playing?'playing':''}`} aria-label={playing?'暂停动画':'播放动画'} onClick={toggleAnimationPreview}>
            {playing?<Pause size={13} weight="fill"/>:<Play size={13} weight="fill"/>}
            <span>{playing?'暂停预览':'播放预览'}</span>
          </button>
          <IconButton label="停止动画" onClick={stop}><Square size={11} weight="fill"/></IconButton>
          <span className="timecode">{time.toFixed(2)}<small> / {duration.toFixed(2)} 秒</small></span>
          <span className="vline"/>
        </>)}
        <IconButton label={collapsed?'展开编辑器':'折叠编辑器'} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<CaretUp size={14}/>:<CaretDown size={14}/>}</IconButton>
      </div>
    </div>
    {!collapsed&&(tab==='curves'?<CurveEditor key={activeKind+':'+curveKey}/>:tab==='timeline'?<Timeline key={activeKind}/>:<MusicPlayer/>)}
  </section>
}

function toggleAnimationPreview(){
  if(useMusic.getState().name)pauseMusic(true)
  togglePlayback()
}
