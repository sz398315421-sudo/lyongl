import { animatedParams, ease, TAU } from './animation'
import { sample } from './curves'
import { fieldKeys, fieldModes, fieldValue, lightPlacement } from './fields'
import type { FieldSettings } from './fields'
import { fieldFragment, ribbonFragment, ribbonVertex } from './field-shaders'
import { clamp, rgb } from './model'
import type { Curves, Layer, Params } from './model'
import type { MusicPulse } from './music'
import { musicMotionAt } from './music-response'
import { screenVertex } from './shaders'

export function fieldMotion(p:Params,time:number,duration:number,speed=p.speed){
  const cycle=((time/duration)%1+1)%1
  const phase=TAU*Math.round(speed)*ease(cycle,p.easing)*(p.direction==='Reverse'?-1:1)
  const wave=Math.sin(phase), sway=Math.sin(2*phase), pulse=(1-Math.cos(phase))*.5
  const amplitude=p.motion*.01, warp=p.phaseMotion*.01, light=p.lightMotion*.01, organic=p.organic*.01
  switch(p.animation){
    case 'Breathing': return {phase,x:wave*amplitude*.04,y:wave*warp*.26,z:wave*light*.65,alpha:1}
    case 'Flow': return {phase,x:wave*amplitude*.40,y:sway*warp*.27,z:wave*light*.39,alpha:1}
    case 'Traveling wave': return {phase,x:wave*amplitude*.33,y:wave*warp*.69,z:sway*light*.42,alpha:1}
    case 'Organic motion': return {phase,x:(wave*.73+sway*.27)*amplitude*.29,y:(wave*.64+sway*.36)*warp*(.46+organic*.31),z:sway*light*.38,alpha:1}
    case 'Pulse': return {phase,x:0,y:wave*warp*.32,z:pulse**3*light*1.13,alpha:1}
    case 'Converge': return {phase,x:wave*amplitude*.17,y:-pulse*warp*.68,z:pulse*light*.81,alpha:1}
    case 'Reveal': return {phase,x:wave*amplitude*.42,y:sway*warp*.11,z:pulse*light*.32,alpha:1-(1-pulse)*amplitude*.85}
    case 'Dissolve': return {phase,x:wave*amplitude*.13,y:sway*warp*.47,z:-pulse*light*.24,alpha:1-pulse*(amplitude*.64+organic*.30)}
    default:return {phase:0,x:0,y:0,z:0,alpha:1}
  }
}

export function fieldMotionWithMusic(p:Params,time:number,duration:number,speed:number,music?:MusicPulse) {
  const motion=fieldMotion(p,time,duration,speed)
  if(!music)return motion
  const response=musicMotionAt(music)
  return {
    ...motion,
    x:motion.x+response.shift+response.phaseShift*.05,
    y:motion.y+(response.height-1)*.3+(response.spread-1),
    z:motion.z+(response.light-1)*.7,
    phase:motion.phase+response.phaseShift,
  }
}

const profiles=new WeakMap<Curves,Uint8Array>()
function curvePixels(curves:Curves){
  const cached=profiles.get(curves)
  if(cached)return cached
  const pixels=new Uint8Array(256*4)
  for(let i=0;i<256;i++){
    const height=Math.round(sample(curves.amplitude,i/255)*65535)
    const path=Math.round(sample(curves.center,i/255)*65535)
    pixels.set([height>>8,height&255,path>>8,path&255],i*4)
  }
  profiles.set(curves,pixels)
  return pixels
}

type LinkProgram = (gl:WebGL2RenderingContext,vertex:string,fragment:string)=>WebGLProgram
const names=['settings[0]','geometry','tone','glow','movement','flips','resolution','spin','phase','seed',
  'coreColor','bodyColor','edgeColor','haloColor','curves','colors[0]','stops[0]','stopCount','mapping','mode','lights[0]','lightTints[0]'] as const
const ribbonSections=320, ribbonRows=18
const ribbonVerticesPerSection=ribbonRows*6

export function createFieldRenderer(gl:WebGL2RenderingContext,link:LinkProgram,screen:WebGLVertexArrayObject|null){
  const uniform=(program:WebGLProgram)=>Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(program,name)]))
  let screenProgram:WebGLProgram|undefined
  let screenUniform:ReturnType<typeof uniform>|undefined
  let ribbonProgram:WebGLProgram|undefined
  let ribbonUniform:ReturnType<typeof uniform>|undefined
  let ribbonVao:WebGLVertexArrayObject|null=null, vertices:WebGLBuffer|null=null, indices:WebGLBuffer|null=null
  const sortSections=Array.from({length:ribbonSections},(_,index)=>({index,depth:0}))
  const order=new Uint16Array(ribbonVerticesPerSection*ribbonSections)
  const texture=gl.createTexture()
  let currentCurves:Curves|undefined
  let textureReady=false
  const settings=new Float32Array(17), stops=new Float32Array(8), colors=new Float32Array(32)
  const lights=new Float32Array(20), tints=new Float32Array(20)

  function createRibbon() {
    ribbonProgram=link(gl,ribbonVertex,ribbonFragment)
    ribbonUniform=uniform(ribbonProgram)
    ribbonVao=gl.createVertexArray()
    vertices=gl.createBuffer()
    indices=gl.createBuffer()
    const mesh=new Float32Array(ribbonSections*ribbonVerticesPerSection*2)
    let at=0
    for(let i=0;i<ribbonSections;i++){
      const left=i/ribbonSections, right=(i+1)/ribbonSections
      for(let j=0;j<ribbonRows;j++){
        const low=-.05+j/ribbonRows*1.05, high=-.05+(j+1)/ribbonRows*1.05
        mesh.set([left,low,right,low,left,high,left,high,right,low,right,high],at)
        at+=12
      }
    }
    gl.bindVertexArray(ribbonVao)
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,order.byteLength,gl.DYNAMIC_DRAW)
  }

  function uploadCurves(curves:Curves){
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    if(!textureReady){
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,curvePixels(curves))
      textureReady=true
    }else if(curves!==currentCurves){
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,1,gl.RGBA,gl.UNSIGNED_BYTE,curvePixels(curves))
    }
    currentCurves=curves
  }

  function uploadColors(p:Params){
    let sorted=p.stops.toSorted((a,b)=>a.position-b.position)
    if(p.colorMode==='Two colors')sorted=[sorted[0],sorted.at(-1)!]
    if(p.colorMode==='Solid')sorted=[{position:0,color:p.bodyColor,alpha:1}]
    for(const [i,stop] of sorted.entries()){stops[i]=stop.position;colors.set([...rgb(stop.color),stop.alpha],4*i)}
    return sorted.length
  }

  function uploadLights(field:FieldSettings,p:Params){
    for(let i=0;i<5;i++){
      const light=lightPlacement(field,i,p.seed)
      lights.set([(light.x+fieldValue(field,'lightX'))*.01,(light.y+fieldValue(field,'lightY'))*.01,light.weight,0],4*i)
      tints.set(light.color?[...rgb(light.color),1]:[0,0,0,0],4*i)
    }
  }

  function orderRibbon(motion:ReturnType<typeof fieldMotion>){
    for(const section of sortSections){
      const u=(section.index+.5)/ribbonSections
      section.depth=Math.cos(u*TAU*settings[0]-.47+.46*motion.y+.13*Math.sin(u*9+motion.phase)*motion.x)*(1.04-.72*u)*settings[8]
    }
    sortSections.sort((a,b)=>a.depth-b.depth)
    let offset=0
    for(const {index} of sortSections){
      const start=index*ribbonVerticesPerSection
      for(let j=0;j<ribbonVerticesPerSection;j++)order[offset++]=start+j
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices)
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,order)
  }

  return {
    draw(layer:Layer,width:number,height:number,time:number,duration:number,music?:MusicPulse){
      const p=animatedParams(layer,time,duration), field=p.field!
      const ribbon=field.mode==='AuroraRibbon'
      if(ribbon&&!ribbonProgram)createRibbon()
      if(!ribbon&&!screenProgram){screenProgram=link(gl,screenVertex,fieldFragment);screenUniform=uniform(screenProgram)}
      const uniforms=(ribbon?ribbonUniform:screenUniform)!
      gl.useProgram((ribbon?ribbonProgram:screenProgram)!)
      gl.bindVertexArray(ribbon?ribbonVao:screen)
      gl.disable(gl.BLEND)
      uploadCurves(layer.curves)
      settings.fill(0)
      fieldKeys[field.mode].forEach((key,i)=>{settings[i]=fieldValue(field,key)})
      const motion=fieldMotionWithMusic(p,time,duration,layer.params.speed,music)
      gl.uniform1fv(uniforms['settings[0]'],ribbon?settings.subarray(0,11):settings)
      gl.uniform4f(uniforms.geometry,fieldValue(field,'fieldScale')*.01,fieldValue(field,'fieldX')*.01,fieldValue(field,'fieldY')*.01,0)
      gl.uniform2f(uniforms.flips,fieldValue(field,'flipX')?-1:1,fieldValue(field,'flipY')?-1:1)
      gl.uniform2f(uniforms.resolution,width,height)
      gl.uniform1f(uniforms.spin,p.rotation*Math.PI/180)
      gl.uniform1f(uniforms.phase,motion.phase)
      gl.uniform1ui(uniforms.seed,p.seed)
      gl.uniform4f(uniforms.tone,p.opacity*.01,2**p.exposure,p.contrast*.01,p.core*.01)
      gl.uniform4f(uniforms.glow,p.bloom*p.glowOpacity*.0001,p.radius/1080,p.halo/1080,0)
      gl.uniform4f(uniforms.movement,motion.x,motion.y,motion.z,motion.alpha)
      gl.uniform3fv(uniforms.coreColor,rgb(p.coreColor));gl.uniform3fv(uniforms.bodyColor,rgb(p.bodyColor))
      gl.uniform3fv(uniforms.edgeColor,rgb(p.edgeColor));gl.uniform3fv(uniforms.haloColor,rgb(p.haloColor))
      gl.uniform1i(uniforms.curves,2)
      gl.uniform1i(uniforms.stopCount,uploadColors(p))
      gl.uniform4fv(uniforms['colors[0]'],colors)
      gl.uniform1fv(uniforms['stops[0]'],stops)
      gl.uniform1i(uniforms.mapping,['Horizontal','Vertical','Radial','Height','Brightness'].indexOf(p.mapping))
      if(ribbon){
        orderRibbon(motion)
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
        gl.drawElements(gl.TRIANGLES,order.length,gl.UNSIGNED_SHORT,0)
      }else{
        gl.uniform1i(uniforms.mode,fieldModes.indexOf(field.mode))
        if(field.mode==='AmbientGlow'){
          uploadLights(field,p)
          gl.uniform4fv(uniforms['lights[0]'],lights)
          gl.uniform4fv(uniforms['lightTints[0]'],tints)
        }
        gl.drawArrays(gl.TRIANGLES,0,3)
      }
    },
    dispose(){
      gl.deleteTexture(texture)
      if(ribbonProgram)gl.deleteProgram(ribbonProgram)
      if(screenProgram)gl.deleteProgram(screenProgram)
      gl.deleteBuffer(vertices);gl.deleteBuffer(indices);gl.deleteVertexArray(ribbonVao)
    },
  }
}
