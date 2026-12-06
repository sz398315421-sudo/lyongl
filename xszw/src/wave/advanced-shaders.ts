import { advancedKeys } from './advanced-config'
import type { AdvancedMode } from './advanced-config'

export const advancedHeader = `#version 300 es
precision highp float;
precision highp int;
`

const common = `
uniform vec2 resolution;
uniform vec4 transformData, tone, glow, motion, music;
uniform vec2 flips, variation;
uniform uint seed;
uniform int mapMode, stopCount, quality;
uniform vec4 stopsColor[8];
uniform float stopsAt[8], knobs[32];
uniform vec3 coreColor, bodyColor, edgeColor, haloColor;
uniform sampler2D profiles;
const float TAU=6.28318530718;
const float DEG=.01745329252;
float sat(float v){return clamp(v,0.,1.);}
float gauss(float v){return exp(-v*v);}
vec2 rotate(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float randomAt(int i){
  uint v=uint(i)^seed;
  v=(v^(v>>16))*0x7feb352du;
  v=(v^(v>>15))*0x846ca68bu;
  return float((v^(v>>16))>>8)/16777216.;
}
float noise2(vec2 p){
  ivec2 cell=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);
  int i=cell.x+1733*cell.y;
  return mix(mix(randomAt(i),randomAt(i+1),f.x),mix(randomAt(i+1733),randomAt(i+1734),f.x),f.y);
}
float curve(int row,float x){
  vec2 bytes=texture(profiles,vec2((sat(x)*255.+.5)/256.,(float(row)+.5)/6.)).rg;
  return (bytes.x*256.+bytes.y)/257.;
}
vec2 toCanvas(vec2 p){
  float aspect=resolution.x/resolution.y;
  p=(p-.5)*flips*transformData.x;
  p=rotate(p*vec2(aspect,1.),transformData.w)/vec2(aspect,1.);
  return p+transformData.yz+.5;
}
vec2 toField(vec2 p){
  float aspect=resolution.x/resolution.y;
  p=rotate((p-.5-transformData.yz)*vec2(aspect,1.),-transformData.w)/vec2(aspect,1.);
  return p*flips/transformData.x+.5;
}
vec4 palette(vec2 p,float along,float h,float light){
  float at=mapMode==1?1.-p.y:mapMode==2?length(p-.5)*1.4142:mapMode==3?h:mapMode==4?light:along;
  at=sat(at);
  vec4 color=stopsColor[0];
  for(int i=1;i<8;i++){
    if(i>=stopCount)break;
    if(at<=stopsAt[i])return mix(color,stopsColor[i],sat((at-stopsAt[i-1])/max(.00001,stopsAt[i]-stopsAt[i-1])));
    color=stopsColor[i];
  }
  return color;
}
vec3 graded(vec3 color){return pow(max(color,vec3(0)),vec3(tone.z))*tone.y;}
vec4 emit(vec3 color,float coverage){
  color=graded(color);
  float peak=max(color.r,max(color.g,color.b));
  float alpha=sat(coverage*tone.x);
  return vec4(color/max(1.,peak)*alpha,alpha*min(1.,max(peak,.001)));
}
vec4 glowInk(vec3 ink,float core,float halo,float alpha){
  vec3 colored=mix(ink,mix(edgeColor,bodyColor,.71),.10);
  vec3 a=mix(colored,coreColor,sat(core*tone.w*.68))*core+haloColor*halo;
  a=graded(a);
  float peak=max(a.r,max(a.g,a.b));
  return vec4(a/max(1.,peak),sat(peak))*sat(alpha*tone.x);
}
`

export function shaderHeader(mode:AdvancedMode) {
  return advancedHeader+common+advancedKeys[mode].map((key,index)=>`#define ${key} knobs[${index}]\n`).join('')
}

export const quadCorners = `
vec2 corner(){
  int i=gl_VertexID%6;
  return vec2(i==1||i==4||i==5?1.:0.,i==2||i==3||i==5?1.:0.);
}
`
