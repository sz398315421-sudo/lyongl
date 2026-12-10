import { IconButton, NumberBox, numberResetHint } from '../StudioControls'
export { IconButton, NumberBox, Popover } from '../StudioControls'
import { optionLabel } from './labels'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { LockKeyIcon as LockKey } from '@phosphor-icons/react/LockKey'
import { LockKeyOpenIcon as LockKeyOpen } from '@phosphor-icons/react/LockKeyOpen'
import type { CSSProperties, ReactNode } from 'react'
import { controls, normalizeNumber } from './model'
import type { Numeric, Params } from './model'
import { useStudio } from './store'

export function Select<T extends string>({value,items,onChange,label,disabled,labelFor=optionLabel}:{
  value:T; items:readonly T[]; onChange:(value:T)=>void; label:string; disabled?:boolean; labelFor?:(value:T)=>string
}) {
  return <span className="select-wrap"><select aria-label={label} value={value} disabled={disabled} onChange={e=>onChange(e.target.value as T)}>
    {items.map(item=><option key={item} value={item}>{labelFor(item)}</option>)}
  </select><CaretDown size={11}/></span>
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
  return <div className="range-control wave-range" onDoubleClick={e=>{if(!disabled&&!(e.target as Element).closest('button'))set(defaultValue??fallback)}} title={numberResetHint}>
    <div className="control-label"><label htmlFor={name}>{label}</label><span className="wave-range-value">{lock}
      <NumberBox label={label+'数值'} value={value} defaultValue={defaultValue??fallback} min={min} max={max} step={step} unit={unit} onChange={set} disabled={disabled}/>
    </span></div>
    <input id={name} aria-label={label} type="range" min={min} max={max} step={step} value={value} disabled={disabled}
      style={{'--fill':`${(value-min)/(max-min)*100}%`} as CSSProperties}
      onPointerDown={()=>useStudio.getState().begin()} onPointerUp={end} onPointerCancel={end} onBlur={end}
      onChange={e=>set(+e.target.value)}/>
  </div>
}
