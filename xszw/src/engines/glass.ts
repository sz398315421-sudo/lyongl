import type { GlassParams } from '@/types'
import { getGlassTexture } from '@/presets/glass-presets'

type GlassSource = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement

const VERTEX = `#version 300 es
out vec2 vUV;
void main() {
  vec2 p=vec2(float((gl_VertexID&1)<<2),float((gl_VertexID>>1&1)<<2));
  vUV=vec2(p.x*.5,1.-p.y*.5);
  gl_Position=vec4(p-1.,0.,1.);
}`

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 fragColor;
uniform sampler2D uImage;
uniform sampler2D uMap;
uniform vec2 uResolution;
uniform vec2 uSourceSize;
uniform int uMode;
uniform float uBlur;
uniform float uSoftness;
uniform float uScale;
uniform float uRefraction;
uniform float uGrain;
uniform float uAngle;
uniform vec3 uTint;
uniform float uTintIntensity;
uniform float uSaturation;
uniform float uContrast;
uniform float uSharpness;
uniform float uSeed;
const float TAU=6.28318530718;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7))+uSeed*19.19)*43758.5453); }
vec3 noiseGradient(vec2 p) {
  vec2 i=floor(p), f=fract(p), w=f*f*(3.-2.*f), dw=6.*f*(1.-f);
  float a=hash(i), b=hash(i+vec2(1.,0.)), c=hash(i+vec2(0.,1.)), d=hash(i+1.);
  return vec3(mix(mix(a,b,w.x),mix(c,d,w.x),w.y),
    dw.x*mix(b-a,d-c,w.y),dw.y*mix(c-a,d-b,w.x));
}
vec2 glassNormal(vec2 p, vec2 mapUV, out float shine) {
  shine=0.;
  if(uMode==1) {
    float phase=p.x*TAU;
    float wave=mix(sin(phase)+.28*sin(2.*phase),sin(phase),uSoftness);
    shine=(cos(phase)*.5+.5)*.038;
    return vec2(wave,noiseGradient(p*.7).z*.06);
  }
  if(uMode==2) {
    vec2 cell=floor(p), f=fract(p);
    vec2 facets=vec2(hash(cell),hash(cell+vec2(37.,91.)))*2.-1.;
    vec3 smoothField=noiseGradient(p);
    float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
    shine=(1.-smoothstep(.006,.03+uSoftness*.07,edge))*.055;
    return mix(facets,smoothField.yz,uSoftness*.8);
  }
  if(uMode==3) {
    vec2 uv=fract(mapUV);
    float delta=.002+uSoftness*.025;
    vec3 weights=vec3(.299,.587,.114);
    float left=dot(texture(uMap,fract(uv-vec2(delta,0.))).rgb,weights);
    float right=dot(texture(uMap,fract(uv+vec2(delta,0.))).rgb,weights);
    float top=dot(texture(uMap,fract(uv-vec2(0.,delta))).rgb,weights);
    float bottom=dot(texture(uMap,fract(uv+vec2(0.,delta))).rgb,weights);
    return clamp(vec2(right-left,bottom-top)/(delta*10.),-1.5,1.5);
  }
  vec3 a=noiseGradient(p), b=noiseGradient(p*1.93+vec2(12.7,8.1));
  vec2 n=a.yz+b.yz*(1.-uSoftness)*.48;
  shine=(a.x-.5)*.028;
  return n*(1.-uSoftness*.48);
}
vec3 imageAt(vec2 uv) { vec4 c=textureLod(uImage,clamp(uv,0.,1.),0.); return c.rgb*c.a; }
vec3 blurredImage(vec2 uv) {
  if(uBlur<.01) return imageAt(uv);
  float pixels=uBlur*min(uSourceSize.x,uSourceSize.y)/1000.;
  float lod=max(0.,log2(max(1.,pixels*.45)));
  vec2 d=vec2(pixels*.65)/uSourceSize;
  vec3 result=textureLod(uImage,clamp(uv,0.,1.),lod).rgb*.2;
  result+=textureLod(uImage,clamp(uv+vec2(d.x,0.),0.,1.),lod).rgb*.12;
  result+=textureLod(uImage,clamp(uv-vec2(d.x,0.),0.,1.),lod).rgb*.12;
  result+=textureLod(uImage,clamp(uv+vec2(0.,d.y),0.,1.),lod).rgb*.12;
  result+=textureLod(uImage,clamp(uv-vec2(0.,d.y),0.,1.),lod).rgb*.12;
  result+=textureLod(uImage,clamp(uv+d,0.,1.),lod).rgb*.08;
  result+=textureLod(uImage,clamp(uv-d,0.,1.),lod).rgb*.08;
  result+=textureLod(uImage,clamp(uv+vec2(d.x,-d.y),0.,1.),lod).rgb*.08;
  result+=textureLod(uImage,clamp(uv+vec2(-d.x,d.y),0.,1.),lod).rgb*.08;
  return result;
}
void main() {
  float c=cos(uAngle),s=sin(uAngle);
  mat2 rotation=mat2(c,-s,s,c);
  vec2 ratio=uResolution/min(uResolution.x,uResolution.y);
  vec2 centered=(vUV-.5)*ratio;
  vec2 p=rotation*centered*(900./max(1.,uScale));
  vec2 mapUV=rotation*(vUV-.5)*(30./max(1.,uScale))+.5;
  float shine;
  vec2 n=transpose(rotation)*glassNormal(p,mapUV,shine);
  vec2 uv=clamp(vUV+n*(uRefraction/1000.)/ratio,0.,1.);
  vec3 color=blurredImage(uv);
  if(uSharpness>0.) {
    vec2 d=1./uSourceSize;
    vec3 local=(imageAt(uv+vec2(d.x,0.))+imageAt(uv-vec2(d.x,0.))+imageAt(uv+vec2(0.,d.y))+imageAt(uv-vec2(0.,d.y)))*.25;
    color+=(imageAt(uv)-local)*uSharpness*2.;
  }
  float luminance=dot(color,vec3(.2126,.7152,.0722));
  color=mix(vec3(luminance),color,uSaturation);
  color=(color-.5)*uContrast+.5;
  color=mix(color,uTint,uTintIntensity);
  color+=shine*min(1.,uRefraction/30.);
  color+=(hash(floor(vUV*uResolution))-.5)*uGrain*.24;
  fragColor=vec4(clamp(color,0.,1.),1.);
}`

export function createGlassEngine(width: number, height: number, source: GlassSource) {
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,premultipliedAlpha:false})
  if(!gl) throw new Error('此设备不支持纹理玻璃所需的图形加速。')
  function compile(type: number, code: string) {
    const shader=gl!.createShader(type)!
    gl!.shaderSource(shader,code);gl!.compileShader(shader)
    if(!gl!.getShaderParameter(shader,gl!.COMPILE_STATUS)) {gl!.deleteShader(shader);throw new Error('纹理玻璃初始化失败，请更新浏览器后重试。')}
    return shader
  }
  const vertex=compile(gl.VERTEX_SHADER,VERTEX), fragment=compile(gl.FRAGMENT_SHADER,FRAGMENT)
  const program=gl.createProgram()!
  gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error('纹理玻璃初始化失败。')
  const vao=gl.createVertexArray();gl.bindVertexArray(vao)
  const imageTexture=gl.createTexture()!,mapTexture=gl.createTexture()!
  function initTexture(texture: WebGLTexture, unit: number) {
    gl!.activeTexture(gl!.TEXTURE0+unit);gl!.bindTexture(gl!.TEXTURE_2D,texture)
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_S,gl!.CLAMP_TO_EDGE)
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_WRAP_T,gl!.CLAMP_TO_EDGE)
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MAG_FILTER,gl!.LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MIN_FILTER,unit===0?gl!.LINEAR_MIPMAP_LINEAR:gl!.LINEAR)
  }
  initTexture(imageTexture,0);initTexture(mapTexture,1)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]))
  const uniforms=Object.fromEntries(['uImage','uMap','uResolution','uSourceSize','uMode','uBlur','uSoftness','uScale','uRefraction','uGrain','uAngle','uTint','uTintIntensity','uSaturation','uContrast','uSharpness','uSeed'].map(name=>[name,gl.getUniformLocation(program,name)]))
  const staging=document.createElement('canvas')
  let sourceWidth=1,sourceHeight=1,lastMap=''
  function setSource(input: GlassSource) {
    const w=input instanceof HTMLVideoElement?input.videoWidth:input instanceof HTMLImageElement?input.naturalWidth:input.width
    const h=input instanceof HTMLVideoElement?input.videoHeight:input instanceof HTMLImageElement?input.naturalHeight:input.height
    const max=Math.min(Math.max(width,height),gl!.getParameter(gl!.MAX_TEXTURE_SIZE) as number)
    const scale=Math.min(1,max/Math.max(w,h))
    let upload: TexImageSource=input
    if(scale<1) {
      const sw=Math.max(1,Math.round(w*scale)),sh=Math.max(1,Math.round(h*scale))
      if(staging.width!==sw||staging.height!==sh){staging.width=sw;staging.height=sh}
      staging.getContext('2d')!.drawImage(input,0,0,sw,sh);upload=staging
      sourceWidth=sw;sourceHeight=sh
    } else {sourceWidth=w;sourceHeight=h}
    gl!.activeTexture(gl!.TEXTURE0);gl!.bindTexture(gl!.TEXTURE_2D,imageTexture)
    gl!.texImage2D(gl!.TEXTURE_2D,0,gl!.RGBA,gl!.RGBA,gl!.UNSIGNED_BYTE,upload)
    gl!.generateMipmap(gl!.TEXTURE_2D)
  }
  setSource(source)
  return {
    setSource,
    draw(params: GlassParams, target: CanvasRenderingContext2D) {
      const custom=getGlassTexture(params.customTexture)
      if(custom&&lastMap!==params.customTexture) {
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mapTexture)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,custom)
        lastMap=params.customTexture!
      }
      gl.useProgram(program);gl.bindVertexArray(vao);gl.viewport(0,0,width,height)
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,imageTexture)
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mapTexture)
      gl.uniform1i(uniforms.uImage,0);gl.uniform1i(uniforms.uMap,1)
      gl.uniform2f(uniforms.uResolution,width,height);gl.uniform2f(uniforms.uSourceSize,sourceWidth,sourceHeight)
      const mode=params.mapSource==='ribbed'?1:params.mapSource==='mosaic'?2:params.mapSource==='custom'&&custom?3:0
      gl.uniform1i(uniforms.uMode,mode)
      gl.uniform1f(uniforms.uBlur,params.blur);gl.uniform1f(uniforms.uSoftness,params.softness/100)
      gl.uniform1f(uniforms.uScale,params.scale);gl.uniform1f(uniforms.uRefraction,params.refraction)
      gl.uniform1f(uniforms.uGrain,params.grain/100);gl.uniform1f(uniforms.uAngle,params.angle*Math.PI/180)
      const tint=params.tintColor.replace('#','')
      gl.uniform3f(uniforms.uTint,parseInt(tint.slice(0,2),16)/255,parseInt(tint.slice(2,4),16)/255,parseInt(tint.slice(4,6),16)/255)
      gl.uniform1f(uniforms.uTintIntensity,params.tintIntensity/100)
      gl.uniform1f(uniforms.uSaturation,params.saturation/100);gl.uniform1f(uniforms.uContrast,params.contrast/100)
      gl.uniform1f(uniforms.uSharpness,params.sharpness/100);gl.uniform1f(uniforms.uSeed,params.seed)
      gl.drawArrays(gl.TRIANGLES,0,3)
      target.drawImage(canvas,0,0,width,height)
    },
    destroy() {
      gl.deleteTexture(imageTexture);gl.deleteTexture(mapTexture);gl.deleteProgram(program)
      gl.deleteShader(vertex);gl.deleteShader(fragment);gl.deleteVertexArray(vao)
      staging.width=0;staging.height=0
    },
  }
}
