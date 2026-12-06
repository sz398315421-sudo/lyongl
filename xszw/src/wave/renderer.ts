import { createFieldRenderer } from './field-renderer'
import { isAdvanced } from './advanced-config'
import type { AdvancedMode } from './advanced-config'
import { createAdvancedRenderer } from './advanced-renderer'
import type { RenderPurpose } from './advanced-renderer'
import { drawField2d } from './field-fallback'
import { blends, rgb } from './model'
import type { Project } from './model'
import type { MusicPulse } from './music'
import { compositeFragment, screenVertex, strandFragment, strandVertex } from './shaders'
import { makeWave, strandPoint } from './wave'

type Surface = { texture: WebGLTexture; framebuffer: WebGLFramebuffer }
export interface Renderer { kind: 'WebGL 2' | 'Canvas 2D'; draw(project:Project, time:number, music?:MusicPulse, purpose?:RenderPurpose):void; dispose():void }

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const pg = gl.createProgram()!
  for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? '着色器编译失败。')
    gl.attachShader(pg,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(pg)
  if(!gl.getProgramParameter(pg,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pg) ?? '着色器链接失败。')
  return pg
}

export function gpuRenderer(canvas: HTMLCanvasElement): Renderer | null {
  const gl = canvas.getContext('webgl2', { alpha:true, antialias:false, premultipliedAlpha:true, preserveDrawingBuffer:true })
  if(!gl) return null
  const beams = program(gl,strandVertex,strandFragment), composite = program(gl,screenVertex,compositeFragment)
  const vao=gl.createVertexArray(), screen=gl.createVertexArray()
  const vertices=gl.createBuffer(), instances=gl.createBuffer()
  const mesh = []
  for(let i=0;i<=32;i++) mesh.push(-1,i/16-1,1,i/16-1)
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices)
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ARRAY_BUFFER,instances)
  for(const [index,count,offset] of [[1,4,0],[2,4,4],[3,4,8],[4,2,12]]) {
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index,count,gl.FLOAT,false,56,offset*4)
    gl.vertexAttribDivisor(index,1)
  }
  const uniform = (pg:WebGLProgram, names:string[]) => Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(pg,name)]))
  const u=uniform(beams,['resolution','rotation','extent','coreColor','bodyColor','edgeColor','haloColor','bloomConfig','tone','edge','pattern','style','gradientCount','gradientColors[0]','gradientStops[0]'])
  const c=uniform(composite,['back','front','mode'])
  let width=0,height=0,surfaces:Surface[]=[]
  const data=new Float32Array(750*14)
  let fields:ReturnType<typeof createFieldRenderer>|undefined
  let advanced:ReturnType<typeof createAdvancedRenderer>|undefined
  const activeModes=new Set<AdvancedMode>()
  function release() { for(const s of surfaces){ gl!.deleteTexture(s.texture); gl!.deleteFramebuffer(s.framebuffer) } }
  function allocate() {
    release()
    surfaces=Array.from({length:3},()=>{
      const texture=gl!.createTexture()!, framebuffer=gl!.createFramebuffer()!
      gl!.bindTexture(gl!.TEXTURE_2D,texture)
      gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MIN_FILTER,gl!.NEAREST)
      gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MAG_FILTER,gl!.NEAREST)
      gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_S,gl!.CLAMP_TO_EDGE)
      gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_T,gl!.CLAMP_TO_EDGE)
      gl!.texImage2D(gl!.TEXTURE_2D,0,gl!.RGBA8,width,height,0,gl!.RGBA,gl!.UNSIGNED_BYTE,null)
      gl!.bindFramebuffer(gl!.FRAMEBUFFER,framebuffer)
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER,gl!.COLOR_ATTACHMENT0,gl!.TEXTURE_2D,texture,0)
      if(gl!.checkFramebufferStatus(gl!.FRAMEBUFFER)!==gl!.FRAMEBUFFER_COMPLETE) throw new Error('显卡无法分配所设画布所需的显存。')
      return {texture,framebuffer}
    })
  }
  function combine(back:Surface, front:Surface, target:Surface|null, mode:number){
    gl!.disable(gl!.BLEND)
    gl!.useProgram(composite)
    gl!.bindVertexArray(screen)
    gl!.bindFramebuffer(gl!.FRAMEBUFFER,target?.framebuffer ?? null)
    gl!.activeTexture(gl!.TEXTURE0)
    gl!.bindTexture(gl!.TEXTURE_2D,back.texture)
    gl!.uniform1i(c.back,0)
    gl!.activeTexture(gl!.TEXTURE1)
    gl!.bindTexture(gl!.TEXTURE_2D,front.texture)
    gl!.uniform1i(c.front,1)
    gl!.uniform1i(c.mode,mode)
    gl!.drawArrays(gl!.TRIANGLES,0,3)
  }
  return {
    kind:'WebGL 2',
    draw(project,time,music,purpose='export') {
      if(gl.isContextLost()) return
      if(width!==canvas.width || height!==canvas.height){
        width=canvas.width; height=canvas.height
        allocate()
      }
      if(!width || !height) return
      const scale=Math.min(width/project.width,height/project.height)
      activeModes.clear()
      let [back,next,front]=surfaces
      gl.viewport(0,0,width,height)
      gl.bindFramebuffer(gl.FRAMEBUFFER,back.framebuffer)
      const [r,g,b]=rgb(project.background)
      gl.clearColor(project.transparent?0:r,project.transparent?0:g,project.transparent?0:b,project.transparent?0:1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      for(const layer of project.layers) {
        if(!layer.visible) continue
        gl.bindFramebuffer(gl.FRAMEBUFFER,front.framebuffer)
        gl.clearColor(0,0,0,0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        if(layer.params.field){
          const {mode}=layer.params.field
          if(isAdvanced(mode)){
            advanced??=createAdvancedRenderer(gl,program,screen)
            advanced.draw(layer,mode,width,height,time,project.duration,music,purpose)
            activeModes.add(mode)
          }else{
            fields??=createFieldRenderer(gl,program,screen)
            fields.draw(layer,width,height,time,project.duration,music)
          }
          combine(back,front,next,blends.indexOf(layer.blend))
          ;[back,next]=[next,back]
          continue
        }
        const {params:p,strands,core,body,edge,halo}=makeWave(layer,project.width,project.height,time,project.duration,music)
        const unit=Math.min(project.width/1920,project.height/1080)*scale
        for(const [i,s] of strands.entries()){
          let index=i*14
          for(const value of [s.x*width/project.width,s.y*height/project.height,s.top*height/project.height,s.bottom*height/project.height,s.tilt*scale,s.bend*scale,s.weight*scale,s.light,...s.color,s.alpha,s.random,s.dotOffset*scale]) data[index++]=value
        }
        gl.useProgram(beams)
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER,instances)
        gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,strands.length*14),gl.DYNAMIC_DRAW)
        gl.uniform2f(u.resolution,width,height)
        gl.uniform1f(u.rotation,p.rotation*Math.PI/180)
        gl.uniform1f(u.extent,(Math.max(p.halo,p.radius)*1.28+p.blur+3+p.spread*(p.lineMode==='Particle'?1:0))*unit)
        gl.uniform3fv(u.coreColor,core); gl.uniform3fv(u.bodyColor,body); gl.uniform3fv(u.edgeColor,edge); gl.uniform3fv(u.haloColor,halo)
        gl.uniform4f(u.bloomConfig,p.bloom*p.glowOpacity/10000,p.radius*unit,p.halo*unit,p.threshold/100)
        gl.uniform4f(u.tone,p.core/100,0,2**p.exposure,p.contrast/100)
        gl.uniform4f(u.edge,p.fadeTop/100,p.fadeBottom/100,p.soften/100,p.opacity/100)
        const pattern=p.lineMode==='Dash'?1:p.lineMode==='Dot'?2:p.lineMode==='Particle'?3:0
        gl.uniform4f(u.pattern,pattern,p.particleDensity,p.particleSize*unit,0)
        gl.uniform3f(u.style,p.mapping==='Vertical' && p.colorMode!=='Solid'?1:0,0,p.blur*unit*.33+(pattern>=2?p.particleSize*unit*.65:0))
        if(p.mapping==='Vertical' && p.colorMode!=='Solid'){
          const sorted=p.stops.toSorted((a,b)=>a.position-b.position)
          const stops=p.colorMode==='Two colors'?[sorted[0],sorted.at(-1)!]:sorted
          gl.uniform1i(u.gradientCount,stops.length)
          gl.uniform4fv(u['gradientColors[0]'],stops.flatMap(stop=>[...rgb(stop.color),stop.alpha]))
          gl.uniform1fv(u['gradientStops[0]'],stops.map(stop=>stop.position))
        }
        gl.enable(gl.BLEND)
        gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,mesh.length/2,strands.length)
        combine(back,front,next,blends.indexOf(layer.blend))
        ;[back,next]=[next,back]
      }
      combine(back,front,null,4)
      if(purpose!=='thumbnail'&&advanced){
        if(activeModes.size)advanced.retain(activeModes)
        else{advanced.dispose();advanced=undefined}
      }
    },
    dispose() {
      release()
      fields?.dispose()
      advanced?.dispose()
      gl.deleteBuffer(vertices); gl.deleteBuffer(instances); gl.deleteVertexArray(vao); gl.deleteVertexArray(screen)
      gl.deleteProgram(beams); gl.deleteProgram(composite)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

export function canvasRenderer(canvas:HTMLCanvasElement):Renderer {
  const ctx=canvas.getContext('2d')!
  const surface=document.createElement('canvas')
  const brush=surface.getContext('2d')!
  const color=(r:number[],alpha=1)=>`rgba(${r.map(c=>Math.round(c*255)).join(',')},${Math.max(0,Math.min(1,alpha))})`
  return {
    kind:'Canvas 2D',
    draw(project,time,music) {
      if(project.layers.some(layer=>layer.visible&&layer.params.field&&isAdvanced(layer.params.field.mode))){
        ctx.clearRect(0,0,canvas.width,canvas.height)
        throw new Error('此光效需要 WebGL 2。请启用浏览器硬件加速后重新打开程序音波。')
      }
      const {width,height}=canvas
      ctx.clearRect(0,0,width,height)
      if(!project.transparent){ctx.fillStyle=project.background;ctx.fillRect(0,0,width,height)}
      if(surface.width!==width || surface.height!==height){surface.width=width;surface.height=height}
      for (const layer of project.layers) {
        if(!layer.visible) continue
        if(layer.params.field){
          brush.clearRect(0,0,width,height)
          drawField2d(brush,layer,width,height,time,project.duration,music)
          ctx.globalCompositeOperation=({Normal:'source-over',Add:'lighter',Screen:'screen',Multiply:'multiply'} as const)[layer.blend]
          ctx.drawImage(surface,0,0)
          continue
        }
        const wave=makeWave(layer,project.width,project.height,time,project.duration,music), p=wave.params
        brush.clearRect(0,0,width,height)
        brush.save()
        brush.scale(width/project.width,height/project.height)
        brush.translate(project.width/2,project.height/2)
        brush.rotate(p.rotation*Math.PI/180)
        brush.translate(-project.width/2,-project.height/2)
        const unit=Math.min(project.width/1920,project.height/1080)
        const pixel=project.width/width
        for(const s of wave.strands){
          const light=s.light*s.alpha*p.opacity/100*2**p.exposure
          if(p.bloom>0){
            const h=unit*(p.halo*.7+p.radius*.3), y=Math.max(1,(s.top+s.bottom)*.46)
            const glow=brush.createRadialGradient(s.x,s.y,0,s.x,s.y,Math.max(1,h))
            glow.addColorStop(0,color(wave.halo,light*p.bloom*p.glowOpacity/190000))
            glow.addColorStop(1,color(wave.halo,0))
            brush.save()
            brush.translate(s.x,s.y)
            brush.scale(1,y/Math.max(1,h))
            brush.translate(-s.x,-s.y)
            brush.fillStyle=glow
            brush.fillRect(s.x-h,s.y-h,h*2,h*2)
            brush.restore()
          }
          const start=strandPoint(s,-1), end=strandPoint(s,1)
          const shape=brush.createLinearGradient(start[0],start[1],end[0],end[1])
          shape.addColorStop(0,color(s.color,light*(1-p.fadeTop/100)*.28))
          shape.addColorStop(.2,color(s.color,light*.42))
          shape.addColorStop(.47,color(wave.core,light*p.core/116))
          shape.addColorStop(.56,color(wave.core,light*p.core/116))
          shape.addColorStop(.8,color(s.color,light*.42))
          shape.addColorStop(1,color(s.color,light*(1-p.fadeBottom/100)*.28))
          brush.strokeStyle=shape; brush.fillStyle=shape
          brush.lineWidth=Math.max(s.weight,pixel*.38)
          const segmented=p.lineMode==='Dash'||p.lineMode==='Dot'||p.lineMode==='Particle'
          if(segmented){
            for(let i=0;i<p.particleDensity;i++){
              const t=(i+.5)/p.particleDensity*2-1, [x,y]=strandPoint(s,t)
              if(p.lineMode==='Dash') brush.fillRect(x-s.weight*.5,y,s.weight,(s.top+s.bottom)/p.particleDensity*.47)
              else {brush.beginPath();brush.arc(x+(p.lineMode==='Particle'?s.dotOffset*Math.sin(i*2.4):0),y,Math.max(pixel*.24,p.particleSize*unit*.5),0,2*Math.PI);brush.fill()}
            }
          } else {
            brush.beginPath();brush.moveTo(start[0],start[1])
            for(let j=1;j<=10;j++){const [x,y]=strandPoint(s,j/5-1);brush.lineTo(x,y)}
            brush.stroke()
          }
        }
        brush.restore()
        ctx.globalCompositeOperation=({Normal:'source-over',Add:'lighter',Screen:'screen',Multiply:'multiply'} as const)[layer.blend]
        ctx.drawImage(surface,0,0)
      }
      ctx.globalCompositeOperation='source-over'
    },
    dispose(){surface.width=1;surface.height=1}
  }
}
