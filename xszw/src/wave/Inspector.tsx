import { BookmarkSimple } from '@phosphor-icons/react/BookmarkSimple'
import { fieldChoices, fieldControls, fieldGlowKeys, fieldKeys, fieldNames, fieldValue, lightPlacement, normalizeFieldValue, renderModes, switchKeys, transformKeys } from './fields'
import type { FieldKey, FieldLight, FieldSettings, RenderMode } from './fields'
import { fieldMotionLabel } from './advanced-config'
import { normalizePaletteHex } from './palette'
import { ArrowCounterClockwiseIcon as ArrowCounterClockwise } from '@phosphor-icons/react/ArrowCounterClockwise'
import { X } from '@phosphor-icons/react/X'
import { optionLabel } from './labels'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { CubeIcon as Cube } from '@phosphor-icons/react/Cube'
import { GitBranchIcon as GitBranch } from '@phosphor-icons/react/GitBranch'
import { LineSegmentsIcon as LineSegments } from '@phosphor-icons/react/LineSegments'
import { LockKeyIcon as LockKey } from '@phosphor-icons/react/LockKey'
import { PaletteIcon as Palette } from '@phosphor-icons/react/Palette'
import { ShuffleIcon as Shuffle } from '@phosphor-icons/react/Shuffle'
import { SparkleIcon as Sparkle } from '@phosphor-icons/react/Sparkle'
import { TimerIcon as Timer } from '@phosphor-icons/react/Timer'
import { WaveformIcon as Waveform } from '@phosphor-icons/react/Waveform'
import { isValidElement, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { baseCurves, baseParams, clamp, colorModes, easings, functions, hexValid, mappings, modes, motions, rgb, sets } from './model'
import type { Family, Params, Stop } from './model'
import { presetCatalog, presets } from './presets'
import { layerOf, useStudio } from './store'
import { IconButton, NumberBox, ParameterSlider, RandomLock, Select, Slider } from './ui'

function Group({name,icon,children,initial=false}:{name:string;icon:ReactNode;children:ReactNode;initial?:boolean}){
  const [open,setOpen]=useState(initial)
  return <section className={`control-section parameter-section ${open?'expanded':''}`}>
    <button className="section-toggle" onClick={()=>setOpen(!open)} aria-expanded={open}>{icon}<span>{optionLabel(name)}</span><CaretDown size={12} className="section-caret"/></button>
    {open&&<div className="section-body">{children}</div>}
  </section>
}
function Field({label,param,children}:{label:string;param?:keyof Params;children:ReactNode}){
  return <div className={`field-row ${isValidElement(children)&&children.type===Select?'has-select':''}`}><span>{label}{param&&<RandomLock param={param} label={label}/>}</span>{children}</div>
}
function ColorValue({value,onChange,label,disabled,allowShortHex=false}:{value:string;onChange:(v:string)=>void;label:string;disabled:boolean;allowShortHex?:boolean}){
  return <div className="color-value"><input type="color" value={value} aria-label={label} disabled={disabled} onPointerDown={()=>useStudio.getState().begin()}
    onInput={e=>onChange(e.currentTarget.value)} onChange={e=>{onChange(e.target.value);useStudio.getState().end()}} onBlur={()=>useStudio.getState().end()}/>
  <input key={value} aria-label={label+'十六进制值'} defaultValue={value} disabled={disabled} maxLength={allowShortHex?9:7}
    onBlur={e=>{
      const input=e.target.value.trim()
      const hex=allowShortHex?normalizePaletteHex(input):hexValid(input)?input:undefined
      if(hex)onChange(hex)
      e.target.value=hex??value
    }}
    onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/></div>
}
const colorRoles = [
  ['coreColor','核心高亮色'], ['bodyColor','主体色'], ['edgeColor','边缘色'], ['haloColor','光晕色'],
] as const

function Gradients({p,defaults,locked}:{p:Params;defaults:Params;locked:boolean}){
  const store=useStudio.getState(), [selection,setSelection]=useState(0)
  const index=Math.min(p.stops.length-1,selection), stop=p.stops[index]
  const main=p.paletteMain??p.bodyColor
  const stops=p.stops.toSorted((a,b)=>a.position-b.position)
  const change=(patch:Partial<Stop>)=>store.param('stops',p.stops.map((item,i)=>i===index?{...item,...patch}:item))
  const add=(position:number)=>{
    if(locked||p.stops.length>=8)return
    const closest=stops.reduce((a,b)=>Math.abs(a.position-position)<Math.abs(b.position-position)?a:b)
    store.param('stops',[...p.stops,{...closest,position}]);setSelection(p.stops.length)
  }
  const gradient=`linear-gradient(90deg,${stops.map(({color,position,alpha})=>`rgba(${rgb(color).map(v=>Math.round(v*255)).join(',')},${alpha}) ${position*100}%`).join(',')})`
  const defaultStop=defaults.stops[index]??{color:defaults.bodyColor,alpha:1,position:index/(p.stops.length-1||1)}
  const defaultChannels=rgb(defaultStop.color).map(v=>Math.round(v*255))
  const channels=rgb(stop.color).map(v=>Math.round(v*255))
  return <>
    <Field label="配色模式" param="colorMode"><Select value={p.colorMode} items={colorModes} onChange={v=>store.param('colorMode',v)} label="配色模式" disabled={locked}/></Field>
    {p.colorMode==='Analogous'&&<div className="analogous-palette">
      <Field label="主色"><ColorValue value={main} onChange={color=>{
        if(color===main.toLowerCase())return
        store.generatePalette(color)
        setSelection(2)
      }} label="主色" disabled={locked} allowShortHex/></Field>
      <p className="palette-hint">输入主色后按回车生成配色，再用下方设置微调。</p>
      <button type="button" className="secondary palette-regenerate" disabled={locked}
        onClick={()=>{store.generatePalette(main);setSelection(2)}}>用主色重新生成</button>
    </div>}
    <Field label="颜色映射" param="mapping"><Select value={p.mapping} items={mappings} onChange={v=>store.param('mapping',v)} label="颜色映射" disabled={locked}/></Field>
    {p.colorMode!=='Solid'&&<>
      <Field label="渐变色标" param="stops"><div className="mini-actions"><button disabled={locked||p.stops.length>=8} onClick={()=>add(.5)} title="添加色标">+</button>
        <button disabled={locked||p.stops.length<=2} onClick={()=>{store.param('stops',p.stops.filter((_,i)=>i!==index));setSelection(Math.max(0,index-1))}} title="删除选中色标">−</button></div></Field>
      <div className="gradient-track" style={{'--gradient':gradient} as CSSProperties} onDoubleClick={e=>{const rect=e.currentTarget.getBoundingClientRect();add(clamp((e.clientX-rect.left)/rect.width))}}>
        {p.stops.map((s,i)=><button key={i} type="button" className={index===i?'selected':''} style={{left:`${s.position*100}%`,background:s.color}} aria-label={`色标 ${i+1}`} disabled={locked}
          onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);store.begin();setSelection(i)}}
          onPointerMove={e=>{
            if(!e.currentTarget.hasPointerCapture(e.pointerId))return
            const rect=e.currentTarget.parentElement!.getBoundingClientRect()
            const position=clamp((e.clientX-rect.left)/rect.width)
            const now=layerOf(useStudio.getState().project).params.stops
            store.param('stops',now.map((item,j)=>i===j?{...item,position}:item))
          }}
          onPointerUp={()=>store.end()} onPointerCancel={()=>store.end()} onClick={()=>setSelection(i)}/>)}
      </div>
      <Field label="色标颜色"><ColorValue value={stop.color} onChange={v=>change({color:v})} label="色标颜色" disabled={locked}/></Field>
      <div className="rgb-fields">{channels.map((value,i)=><NumberBox key={i} label={['红色分量','绿色分量','蓝色分量'][i]} value={value} defaultValue={defaultChannels[i]} min={0} max={255} disabled={locked} onChange={v=>change({color:'#'+channels.map((c,j)=>Math.round(i===j?v:c).toString(16).padStart(2,'0')).join('')})}/>)}</div>
      <Field label="色标不透明度"><NumberBox label="色标不透明度" value={stop.alpha*100} defaultValue={defaultStop.alpha*100} min={0} max={100} unit="%" disabled={locked} onChange={alpha=>change({alpha:alpha/100})}/></Field>
      <Field label="色标位置"><NumberBox label="色标位置" value={stop.position*100} defaultValue={defaultStop.position*100} min={0} max={100} unit="%" disabled={locked} onChange={position=>change({position:position/100})}/></Field>
    </>}
    {colorRoles.map(([key,role])=>{
      const label=p.field?.mode==='LiquidField'&&key==='coreColor'?'光源颜色':role
      return <Field key={key} label={label} param={key}>
        <ColorValue value={p[key]} onChange={v=>store.param(key,v)} label={label} disabled={locked}/>
      </Field>
    })}
  </>
}
const modeLabel=(mode:RenderMode)=>mode==='Waveform'?'音波':fieldNames[mode]

function RenderModeSelect({p,locked}:{p:Params;locked:boolean}){
  const value=p.field?.mode??'Waveform'
  const options:string[]=renderModes.map(modeLabel)
  const current=renderModes.includes(value)?modeLabel(value):modeLabel(value)+'（已归档）'
  if(!options.includes(current))options.push(current)
  return <Field label="渲染模式"><Select label="渲染模式" items={options} value={current}
    disabled={locked} onChange={label=>{const mode=renderModes.find(item=>modeLabel(item)===label);if(mode)useStudio.getState().setRenderMode(mode)}}/></Field>
}

function FieldControls({field,defaults,locked,keys}:{field:FieldSettings;defaults?:FieldSettings;locked:boolean;keys:readonly FieldKey[]}){
  const change=(key:FieldKey,value:number)=>{
    useStudio.getState().patchLayer(layer=>{
      const current=layer.params.field
      if(current?.mode!==field.mode)return layer
      const next=normalizeFieldValue(key,value)
      if(fieldValue(current,key)===next)return layer
      return {...layer,params:{...layer.params,field:{...current,values:{...current.values,[key]:next}}}}
    })
  }
  return <>{keys.map(key=>{
    const spec=fieldControls[key],label=spec[0],value=fieldValue(field,key),choices=fieldChoices[key]
    if(switchKeys.has(key))return <div key={key} className="toggle-row"><span>{label}</span>
      <button type="button" className={`switch ${value?'on':''}`} role="switch" aria-label={label} aria-checked={!!value}
        disabled={locked} onClick={()=>change(key,value?0:1)}><span/></button>
    </div>
    if(choices)return <Field key={key} label={label}><Select label={label} items={choices} value={choices[value]} disabled={locked} onChange={choice=>change(key,choices.indexOf(choice))}/></Field>
    return <ParameterSlider key={key} name={key} spec={spec} value={value} disabled={locked}
      defaultValue={defaults&&fieldValue(defaults,key)} onChange={value=>change(key,value)}/>
  })}</>
}

function AmbientLights({field,p,defaults,locked}:{field:FieldSettings;p:Params;defaults:Params;locked:boolean}){
  const [selected,setSelected]=useState(0)
  const count=fieldValue(field,'lightCount'),index=Math.min(selected,count-1)
  const source=lightPlacement(field,index,p.seed)
  const defaultSource=lightPlacement(defaults.field??{...field,lights:[]},index,defaults.seed)
  const lights=Array.from({length:count},(_,i)=>`光源 ${i+1}`)
  const update=(patch:FieldLight|undefined)=>useStudio.getState().patchLayer(layer=>{
    const current=layer.params.field
    if(current?.mode!=='AmbientGlow')return layer
    const entries=Array.from({length:5},(_,i)=>current.lights?.[i]??{})
    entries[index]=patch?{...entries[index],...patch}:{}
    return {...layer,params:{...layer.params,field:{...current,lights:entries}}}
  })
  return <details className="more-params"><summary>单独设置光源</summary>
    <Field label="光源"><Select label="独立光源" items={lights} value={lights[index]} onChange={item=>setSelected(lights.indexOf(item))}/></Field>
    <Field label="相对光源 X"><NumberBox label="独立光源 X" value={source.x} defaultValue={defaultSource.x} min={-100} max={100} step={1} unit="%" disabled={locked} onChange={x=>update({x})}/></Field>
    <Field label="相对光源 Y"><NumberBox label="独立光源 Y" value={source.y} defaultValue={defaultSource.y} min={-100} max={100} step={1} unit="%" disabled={locked} onChange={y=>update({y})}/></Field>
    <Field label="独立光源颜色"><ColorValue label="独立光源颜色" value={source.color??p.coreColor} disabled={locked} onChange={color=>update({color})}/></Field>
    <button className="secondary" disabled={locked} onClick={()=>update(undefined)}>恢复跟随光场</button>
  </details>
}

const randomGroups=['All','Geometry','Line','Color','Glow','Distortion','Animation'] as const
export function Inspector({onClose,onSave,saveLabel,saveDisabled}:{onClose:()=>void;onSave:()=>void;saveLabel:string;saveDisabled:boolean}){
  const layer=useStudio(s=>layerOf(s.project)), preset=layer.preset
  const custom=useStudio(s=>s.custom)
  const canvasWidth=useStudio(s=>s.project.width), canvasHeight=useStudio(s=>s.project.height)
  const [family,setFamily]=useState<Family|'All'>('All'),[fixedSeed,setFixedSeed]=useState(false)
  const p=layer.params, s=useStudio.getState(), locked=layer.locked
  const unit=Math.min(canvasWidth/1920,canvasHeight/1080)
  const distributionNote=p.layout==='Fit width'
    ? `平均间距 ${(canvasWidth*p.width/100/(p.count-1)).toFixed(1)} 像素`
    : `音波总宽 ${Math.round((p.count-1)*p.spacing*unit)} 像素`
  const source=[...presetCatalog,...custom].find(item=>item.id===preset)
  const field=p.field
  const defaultsCatalog=field&&!renderModes.includes(field.mode)?presetCatalog:presets
  const matching=source?.params.field?.mode===field?.mode?source:defaultsCatalog.find(item=>item.params.field?.mode===field?.mode)
  const defaults=matching?.params??baseParams
  const sliders=(group:string,start=0,end?:number)=>sets[group].slice(start,end).map(key=><Slider name={key} key={key} value={p[key]} defaultValue={defaults[key]} disabled={locked||(key==='width'&&p.layout==='Fixed spacing')||(key==='spacing'&&p.layout==='Fit width')}/>)
  const roll=()=>s.randomize(family,fixedSeed?layerOf(useStudio.getState().project).params.seed:crypto.getRandomValues(new Uint32Array(1))[0]>>>1)
  const reset=()=>s.patchLayer(l=>({...l,params:structuredClone(defaults),curves:structuredClone(matching?.curves??baseCurves()),keyframes:[]}))
  return <aside className="properties inspector" aria-label="音波参数">
    <div className="properties-header">
      <div className="wave-inspector-heading"><Waveform size={18}/><h2 title={layer.name}>{layer.name}</h2>{locked&&<LockKey size={14} aria-label="图层已锁定"/>}</div>
      <IconButton label="恢复预设默认值" disabled={locked} onClick={reset}><ArrowCounterClockwise size={17}/></IconButton>
      <IconButton className="wave-panel-close" label="关闭参数面板" onClick={onClose}><X size={16}/></IconButton>
    </div>
    <div className="properties-scroll inspector-scroll">
      <div className="upload-card wave-random-options">
        <div className="wave-random-ranges" role="radiogroup" aria-label="随机范围">
          {randomGroups.map(group=><label key={group}>
            <input type="radio" name="wave-random-family" checked={family===group} onChange={()=>setFamily(group)} disabled={locked}/>
            <span>{group==='All'?'全部随机':optionLabel(group)}</span>
          </label>)}
        </div>
        <div className="field-row wave-random-seed">
          <span><label><input type="checkbox" checked={fixedSeed} onChange={e=>setFixedSeed(e.target.checked)} disabled={locked}/>固定种子</label><RandomLock param="seed" label="随机种子"/></span>
          <NumberBox value={p.seed} defaultValue={defaults.seed} min={0} max={2147483647} label="随机种子数值" disabled={locked} onChange={value=>{
            s.param('seed',Math.floor(value));setFixedSeed(true)
          }}/>
        </div>
      </div>
      <div className="quick-actions">
        <button type="button" disabled={locked} onClick={roll}><Shuffle size={16}/>随机</button>
        <button type="button" disabled={locked} onClick={reset}><ArrowCounterClockwise size={16}/>重置</button>
      </div>
      {field?<Group key={field.mode} name={fieldNames[field.mode]} icon={<Waveform size={16}/>} initial>
        <RenderModeSelect p={p} locked={locked}/>
        <FieldControls field={field} defaults={defaults.field} keys={fieldKeys[field.mode].slice(0,6)} locked={locked}/>
        <details className="more-params"><summary>更多光场参数</summary>
          <FieldControls field={field} defaults={defaults.field} keys={fieldKeys[field.mode].slice(6)} locked={locked}/>
        </details>
        {field.mode==='AmbientGlow'&&<AmbientLights field={field} p={p} defaults={defaults} locked={locked}/>}
      </Group>:<>
      <Group name="Geometry" icon={<Waveform size={16}/>} initial>
        <Field label="数学函数" param="wave"><Select value={p.wave} items={functions} onChange={v=>s.param('wave',v)} label="波形函数" disabled={locked}/></Field>
        {sliders('Geometry',0,4)}
        <details className="more-params"><summary>更多造型参数</summary><RenderModeSelect p={p} locked={locked}/>{sliders('Geometry',4)}</details>
      </Group>
      <Group name="Line" icon={<LineSegments size={16}/>} initial>
        <Field label="线条样式" param="lineMode"><Select value={p.lineMode} items={modes} onChange={v=>s.param('lineMode',v)} label="线条样式" disabled={locked}/></Field>
        {sliders('Line',0,2)}
        <details className="more-params"><summary>更多线条参数</summary>
          <Field label="分布方式" param="layout"><Select value={p.layout} items={['Fit width','Fixed spacing']} onChange={v=>s.param('layout',v)} label="线条分布方式" disabled={locked}/></Field>
          <p className="distribution-note">{distributionNote}</p>
          {sliders('Line',2)}
        </details>
      </Group>
      </>}
      <Group name="Color" icon={<Palette size={16}/>}><Gradients p={p} defaults={defaults} locked={locked}/></Group>
      <Group name="Glow" icon={<Sparkle size={16}/>}>{field?fieldGlowKeys.map(key=><Slider key={key} name={key} value={p[key]} defaultValue={defaults[key]} disabled={locked}/>):sliders('Glow')}</Group>
      <Group name="Distortion" icon={<Cube size={16}/>}>{field?<>
        <Slider name="rotation" value={p.rotation} defaultValue={defaults.rotation} disabled={locked}/>
        <FieldControls field={field} defaults={defaults.field} keys={transformKeys} locked={locked}/>
      </>:sliders('Distortion')}</Group>
      {!field&&<Group name="Curves" icon={<GitBranch size={16}/>}>
        <Field label="边界模式" param="symmetric"><Select value={p.symmetric?'Symmetric':'Independent'} items={['Independent','Symmetric']} label="曲线边界模式" disabled={locked} onChange={v=>s.param('symmetric',v==='Symmetric')}/></Field>
      </Group>}
      <Group name="Animation" icon={<Timer size={16}/>}>
        <Field label="动画模式" param="animation"><Select value={p.animation} items={motions} labelFor={value=>fieldMotionLabel(field?.mode,value)} onChange={v=>s.param('animation',v)} label="动画模式" disabled={locked}/></Field>
        <Field label="播放方向" param="direction"><Select value={p.direction} items={['Forward','Reverse']} onChange={v=>s.param('direction',v)} label="动画方向" disabled={locked}/></Field>
        <Field label="缓动方式" param="easing"><Select value={p.easing} items={easings} onChange={v=>s.param('easing',v)} label="动画缓动方式" disabled={locked}/></Field>
        {sliders('Animation')}
      </Group>
      <button className="save-panel button quiet" onClick={onSave} disabled={saveDisabled}><BookmarkSimple size={17}/>{saveLabel}</button>
    </div>
  </aside>
}
