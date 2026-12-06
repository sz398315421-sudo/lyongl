import { optionLabel } from './labels'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { LockKeyIcon as LockKey } from '@phosphor-icons/react/LockKey'
import { LockKeyOpenIcon as LockKeyOpen } from '@phosphor-icons/react/LockKeyOpen'
import { useEffect, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'
import { clamp, controls, normalizeNumber } from './model'
import type { Numeric, Params } from './model'
import { useStudio } from './store'

export function IconButton({label,children,active,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{label:string;active?:boolean}) {
  return <button type="button" className={`icon-button ${active?'active':''} ${className}`} title={label} aria-label={label} {...props}>{children}</button>
}
export function Select<T extends string>({value,items,onChange,label,disabled,labelFor=optionLabel}:{
  value:T; items:readonly T[]; onChange:(value:T)=>void; label:string; disabled?:boolean; labelFor?:(value:T)=>string
}) {
  return <span className="select-wrap"><select aria-label={label} value={value} disabled={disabled} onChange={e=>onChange(e.target.value as T)}>
    {items.map(item=><option key={item} value={item}>{labelFor(item)}</option>)}
  </select><CaretDown size={11}/></span>
}
export function NumberBox({value,min,max,step=1,onChange,label,unit,disabled,className=''}:{
  value:number;min:number;max:number;step?:number;onChange:(value:number)=>void;label:string;unit?:string;disabled?:boolean;className?:string
}) {
  const [draft,setDraft]=useState<string|null>(null)
  const commit=()=>{
    if(draft!==null && draft.trim() && Number.isFinite(Number(draft)))onChange(clamp(Number(draft),min,max))
    setDraft(null)
  }
  return <span className={`number-box ${className}`}><input aria-label={label} type="number" min={min} max={max} step={step}
    value={draft??Number(value.toFixed(3))} disabled={disabled} onChange={e=>setDraft(e.target.value)} onBlur={commit}
    onKeyDown={e=>{
      if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}
      if(e.key==='Escape'){setDraft(null);e.preventDefault()}
      if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault()
        const next=(Number(draft??value)||0)+step*(e.key==='ArrowUp'?1:-1)*(e.shiftKey?10:1)
        setDraft(null);onChange(clamp(Number(next.toFixed(4)),min,max))
      }
    }}/>{unit&&<span>{unit}</span>}</span>
}
export function RandomLock({param,label}:{param:keyof Params;label?:string}) {
  const locked=useStudio(s=>s.locks.includes(param))
  return <IconButton className={`param-lock ${locked?'is-locked':''}`} label={`${locked?'解除':'启用'}「${label ?? (param in controls ? controls[param as Numeric][0] : param)}」的随机锁`} onClick={()=>useStudio.getState().lock(param)}>
    {locked?<LockKey size={12}/>:<LockKeyOpen size={12}/>}
  </IconButton>
}
export function Slider({name,value,disabled,defaultValue}: {name:Numeric;value:number;disabled?:boolean;defaultValue?:number}) {
  return <ParameterSlider name={name} spec={controls[name]} value={value} disabled={disabled}
    defaultValue={defaultValue} onChange={value=>useStudio.getState().param(name,normalizeNumber(name,value))}
    lock={<RandomLock param={name}/>}/>
}
export function ParameterSlider({name,spec,value,disabled,defaultValue,onChange:set,lock}:{
  name:string; spec:readonly [string,number,number,number,number,string?]; value:number; disabled?:boolean;
  defaultValue?:number; onChange:(value:number)=>void; lock?:ReactNode
}) {
  const [label,fallback,min,max,step,unit]=spec
  const end=()=>useStudio.getState().end()
  return <div className="range-control wave-range" onDoubleClick={()=>{if(!disabled)set(defaultValue??fallback)}} title="双击恢复默认值">
    <div className="control-label"><label htmlFor={name}>{label}</label><span className="wave-range-value">{lock}
      <NumberBox label={label+'数值'} value={value} min={min} max={max} step={step} unit={unit} onChange={set} disabled={disabled}/>
    </span></div>
    <input id={name} aria-label={label} type="range" min={min} max={max} step={step} value={value} disabled={disabled}
      style={{'--fill':`${(value-min)/(max-min)*100}%`} as CSSProperties}
      onPointerDown={()=>useStudio.getState().begin()} onPointerUp={end} onPointerCancel={end} onBlur={end}
      onChange={e=>set(+e.target.value)}/>
  </div>
}
export function Popover({trigger,children,className=''}:{
  trigger:(open:boolean,toggle:()=>void)=>ReactNode;
  children:(close:()=>void)=>ReactNode;className?:string
}) {
  const [open,setOpen]=useState(false)
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!open)return
    const outside=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node))setOpen(false)}
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)}
    window.addEventListener('pointerdown',outside)
    window.addEventListener('keydown',esc)
    return ()=>{window.removeEventListener('pointerdown',outside);window.removeEventListener('keydown',esc)}
  },[open])
  return <div ref={ref} className={`popover-wrap ${className}`}>{trigger(open,()=>setOpen(!open))}{open&&<div className="popover">{children(()=>setOpen(false))}</div>}</div>
}
