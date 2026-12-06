import { fieldChoices, fieldControls, fieldKeys, fieldValue, normalizeFieldValue, renderModes, switchKeys } from './fields'
import { isAdvanced } from './advanced-config'
import type { RenderMode } from './fields'
import { analogousPalette } from './palette'
import { create } from 'zustand'
import { baseParams, controls, hash, id, normalizeNumber, sets } from './model'
import type { Family, Layer, Numeric, Params, Project } from './model'
import { makeLayer, newProject, presetCatalog, presets, waveformPresets } from './presets'
import type { Preset } from './presets'
import { readProject } from './project'

const projectKey='wave-studio:project:1', presetKey='wave-studio:presets:1'
const limit=80
function loadProject() {
  try {return readProject(JSON.parse(localStorage.getItem(projectKey) ?? 'null'))} catch {return newProject()}
}
function loadPresets():Preset[] {
  try {
    const entries:unknown=JSON.parse(localStorage.getItem(presetKey)??'[]')
    return Array.isArray(entries) ? entries.slice(0,75).flatMap(item=>{
      try{
        const layer=readProject({version:1,layers:[item]}).layers[0]
        return [{id:layer.id,name:layer.name,tag:'自定义',params:layer.params,curves:layer.curves}]
      }catch{return []}
    }):[]
  } catch{return []}
}
type Studio = {
  project:Project; past:Project[]; future:Project[]; gesture:Project|null; custom:Preset[]; locks:(keyof Params)[];
  saveError:boolean; update:(fn:(p:Project)=>Project)=>void; begin:()=>void; end:()=>void; undo:()=>void; redo:()=>void;
  patchLayer:(fn:(layer:Layer)=>Layer,ignoreLock?:boolean)=>void; param:<K extends keyof Params>(key:K,value:Params[K])=>void;
  generatePalette:(main:string)=>void; setRenderMode:(mode:RenderMode)=>void;
  select:(id:string)=>void; applyPreset:(preset:Preset)=>void; savePreset:(name:string)=>void; removePreset:(id:string)=>void;
  add:(copy?:boolean)=>void; remove:()=>void; reorder:(target:number)=>void;
  lock:(key:keyof Params)=>void; randomize:(family:Family|'All',seed:number)=>void;
}

export const useStudio=create<Studio>((set,get)=>({
  project:loadProject(),past:[],future:[],gesture:null,custom:loadPresets(),locks:[],saveError:false,
  update(fn) {set(s=>{
    const value=fn(s.project)
    if(value===s.project)return s
    return {project:value,past:s.gesture?s.past:[...s.past,s.project].slice(-limit),future:[]}
  })},
  begin(){set(s=>s.gesture?{}:{gesture:s.project})},
  end(){set(s=>({past:s.gesture&&s.project!==s.gesture?[...s.past,s.gesture].slice(-limit):s.past,gesture:null}))},
  undo(){get().end();set(s=>s.past.length?{project:s.past.at(-1)!,past:s.past.slice(0,-1),future:[s.project,...s.future]}:{})},
  redo(){set(s=>s.future.length?{project:s.future[0],past:[...s.past,s.project].slice(-limit),future:s.future.slice(1)}:{})},
  patchLayer(fn,ignoreLock=false){
    get().update(p=>{
      const current=p.layers.find(layer=>layer.id===p.selected)
      if(!current||current.locked&&!ignoreLock)return p
      const changed=fn(current)
      return changed===current?p:{...p,layers:p.layers.map(layer=>layer.id===p.selected?changed:layer)}
    })
  },
  param(key,value){
    get().patchLayer(layer=>{
      const current=layer.params
      if(Object.is(current[key],value))return layer
      const params={...current,[key]:value}
      if(key==='colorMode'&&value==='Analogous'&&!current.paletteMain)Object.assign(params,analogousPalette(current.bodyColor))
      return {...layer,params}
    })
  },
  generatePalette(main){
    const colors=analogousPalette(main)
    get().patchLayer(layer=>({...layer,params:{...layer.params,...colors}}))
  },
  setRenderMode(mode){
    if(!renderModes.includes(mode))return
    get().patchLayer(layer=>{
      if((layer.params.field?.mode??'Waveform')===mode)return layer
      const params={...layer.params}
      if(mode==='Waveform'){delete params.field;return {...layer,params}}
      const defaults=presets.find(preset=>preset.params.field?.mode===mode)!
      params.field=structuredClone(defaults.params.field)
      return {...layer,params,curves:isAdvanced(mode)?structuredClone(defaults.curves):layer.curves}
    })
  },
  select(selected){set(s=>{
    const layer=s.project.layers.find(item=>item.id===selected)
    return !layer||s.project.selected===selected?{}:{project:{...s.project,selected,preset:layer.preset}}
  })},
  applyPreset(preset){
    get().update(p=>{
      if(p.layers.find(layer=>layer.id===p.selected)?.locked)return p
      const newLayer=makeLayer(preset)
      return {...p,preset:preset.id,layers:p.layers.map(layer=>layer.id===p.selected?{...newLayer,id:layer.id,visible:true,blend:layer.blend}:layer)}
    })
  },
  savePreset(name){
    const s=get(),layer=s.project.layers.find(l=>l.id===s.project.selected)!
    if(s.custom.length>=75)return
    const preset:Preset={id:id(),name:name.trim().slice(0,80)||layer.name,tag:'自定义',params:structuredClone(layer.params),curves:structuredClone(layer.curves)}
    set({custom:[...s.custom,preset],project:{...s.project,preset:preset.id,layers:s.project.layers.map(item=>item.id===layer.id?{...item,preset:preset.id}:item)}})
  },
  removePreset(presetId){set(s=>({custom:s.custom.filter(p=>p.id!==presetId)}))},
  add(copy=false){get().update(p=>{
    if(p.layers.length>=32)return p
    const original=p.layers.find(layer=>layer.id===p.selected)!
    const layer=copy?{...structuredClone(original),name:original.name+' 副本',id:id(),locked:false}:makeLayer(presets[1])
    if(!copy)layer.name='音波 '+(p.layers.length+1)
    return {...p,layers:[...p.layers,layer],selected:layer.id,preset:layer.preset}
  })},
  remove(){get().update(p=>{
    if(p.layers.length<=1 || p.layers.find(l=>l.id===p.selected)?.locked)return p
    const index=p.layers.findIndex(l=>l.id===p.selected)
    const layers=p.layers.filter(l=>l.id!==p.selected)
    const selected=layers[Math.min(index,layers.length-1)]
    return {...p,layers,selected:selected.id,preset:selected.preset}
  })},
  reorder(target){get().update(p=>{
    const from=p.layers.findIndex(l=>l.id===p.selected)
    if(from===target||target<0||target>=p.layers.length||p.layers[from].locked)return p
    const layers=[...p.layers]
    const [layer]=layers.splice(from,1)
    layers.splice(target,0,layer)
    return {...p,layers}
  })},
  lock(key){set(s=>({locks:s.locks.includes(key)?s.locks.filter(item=>item!==key):[...s.locks,key]}))},
  randomize(family,seed){
    const locks=get().locks
    get().patchLayer(layer=>{
      const field=layer.params.field
      const catalog=field&&!renderModes.includes(field.mode)?presetCatalog:presets
      const choices=field?catalog.filter(preset=>preset.params.field?.mode===field.mode):waveformPresets
      const source=choices[Math.floor(hash(1,seed)*choices.length)].params
      const params={...layer.params}
      const groups=family==='All'?['Geometry','Line','Glow','Distortion','Animation']:[family]
      for(const group of groups){
        for(const key of sets[group]??[]){
          if(locks.includes(key))continue
          const [, ,min,max]=controls[key]
          const span=(max-min)*.16
          const bounded=source[key]+(hash(Object.keys(controls).indexOf(key)+3,seed)-.5)*span
          params[key]=normalizeNumber(key,bounded)
        }
      }
      const keys:(keyof Params)[]=[]
      if(family==='All'||family==='Color')keys.push('stops','coreColor','bodyColor','edgeColor','haloColor','mapping','colorMode')
      if(family==='All'||family==='Geometry')keys.push('wave','symmetric')
      if(family==='All'||family==='Line')keys.push('lineMode','layout')
      if(family==='All'||family==='Animation')keys.push('animation','direction','easing')
      for(const key of keys)if(!locks.includes(key))Object.assign(params,{[key]:structuredClone(source[key])})
      if(field&&source.field&&(family==='All'||family==='Geometry'||family==='Distortion'||family==='Line')){
        const values={...field.values}
        for(const [i,key] of fieldKeys[field.mode].entries()){
          // Keep explicit visibility, direction and shape switches while varying continuous controls.
          if(!switchKeys.has(key)&&!fieldChoices[key]){
            const spec=fieldControls[key]
            const base=fieldValue(source.field,key)
            values[key]=normalizeFieldValue(key,base+(hash(i+307,seed)-.5)*(spec[3]-spec[2])*.16)
          }
        }
        params.field={...field,values}
      }
      if(!locks.includes('seed'))params.seed=seed
      return {...layer,params}
    })
  },
}))

let saveTimer:ReturnType<typeof setTimeout>
function persist() {
  const s=useStudio.getState()
  try {
    localStorage.setItem(projectKey,JSON.stringify(s.project))
    localStorage.setItem(presetKey,JSON.stringify(s.custom))
    if(s.saveError)useStudio.setState({saveError:false})
  }catch{if(!s.saveError)useStudio.setState({saveError:true})}
}
useStudio.subscribe((s,prior)=>{
  if(s.project===prior.project&&s.custom===prior.custom)return
  clearTimeout(saveTimer)
  saveTimer=setTimeout(persist,250)
})
window.addEventListener('pagehide',persist)
export const layerOf=(p:Project)=>p.layers.find(layer=>layer.id===p.selected)??p.layers[0]
export const defaultValue=(key:Numeric)=>baseParams[key]
