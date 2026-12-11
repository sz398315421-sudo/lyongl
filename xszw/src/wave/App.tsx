import { fieldNames } from './fields'
import { GridFour, SlidersHorizontal } from '@phosphor-icons/react'
import { MissingSavedWorkError } from '../collection-update'
import { StudioActions, StudioBrand, StudioRail } from '../StudioNavigation'
import type { StudioView } from '../StudioNavigation'
import { optionLabel } from './labels'
import './style.css'
import { ArrowClockwiseIcon as ArrowClockwise } from '@phosphor-icons/react/ArrowClockwise'
import { ArrowCounterClockwiseIcon as ArrowCounterClockwise } from '@phosphor-icons/react/ArrowCounterClockwise'
import { ArrowLineDownIcon as ArrowLineDown } from '@phosphor-icons/react/ArrowLineDown'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { CheckIcon as Check } from '@phosphor-icons/react/Check'
import { CircleHalfIcon as CircleHalf } from '@phosphor-icons/react/CircleHalf'
import { FrameCornersIcon as FrameCorners } from '@phosphor-icons/react/FrameCorners'
import { waveCollections } from './collections'
import type { SavedWave } from './collections'
import { WaveformIcon as Waveform } from '@phosphor-icons/react/Waveform'
import { XIcon as X } from '@phosphor-icons/react/X'
import { useEffect, useRef, useState } from 'react'
import { CanvasView } from './CanvasView'
import { Editor } from './Editor'
import { Inspector } from './Inspector'
import { Library } from './Library'
import { sizes } from './model'
import { projectDefaults } from './presets'
import type { Project } from './model'
import { disposeMusic } from './music'
import { canvasRenderer, gpuRenderer } from './renderer'
import { readProject } from './project'
import { layerOf, useStudio } from './store'
import { pause, playhead, seek } from './transport'
import { IconButton, NumberBox, Popover, Select } from './ui'
import type { ExportSettings, Format } from './export'

const formats:Format[]=['PNG','SVG','WebM','MP4','PNG Sequence','JSON']
function ExportDialog({project,onClose,onDone}:{project:Project;onClose:()=>void;onDone:(label:string)=>void}){
  const dialog=useRef<HTMLDialogElement>(null), ctrl=useRef<AbortController|null>(null)
  const [settings,setSettings]=useState<ExportSettings>({format:'PNG',width:project.width,height:project.height,multiplier:1,
    fps:project.fps,duration:project.duration,transparent:project.transparent,time:playhead()})
  const [progress,setProgress]=useState<number|null>(null),[error,setError]=useState('')
  useEffect(()=>{dialog.current?.showModal();return ()=>ctrl.current?.abort()},[])
  const change=<K extends keyof ExportSettings>(key:K,value:ExportSettings[K])=>setSettings(s=>({...s,[key]:value}))
  const render=async()=>{
    const abort=new AbortController();ctrl.current=abort;setProgress(0);setError('')
    try{
      const {download,exportProject}=await import('./export')
      const file=await exportProject(project,settings,setProgress,abort.signal)
      abort.signal.throwIfAborted()
      download(file.blob,file.name);onDone(`已导出 ${file.name}`);onClose()
    }catch(e){setProgress(null);if(!abort.signal.aborted){
      const detail=(e as Error).message
      setError(/[\p{Script=Han}]/u.test(detail)?detail:'导出失败，请检查编码支持或降低输出分辨率。')
    }}
    finally{ctrl.current=null}
  }
  const motion=['WebM','MP4','PNG Sequence'].includes(settings.format),busy=progress!==null
  return <dialog className="export-dialog wave-export-dialog" aria-label="导出作品" ref={dialog} onCancel={e=>{e.preventDefault();if(busy)ctrl.current?.abort();else onClose()}}
    onClick={e=>{if(e.target===dialog.current&&!busy)onClose()}}>
    <form onSubmit={e=>{e.preventDefault();void render()}}>
      <header><div><ArrowLineDown size={19}/><h2>导出作品</h2></div><IconButton label="关闭导出窗口" disabled={busy} onClick={onClose}><X size={20}/></IconButton></header>
      <fieldset disabled={busy}>
        <div><label className="field-label">导出格式</label><div className="format-grid">{formats.map(format=><button type="button" key={format} aria-pressed={settings.format===format} className={settings.format===format?'selected':''} onClick={()=>{change('format',format);if(format==='MP4')change('transparent',false);if(format==='PNG Sequence')change('transparent',true);setError('')}}><strong>{format==='PNG Sequence'?'PNG 序列':format}</strong>{settings.format===format&&<Check size={15}/>}</button>)}</div></div>
        {settings.format!=='JSON'&&<>
          <label>导出尺寸 <div className="size-inputs"><NumberBox label="导出宽度" value={settings.width} defaultValue={project.width} min={64} max={8192} onChange={v=>change('width',Math.round(v))}/><span>×</span>
            <NumberBox label="导出高度" value={settings.height} defaultValue={project.height} min={64} max={8192} onChange={v=>change('height',Math.round(v))}/></div></label>
          <label>分辨率倍率 <Select value={`${settings.multiplier}×`} items={['1×','2×','4×']} label="分辨率倍率" onChange={v=>change('multiplier',parseInt(v))}/></label>
          <label>透明背景 <input aria-label="导出透明背景" type="checkbox" checked={settings.transparent} disabled={settings.format==='MP4'} onChange={e=>change('transparent',e.target.checked)}/></label>
        </>}
        {motion&&<>
          <label>动画时长 <NumberBox value={settings.duration} defaultValue={project.duration} min={.1} max={120} step={.1} label="导出时长" unit="秒" onChange={v=>change('duration',v)}/></label>
          <label>动画帧率 <NumberBox value={settings.fps} defaultValue={project.fps} min={1} max={120} label="导出帧率" unit="帧/秒" onChange={v=>change('fps',Math.round(v))}/></label>
        </>}
      </fieldset>
      {settings.format==='SVG'&&project.layers.some(layer=>layer.visible&&layer.params.field)&&<p className="export-note">SVG 中的光场图层使用带透明通道的嵌入式图像，普通音波继续保留路径。</p>}
      {motion&&<p className="export-note">一个项目循环按导出时长逐帧采样，视频编码能力取决于当前浏览器。</p>}
      {error&&<p className="form-error" role="alert">{error}</p>}
      {busy&&<div className="wave-export-progress">
        <progress aria-label="导出进度" value={motion?progress:undefined} max="1"/>
        {motion&&<span aria-hidden="true">{Math.round(progress*100)}%</span>}
      </div>}
      <footer>
        <button type="button" className="button quiet" hidden={!busy} onClick={()=>ctrl.current?.abort()}>取消导出</button>
        <button type="submit" className="button primary export-confirm" disabled={busy}><ArrowLineDown size={18}/>{busy?'正在导出…':'导出 '+(settings.format==='PNG Sequence'?'PNG 序列':settings.format)+' 作品'}</button>
      </footer>
    </form>
  </dialog>
}
function Header({onExport, onSave, onMessage, onBackToSaved, onUpdate, updateDisabled, disabled}: {
  onExport:()=>void; onSave:()=>void; onMessage:(message:string)=>void; onBackToSaved?:()=>void
  onUpdate?:()=>void; updateDisabled:boolean; disabled:boolean
}){
  const file=useRef<HTMLInputElement>(null), s=useStudio.getState()
  return <header className="app-header wave-header"><StudioBrand/>
    <StudioActions onBackToSaved={onBackToSaved} onUpdate={onUpdate} updateDisabled={updateDisabled} disabled={disabled}
      onImport={()=>file.current?.click()} onSave={onSave} onExport={onExport}/>
      <input ref={file} type="file" accept=".json,application/json" hidden aria-label="选择音波项目 JSON 文件" onChange={async e=>{
        const input=e.currentTarget, selected=input.files?.[0];input.value=''
        if(!selected)return
        try {const data=readProject(JSON.parse(await selected.text()));s.update(()=>data);seek(0);onMessage('已导入项目')}
        catch(err){onMessage(err instanceof SyntaxError?'项目 JSON 格式有误，请检查文件内容。':(err as Error).message)}
      }}/>

  </header>
}
function CanvasBar(){
  const p=useStudio(s=>s.project),canUndo=useStudio(s=>s.past.length>0),canRedo=useStudio(s=>s.future.length>0),s=useStudio.getState()
  return <div className="workspace-bar wave-workspace-bar"><div className="wave-project-tools">
      <Popover trigger={(open,toggle)=><button className="project-button" aria-expanded={open} onClick={toggle}><span>{p.name}</span><CaretDown size={12}/></button>}>
        {close=><div className="compact-form">
          <label htmlFor="project-name">项目名称</label><input id="project-name" key={p.name} defaultValue={p.name} maxLength={80} onBlur={e=>{if(e.target.value.trim()&&e.target.value.trim()!==p.name)s.update(project=>({...project,name:e.target.value.trim()}))}} onKeyDown={e=>{if(e.key==='Enter'){e.currentTarget.blur();close()}}}/>
        </div>}
      </Popover>

  </div>
    <div className="header-tools">
      <div className="history-buttons"><IconButton label="撤销（Ctrl+Z）" disabled={!canUndo} onClick={s.undo}><ArrowCounterClockwise size={16}/></IconButton>
        <IconButton label="重做（Ctrl+Shift+Z）" disabled={!canRedo} onClick={s.redo}><ArrowClockwise size={16}/></IconButton></div>
      <span className="vline"/>
      <Popover trigger={(open,toggle)=><button className="top-control" aria-label="设置画布尺寸" aria-expanded={open} onClick={toggle}><FrameCorners size={15}/><span>{p.width} × {p.height}</span><CaretDown size={11}/></button>}>
        {close=><div className="menu-list">{sizes.map(([width,height])=><button key={`${width}x${height}`} className="menu-option" onClick={()=>{s.update(project=>({...project,width,height}));close()}}>
          {width} × {height}{p.width===width&&p.height===height&&<Check size={13}/>}
        </button>)}
        <div className="custom-size"><label>自定义画布</label><div className="size-inputs">
          <NumberBox label="画布宽度" value={p.width} defaultValue={projectDefaults.width} min={64} max={8192} onChange={v=>s.update(project=>({...project,width:Math.round(v)}))}/>
          <span>×</span><NumberBox label="画布高度" value={p.height} defaultValue={projectDefaults.height} min={64} max={8192} onChange={v=>s.update(project=>({...project,height:Math.round(v)}))}/>
        </div></div></div>}
      </Popover>
      <Popover trigger={(open,toggle)=><button className="top-control background-trigger" aria-expanded={open} onClick={toggle}><CircleHalf size={16}/><span>背景</span><CaretDown size={11}/></button>}>
        {close=><div className="menu-list">
          {(['Black','White','Transparent'] as const).map(mode=><button className="menu-option" key={mode} onClick={()=>{
            s.update(project=>({...project,background:mode==='Black'?'#000000':mode==='White'?'#ffffff':project.background,transparent:mode==='Transparent'}));close()
          }}>{{Black:'黑色',White:'白色',Transparent:'透明'}[mode]}</button>)}
          <label className="menu-option">自定义背景色 <input type="color" aria-label="画布背景色" value={p.background} onChange={e=>{
            const background=e.target.value;s.update(project=>({...project,transparent:false,background}))
          }}/></label>
        </div>}
      </Popover>
    </div>

  </div>
}
export default function WaveStudio({onSelect,hasSaved,onBackToSaved,restoreWave,savedWorkId,onRestoreComplete}:{onSelect:(view:StudioView)=>void;hasSaved:boolean;onBackToSaved?:()=>void;restoreWave?:SavedWave;savedWorkId?:string;onRestoreComplete:(success:boolean)=>void}){
  const [exporting,setExporting]=useState(false),[message,setMessage]=useState('')
  const [mobilePanel,setMobilePanel]=useState<"library"|"inspector"|null>(null)
  const previewCanvas=useRef<HTMLCanvasElement>(null)
  const [saving,setSaving]=useState(false)
  const collectionVersion=useRef(0)
  useEffect(()=>()=>{collectionVersion.current++},[])
  useEffect(()=>{
    if(restoreWave){useStudio.getState().update(()=>structuredClone(restoreWave.project));seek(0);setMobilePanel(null);notify('已恢复');onRestoreComplete(true)}
  },[restoreWave])
  const collect=async(updateId?:string)=>{
    if(saving || restoreWave)return
    const source=previewCanvas.current
    if(!source?.width||!source.height||source.dataset.rendered!=='true'){notify('请等待音波画布完成渲染后再收藏。');return}
    const version=++collectionVersion.current
    setSaving(true)
    try {
      const project=structuredClone(useStudio.getState().project)
      const thumbnail=document.createElement('canvas')
      thumbnail.width=320;thumbnail.height=180
      const scale=Math.min(thumbnail.width/project.width,thumbnail.height/project.height)
      const scratch=document.createElement('canvas')
      scratch.width=Math.max(1,Math.round(project.width*scale));scratch.height=Math.max(1,Math.round(project.height*scale))
      const renderer=gpuRenderer(scratch)??canvasRenderer(scratch)
      try {
        renderer.draw(project,playhead(),undefined,'thumbnail')
        thumbnail.getContext('2d')!.drawImage(scratch,(320-scratch.width)/2,(180-scratch.height)/2)
      } finally { renderer.dispose() }
      const item={id:updateId??crypto.randomUUID(),name:project.name,created:Date.now(),thumbnail:thumbnail.toDataURL('image/webp',.9),project}
      await waveCollections({type:updateId?'update':'save',wave:item})
      if(collectionVersion.current===version)notify(updateId?'已更新收藏':'已收藏')
    }catch(error){
      if(collectionVersion.current===version)notify(error instanceof MissingSavedWorkError ? error.message : '保存收藏失败，无法写入浏览器存储。')
    }finally { if(collectionVersion.current===version)setSaving(false) }
  }
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
  const notify=(value:string)=>{clearTimeout(timer.current);setMessage(value);timer.current=setTimeout(()=>setMessage(''),4400)}
  useEffect(()=>{
    const keyboard=(e:KeyboardEvent)=>{
      if((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable],dialog'))return
      const cmd=e.metaKey||e.ctrlKey
      if(cmd&&e.key.toLowerCase()==='z'){e.preventDefault();const s=useStudio.getState();if(e.shiftKey)s.redo();else s.undo()}
      if(cmd&&e.key.toLowerCase()==='y'){e.preventDefault();useStudio.getState().redo()}
    }
    window.addEventListener('keydown',keyboard)
    return ()=>{window.removeEventListener('keydown',keyboard);clearTimeout(timer.current);pause();disposeMusic()}
  },[])
  return <div className="app-shell wave-mode">
    <a className="skip-link" href="#wave-canvas">跳到音波画布</a>
    <Header onExport={()=>setExporting(true)} onSave={()=>void collect()} onMessage={notify} onBackToSaved={onBackToSaved}
      onUpdate={onBackToSaved ? ()=>{if(savedWorkId)void collect(savedWorkId)} : undefined} updateDisabled={!savedWorkId} disabled={saving || !!restoreWave}/>
    <div className="wave-body">
      <StudioRail active="wave" hasSaved={hasSaved} onSelect={next=>{
        if(next==='wave')setMobilePanel('library')
        else onSelect(next)
      }}/>
      <main className="workbench" data-panel={mobilePanel??undefined}>
      <Library onClose={()=>setMobilePanel(null)}/>
      <section className="center-column" id="wave-canvas" aria-label="音波创作画布">
        <div className="wave-mobile-tools">
          <button onClick={()=>setMobilePanel(p=>p==='library'?null:'library')} aria-expanded={mobilePanel==='library'}><GridFour size={16}/> 预设与图层</button>
          <button onClick={()=>setMobilePanel(p=>p==='inspector'?null:'inspector')} aria-expanded={mobilePanel==='inspector'}><SlidersHorizontal size={16}/> 音波参数</button>
        </div>
        <CanvasBar/>
        <CanvasView canvas={previewCanvas}/>
        <Editor/>
      </section>
      <Inspector onClose={()=>setMobilePanel(null)} onSave={()=>void collect()}
        saveLabel={onBackToSaved ? '另存为新收藏' : '收藏当前作品'} saveDisabled={saving || !!restoreWave}/>
      </main>
    </div>
    {message&&<div role="status" className="toast">{message}</div>}
    {exporting&&<ExportDialog project={useStudio.getState().project} onClose={()=>setExporting(false)} onDone={notify}/>}
  </div>
}
