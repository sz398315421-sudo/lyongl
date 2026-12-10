import { LockKeyIcon as LockKey } from '@phosphor-icons/react/LockKey'
import { LockKeyOpenIcon as LockKeyOpen } from '@phosphor-icons/react/LockKeyOpen'
import type { ComponentProps } from 'react'
import { IconButton, ParameterSlider as SharedSlider, Select as SharedSelect } from '../WorkspaceControls'
import { controls, normalizeNumber } from './model'
import type { Numeric, Params } from './model'
import { optionLabel } from './labels'
import { useStudio } from './store'

export { IconButton, NumberBox, Popover } from '../WorkspaceControls'

export function Select<T extends string>(props:ComponentProps<typeof SharedSelect<T>>) {
  return <SharedSelect {...props} labelFor={props.labelFor??optionLabel}/>
}

export function ParameterSlider(props:Omit<ComponentProps<typeof SharedSlider>,'gesture'>) {
  return <SharedSlider {...props} gesture={useStudio.getState()}/>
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
