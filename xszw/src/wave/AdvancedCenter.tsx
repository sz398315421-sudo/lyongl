import { CrosshairIcon as Crosshair } from '@phosphor-icons/react/Crosshair'
import { useRef } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import type { FieldKey, FieldSettings } from './fields'
import { fieldControls, fieldValue, normalizeFieldValue } from './fields'
import { clamp } from './model'
import { useStudio } from './store'

export const fieldCenters = {
  RadialField:['radialX','radialY'],
  ContourField:['contourX','contourY'],
  LiquidField:['liquidX','liquidY'],
} as const

const rotate=(x:number,y:number,rad:number)=>[
  x*Math.cos(rad)-y*Math.sin(rad),x*Math.sin(rad)+y*Math.cos(rad),
] as const
const directions:Record<string,readonly [number,number]>={
  ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],
}

export function AdvancedCenter({canvas,field,keys,rotation,aspect}:{canvas:RefObject<HTMLCanvasElement|null>;
  field:FieldSettings;keys:readonly [FieldKey,FieldKey];rotation:number;aspect:number}) {
  const drag=useRef<{pointer:number;offsetX:number;offsetY:number}|null>(null)
  const [keyX,keyY]=keys
  const label=fieldControls[keyX][0].replace(/ X$/,'')
  const x=fieldValue(field,keyX),y=fieldValue(field,keyY)
  const size=fieldValue(field,'fieldScale')*.01
  const offsetX=.5+fieldValue(field,'fieldX')*.01
  const offsetY=.5+fieldValue(field,'fieldY')*.01
  const flipX=fieldValue(field,'flipX')?-1:1
  const flipY=fieldValue(field,'flipY')?-1:1
  const rad=rotation*Math.PI/180
  const [screenX,screenY]=rotate((x*.01-.5)*flipX*size*aspect,(y*.01-.5)*flipY*size,rad)
  const atX=clamp(offsetX+screenX/aspect),atY=clamp(offsetY+screenY)
  const setPosition=(nextX:number,nextY:number)=>{
    const s=useStudio.getState()
    s.patchLayer(layer=>{
      const current=layer.params.field
      if(current?.mode!==field.mode)return layer
      return {...layer,params:{...layer.params,field:{...current,values:{...current.values,
        [keyX]:normalizeFieldValue(keyX,nextX),[keyY]:normalizeFieldValue(keyY,nextY),
      }}}}
    })
  }
  const move=(e:ReactPointerEvent<HTMLButtonElement>)=>{
    const current=drag.current
    const bounds=canvas.current?.getBoundingClientRect()
    if(current?.pointer!==e.pointerId||!bounds)return
    const px=(e.clientX-bounds.left-current.offsetX)/bounds.width
    const py=(e.clientY-bounds.top-current.offsetY)/bounds.height
    const [localX,localY]=rotate((px-offsetX)*aspect,py-offsetY,-rad)
    setPosition((.5+localX/size/aspect*flipX)*100,(.5+localY/size*flipY)*100)
  }
  const finish=()=>{
    if(!drag.current)return
    drag.current=null
    useStudio.getState().end()
  }
  return <button type="button" className="advanced-center" aria-label={`移动${label}`} title={`拖动${label}`}
    style={{left:`${atX*100}%`,top:`${atY*100}%`}}
    onPointerDown={e=>{
      if(e.button!==0)return
      const bounds=e.currentTarget.getBoundingClientRect()
      drag.current={pointer:e.pointerId,offsetX:e.clientX-bounds.left-bounds.width/2,offsetY:e.clientY-bounds.top-bounds.height/2}
      e.currentTarget.setPointerCapture(e.pointerId)
      useStudio.getState().begin()
    }} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
    onKeyDown={e=>{
      const direction=directions[e.key]
      if(!direction)return
      e.preventDefault()
      const step=e.shiftKey?5:1
      setPosition(x+direction[0]*step,y+direction[1]*step)
    }}><Crosshair size={17}/></button>
}
