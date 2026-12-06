import { animatedParams, ease, TAU } from './animation'
import { advancedKeys } from './advanced-config'
import type { AdvancedMode } from './advanced-config'
import { contourFragment } from './contour-field'
import { sample } from './curves'
import { fiberFragment, fiberVertex } from './fiber-flow'
import { fieldValue } from './fields'
import { liquidFragment } from './liquid-field'
import { motions, rgb } from './model'
import type { Curves, Layer } from './model'
import type { MusicPulse } from './music'
import { particleFragment, particleVertex } from './particle-surface'
import { radialFragment } from './radial-field'
import { screenVertex } from './shaders'

const shaders:Record<AdvancedMode,readonly [string,string]> = {
  ParticleSurface:[particleVertex,particleFragment], FiberFlow:[fiberVertex,fiberFragment],
  RadialField:[screenVertex,radialFragment], ContourField:[screenVertex,contourFragment], LiquidField:[screenVertex,liquidFragment],
}
const names=['resolution','transformData','tone','glow','motion','music','flips','variation','seed','mapMode',
  'stopCount','quality','stopsColor[0]','stopsAt[0]','knobs[0]','coreColor','bodyColor','edgeColor','haloColor',
  'profiles','samples','primitive','segments'] as const
const curveIds=['amplitude','center','upper','lower','brightness','density'] as const
const profiles=new WeakMap<Curves,Uint8Array>()
function profileBytes(curves:Curves) {
  const cached=profiles.get(curves)
  if(cached)return cached
  const buffer=new Uint8Array(256*6*2)
  for(const [row,key] of curveIds.entries()){
    for(let i=0;i<256;i++){
      const n=Math.round(sample(curves[key],i/255)*65535)
      const offset=(row*256+i)*2
      buffer[offset]=n>>8
      buffer[offset+1]=n&255
    }
  }
  profiles.set(curves,buffer)
  return buffer
}

export type RenderPurpose = 'preview'|'export'|'thumbnail'
type Link = (gl:WebGL2RenderingContext,vertex:string,fragment:string)=>WebGLProgram

export function createAdvancedRenderer(gl:WebGL2RenderingContext,link:Link,vao:WebGLVertexArrayObject|null) {
  const texture=gl.createTexture()!
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RG8,256,6)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  const locate=(handle:WebGLProgram)=>Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(handle,name)]))
  const programs=new Map<AdvancedMode,{handle:WebGLProgram;u:ReturnType<typeof locate>}>()
  const knobs=new Float32Array(32), colors=new Float32Array(32), positions=new Float32Array(8)
  let lastCurves:Curves|undefined
  return {
    draw(layer:Layer,mode:AdvancedMode,width:number,height:number,time:number,duration:number,music?:MusicPulse,purpose:RenderPurpose='export'){
      let cached=programs.get(mode)
      if(!cached){
        const handle=link(gl,...shaders[mode])
        cached={handle,u:locate(handle)}
        programs.set(mode,cached)
      }
      const {u}=cached
      const p=animatedParams(layer,time,duration)
      const field=p.field!
      const quality=purpose==='thumbnail'?0:fieldValue(field,purpose==='preview'?'previewQuality':'exportQuality')
      gl.useProgram(cached.handle)
      gl.bindVertexArray(vao)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      if(lastCurves!==layer.curves){
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,6,gl.RG,gl.UNSIGNED_BYTE,profileBytes(layer.curves))
        lastCurves=layer.curves
      }
      knobs.fill(0)
      advancedKeys[mode].forEach((key,i)=>{knobs[i]=fieldValue(field,key)})
      const sorted=p.stops.toSorted((a,b)=>a.position-b.position)
      const selected=p.colorMode==='Solid'?[{color:p.bodyColor,position:0,alpha:1}]:
        p.colorMode==='Two colors'?[sorted[0],sorted.at(-1)!]:sorted
      selected.forEach((stop,i)=>{colors.set([...rgb(stop.color),stop.alpha],i*4);positions[i]=stop.position})
      const cycle=(((time/duration)%1)+1)%1
      const moving=p.animation!=='Static'
      const signedSpeed=Math.max(1,Math.round(p.speed))*(p.direction==='Forward'?1:-1)
      const phase=moving?TAU*ease(cycle,p.easing)*signedSpeed:0
      const amplitude=moving?p.motion*.01:0
      const brightness=moving?Math.sin(phase)*p.lightMotion*.0034:0
      gl.uniform1fv(u['knobs[0]'],knobs.subarray(0,advancedKeys[mode].length-2))
      gl.uniform1i(u.quality,quality)
      gl.uniform2f(u.resolution,width,height)
      gl.uniform4f(u.transformData,fieldValue(field,'fieldScale')*.01,fieldValue(field,'fieldX')*.01,fieldValue(field,'fieldY')*.01,p.rotation*Math.PI/180)
      gl.uniform2f(u.flips,fieldValue(field,'flipX')?-1:1,fieldValue(field,'flipY')?-1:1)
      gl.uniform4f(u.tone,p.opacity*.01,2**p.exposure,p.contrast*.01,p.core*.01)
      gl.uniform4f(u.glow,p.bloom*p.glowOpacity*.0001,p.radius/36,p.halo/70,0)
      gl.uniform4f(u.motion,phase,amplitude,brightness,motions.indexOf(p.animation))
      gl.uniform2f(u.variation,p.phaseMotion*.01,p.organic*.01)
      gl.uniform4f(u.music,music?.bass??0,music?.mid??0,music?.treble??0,music?.beat??0)
      gl.uniform1ui(u.seed,p.seed)
      gl.uniform3fv(u.coreColor,rgb(p.coreColor));gl.uniform3fv(u.bodyColor,rgb(p.bodyColor))
      gl.uniform3fv(u.edgeColor,rgb(p.edgeColor));gl.uniform3fv(u.haloColor,rgb(p.haloColor))
      gl.uniform1i(u.profiles,2)
      gl.uniform1i(u.mapMode,['Horizontal','Vertical','Radial','Height','Brightness'].indexOf(p.mapping))
      gl.uniform1i(u.stopCount,selected.length)
      gl.uniform4fv(u['stopsColor[0]'],colors)
      gl.uniform1fv(u['stopsAt[0]'],positions)
      if(mode==='ParticleSurface'||mode==='FiberFlow'){
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
        if(mode==='ParticleSurface'){
          const density=purpose==='thumbnail'?.56:quality===0?.68:1
          const cols=Math.max(2,Math.floor(fieldValue(field,'surfaceCols')*density))
          const rows=Math.max(2,Math.floor(fieldValue(field,'surfaceRows')*density))
          gl.uniform2i(u.samples,cols,rows)
          if(fieldValue(field,'surfaceGrid')){
            gl.uniform1i(u.primitive,1)
            gl.drawArraysInstanced(gl.TRIANGLES,0,6,cols*rows*2)
          }
          gl.uniform1i(u.primitive,0)
          gl.drawArrays(gl.POINTS,0,cols*rows)
        }else {
          const segments=quality===0?100:quality===1?176:256
          gl.uniform1i(u.segments,segments)
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(segments+1)*2,fieldValue(field,'fiberCount'))
        }
        gl.disable(gl.BLEND)
      }else{
        gl.disable(gl.BLEND)
        gl.drawArrays(gl.TRIANGLES,0,3)
      }
    },
    retain(used:ReadonlySet<AdvancedMode>) {
      for(const [mode,cached] of programs){
        if(used.has(mode))continue
        gl.deleteProgram(cached.handle)
        programs.delete(mode)
      }
    },
    dispose() {
      gl.deleteTexture(texture)
      for(const cached of programs.values())gl.deleteProgram(cached.handle)
      programs.clear()
    },
  }
}
