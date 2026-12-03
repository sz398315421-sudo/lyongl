import type { SavedWave } from './collections'
import { X } from '@phosphor-icons/react/X'
import { ArrowDownIcon as ArrowDown } from '@phosphor-icons/react/ArrowDown'
import { ArrowUpIcon as ArrowUp } from '@phosphor-icons/react/ArrowUp'
import { BookmarkSimpleIcon as BookmarkSimple } from '@phosphor-icons/react/BookmarkSimple'
import { CheckIcon as Check } from '@phosphor-icons/react/Check'
import { CopyIcon as Copy } from '@phosphor-icons/react/Copy'
import { EyeIcon as Eye } from '@phosphor-icons/react/Eye'
import { EyeSlashIcon as EyeSlash } from '@phosphor-icons/react/EyeSlash'
import { StackIcon as Stack } from '@phosphor-icons/react/Stack'
import { LockKeyIcon as LockKey } from '@phosphor-icons/react/LockKey'
import { LockKeyOpenIcon as LockKeyOpen } from '@phosphor-icons/react/LockKeyOpen'
import { PlusIcon as Plus } from '@phosphor-icons/react/Plus'
import { TrashIcon as Trash } from '@phosphor-icons/react/Trash'
import { WaveformIcon as Waveform } from '@phosphor-icons/react/Waveform'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { blends } from './model'
import { makeLayer, presets } from './presets'
import type { Preset } from './presets'
import { canvasRenderer, gpuRenderer } from './renderer'
import type { Renderer } from './renderer'
import { layerOf, useStudio } from './store'
import { IconButton, Popover, Select } from './ui'

type DrawThumbnail=(canvas:HTMLCanvasElement,preset:Preset)=>void
const Thumbnail=memo(function Thumbnail({preset,drawField}:{preset:Preset;drawField:DrawThumbnail}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const canvas=ref.current!
    if(preset.params.field){
      const observer=new IntersectionObserver(([entry])=>{
        if(entry.isIntersecting){observer.disconnect();drawField(canvas,preset)}
      },{rootMargin:'80px'})
      observer.observe(canvas)
      return ()=>observer.disconnect()
    }
    const renderer=canvasRenderer(canvas)
    const layer=makeLayer(preset)
    renderer.draw({version:1,name:preset.name,preset:preset.id,layers:[layer],selected:layer.id,width:1920,height:1920,background:'#0a0a13',transparent:false,duration:5,fps:30},0)
    return ()=>renderer.dispose()
  },[preset,drawField])
  return <canvas ref={ref} width={216} height={216} aria-hidden="true"/>
})

export function Library({onClose,showSaved,saved,onRestore,onDelete}:{onClose:()=>void;showSaved:boolean;saved:SavedWave[];onRestore:(item:SavedWave)=>void;onDelete:(id:string)=>void}) {
  const project=useStudio(s=>s.project), custom=useStudio(s=>s.custom)
  const s=useStudio.getState(), layer=layerOf(project)
  const [tab,setTab]=useState<'Library'|'Saved'>('Library')
  const [name,setName]=useState('')
  const index=project.layers.indexOf(layer)
  const preview=useRef<{canvas:HTMLCanvasElement;renderer:Renderer}|null>(null)
  const drawField=useCallback<DrawThumbnail>((target,preset)=>{
    let scratch=preview.current
    if(!scratch){
      const canvas=document.createElement('canvas')
      canvas.width=216;canvas.height=216
      scratch={canvas,renderer:gpuRenderer(canvas)??canvasRenderer(canvas)}
      preview.current=scratch
    }
    const layer=makeLayer(preset)
    scratch.renderer.draw({version:1,name:preset.name,preset:preset.id,layers:[layer],selected:layer.id,width:1080,height:1080,
      background:'#070709',transparent:false,duration:5,fps:30},0)
    target.getContext('2d')?.drawImage(scratch.canvas,0,0)
  },[])
  useEffect(()=>()=>{preview.current?.renderer.dispose();preview.current=null},[])
  if(showSaved)return <aside className="library wave-saved" aria-label="收藏作品">
    <div className="library-heading"><h1>收藏<span>{saved.length}</span></h1><IconButton className="wave-panel-close" label="关闭收藏面板" onClick={onClose}><X size={16}/></IconButton></div>
    <div className="saved-list">{saved.length?saved.map(item=><article className="saved-card" key={item.id}><button onClick={()=>onRestore(item)}><img src={item.thumbnail} alt={item.name}/><strong>{item.name}</strong><span>{new Date(item.created).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span></button><button className="icon-button delete-design" aria-label={'移除收藏 '+item.name} onClick={()=>onDelete(item.id)}><Trash size={17}/></button></article>):<div className="empty-state"><BookmarkSimple size={36}/><h2>暂无收藏</h2></div>}</div>
  </aside>
  return <aside className="library" aria-label="音波预设与图层">
    <div className="library-heading"><h1>预设</h1><div className="library-heading-actions">
      <Popover trigger={(_,toggle)=><IconButton label="保存自定义预设" onClick={()=>{setName(layer.name);toggle()}}><BookmarkSimple size={16}/></IconButton>}>
        {close=><form className="compact-form" onSubmit={e=>{e.preventDefault();s.savePreset(name);setTab('Saved');close()}}>
          <label htmlFor="preset-name">预设名称</label><input id="preset-name" value={name} onChange={e=>setName(e.target.value)} autoFocus maxLength={80}/>
          <button className="primary">保存预设</button>
        </form>}
      </Popover>
      <IconButton className="wave-panel-close" label="关闭预设面板" onClick={onClose}><X size={16}/></IconButton></div>
    </div>
    <div className="library-tabs" aria-label="预设分类">
      {(['Library','Saved'] as const).map(item=><button key={item} className={tab===item?'selected':''} onClick={()=>setTab(item)}>{item==='Library'?'内置预设':'我的预设'}{item==='Saved'&&custom.length>0?<span>{custom.length}</span>:null}</button>)}
    </div>
    <div className="preset-grid">
      {(tab==='Library'?presets:custom).map(preset=><div className="preset-item" key={preset.id}>
        <button disabled={layer.locked} className={`preset-card ${layer.preset===preset.id?'selected':''}`} aria-pressed={layer.preset===preset.id} title={`应用${preset.name}`} onClick={()=>s.applyPreset(preset)}>
          <div className="preset-art"><Thumbnail preset={preset} drawField={drawField}/>{layer.preset===preset.id&&<span className="preset-check"><Check size={12} weight="bold"/></span>}</div>
          <strong>{preset.name}</strong>
        </button>
        {tab==='Saved'&&<IconButton className="remove-preset" label={`删除预设${preset.name}`} onClick={()=>s.removePreset(preset.id)}><Trash size={13}/></IconButton>}
      </div>)}
      {tab==='Saved'&&custom.length===0&&<div className="empty-library"><BookmarkSimple size={20}/><span>点击书签图标保存当前音波预设。</span></div>}
    </div>
    <div className="layers">
      <div className="pane-title"><span><Stack size={16}/> 图层 <small>{project.layers.length}</small></span><IconButton label="新建图层" onClick={()=>s.add()} disabled={project.layers.length>=32}><Plus size={16}/></IconButton></div>
      <div className="layer-list">
        {project.layers.toReversed().map(item=><div className={`layer-row ${item.id===layer.id?'selected':''}`} key={item.id}>
          <button className="layer-pick" onClick={()=>s.select(item.id)} title={item.name}><Waveform size={15}/><span>{item.name}</span></button>
          <IconButton label={item.visible?'隐藏'+item.name:'显示'+item.name} onClick={()=>s.update(p=>({...p,layers:p.layers.map(l=>l.id===item.id?{...l,visible:!l.visible}:l)}))}>{item.visible?<Eye size={14}/>:<EyeSlash size={14}/>}</IconButton>
          <IconButton label={item.locked?'解锁'+item.name:'锁定'+item.name} onClick={()=>s.update(p=>({...p,layers:p.layers.map(l=>l.id===item.id?{...l,locked:!l.locked}:l)}))}>{item.locked?<LockKey size={13}/>:<LockKeyOpen size={13}/>}</IconButton>
        </div>)}
      </div>
      <div className="layer-settings">
        <input aria-label="图层名称" key={layer.id+layer.name} defaultValue={layer.name} disabled={layer.locked} maxLength={80}
          onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
          onBlur={e=>{const value=e.target.value.trim()||layer.name; e.target.value=value;if(value!==layer.name)s.patchLayer(l=>({...l,name:value}))}}/>
        <Select value={layer.blend} items={blends} label="图层混合模式" disabled={layer.locked} onChange={blend=>s.patchLayer(l=>({...l,blend}))}/>
      </div>
      <div className="layer-actions">
        <IconButton label="复制图层" onClick={()=>s.add(true)} disabled={project.layers.length>=32}><Copy size={14}/></IconButton>
        <IconButton label="上移图层" disabled={layer.locked||index===project.layers.length-1} onClick={()=>s.reorder(index+1)}><ArrowUp size={14}/></IconButton>
        <IconButton label="下移图层" disabled={layer.locked||index===0} onClick={()=>s.reorder(index-1)}><ArrowDown size={14}/></IconButton>
        <IconButton label="删除图层" disabled={layer.locked||project.layers.length===1} onClick={()=>s.remove()}><Trash size={14}/></IconButton>
      </div>
    </div>
  </aside>
}
