import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { useEffect, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react'

import { NumberBox, numberResetHint } from './StudioControls'
export { NumberBox } from './StudioControls'
export function IconButton({label,children,active,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{label:string;active?:boolean}) {
  return <button type="button" className={`icon-button ${active?'active':''} ${className}`} title={label} aria-label={label} {...props}>{children}</button>
}
export function Select<T extends string>({value,items,onChange,label,disabled,labelFor=value=>value}:{
  value:T; items:readonly T[]; onChange:(value:T)=>void; label:string; disabled?:boolean; labelFor?:(value:T)=>string
}) {
  return <span className="select-wrap"><select aria-label={label} value={value} disabled={disabled} onChange={e=>onChange(e.target.value as T)}>
    {items.map(item=><option key={item} value={item}>{labelFor(item)}</option>)}
  </select><CaretDown size={11}/></span>
}
export function ParameterSlider({name,spec,value,disabled,defaultValue,onChange:set,lock,gesture}:{
  name:string; spec:readonly [string,number,number,number,number,string?]; value:number; disabled?:boolean;
  defaultValue?:number; onChange:(value:number)=>void; lock?:ReactNode; gesture:{begin:()=>void;end:()=>void}
}) {
  const [label,fallback,min,max,step,unit]=spec
  return <div className="range-control wave-range" onDoubleClick={e=>{if(!disabled&&!(e.target as Element).closest('button'))set(defaultValue??fallback)}} title={numberResetHint}>
    <div className="control-label"><label htmlFor={name}>{label}</label><span className="wave-range-value">{lock}
      <NumberBox label={label+'数值'} value={value} defaultValue={defaultValue??fallback} min={min} max={max} step={step} unit={unit} onChange={set} disabled={disabled}/>
    </span></div>
    <input id={name} aria-label={label} type="range" min={min} max={max} step={step} value={value} disabled={disabled}
      style={{'--fill':`${(value-min)/(max-min)*100}%`} as CSSProperties}
      onPointerDown={gesture.begin} onPointerUp={gesture.end} onPointerCancel={gesture.end} onBlur={gesture.end}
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
