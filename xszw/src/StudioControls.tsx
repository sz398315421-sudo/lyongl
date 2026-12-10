import { useEffect, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export const numberResetHint = '双击恢复默认值'

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))

export function IconButton({label,children,active,className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{label:string;active?:boolean}) {
  return <button type="button" className={`icon-button ${active?'active':''} ${className}`} title={label} aria-label={label} {...props}>{children}</button>
}
export function NumberBox({value,defaultValue,min,max,step=1,onChange,label,unit,disabled,className=''}:{
  value:number;defaultValue:number;min:number;max:number;step?:number;onChange:(value:number)=>void;label:string;unit?:string;disabled?:boolean;className?:string
}) {
  const [draft,setDraft]=useState<string|null>(null)
  const commit=()=>{
    if(draft!==null && draft.trim() && Number.isFinite(Number(draft)))onChange(clamp(Number(draft),min,max))
    setDraft(null)
  }
  return <span className={`number-box ${className}`}><input aria-label={label} type="number" min={min} max={max} step={step}
    value={draft??Number(value.toFixed(3))} disabled={disabled} onChange={e=>setDraft(e.target.value)} onBlur={commit}
    title={disabled?undefined:numberResetHint}
    onDoubleClick={e=>{
      if(disabled)return
      e.stopPropagation()
      setDraft(null)
      const next=clamp(defaultValue,min,max)
      if(next!==value)onChange(next)
    }}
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
