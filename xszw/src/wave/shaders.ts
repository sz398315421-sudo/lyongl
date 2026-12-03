export const strandVertex = `#version 300 es
precision highp float;
layout(location=0) in vec2 vertex;
layout(location=1) in vec4 position;
layout(location=2) in vec4 geometry;
layout(location=3) in vec4 pigment;
layout(location=4) in vec2 grain;
uniform vec2 resolution;
uniform float rotation;
uniform float extent;
out vec2 uv;
flat out vec4 ink;
flat out vec3 detail;
flat out float randomValue;
void main() {
  float t = vertex.y;
  float x = position.x + geometry.x*t + geometry.y*t*t;
  float y = position.y + t*(t<0.0 ? position.z : position.w);
  float side = vertex.x*(extent+geometry.z*2.0);
  vec2 offset = vec2(x+side,y) - resolution*0.5;
  vec2 point = vec2(offset.x*cos(rotation)-offset.y*sin(rotation),offset.x*sin(rotation)+offset.y*cos(rotation)) + resolution*0.5;
  gl_Position = vec4(point.x/resolution.x*2.0-1.0, 1.0-point.y/resolution.y*2.0,0.0,1.0);
  uv = vec2(side,t);
  ink = pigment;
  detail = vec3(geometry.z,geometry.w,grain.y);
  randomValue = grain.x;
}`

export const strandFragment = `#version 300 es
precision highp float;
in vec2 uv;
flat in vec4 ink;
flat in vec3 detail;
flat in float randomValue;
uniform vec3 coreColor, bodyColor, edgeColor, haloColor;
uniform vec4 gradientColors[8];
uniform float gradientStops[8];
uniform int gradientCount;
uniform vec4 bloomConfig, tone, edge;
uniform vec4 pattern;
uniform vec3 style;
out vec4 result;
vec4 gradient(float x) {
  vec4 color = gradientColors[0];
  for(int i=1;i<8;i++){
    if(i>=gradientCount) break;
    float a=gradientStops[i-1], b=gradientStops[i];
    if(x<=b) return mix(color,gradientColors[i],clamp((x-a)/max(0.00001,b-a),0.0,1.0));
    color=gradientColors[i];
  }
  return color;
}
void main() {
  float t = abs(uv.y);
  float fade = uv.y < 0.0 ? edge.x : edge.y;
  float profile = pow(max(0.0,1.0-t*t),1.0+fade*2.5)*mix(1.0,1.0-smoothstep(0.70,1.0,t),fade);
  float axis = exp(-uv.y*uv.y*7.0);
  float d = abs(uv.x);
  float gate = 1.0;
  if(pattern.x>0.5){
    float segment = (uv.y+1.0)*pattern.y*0.5;
    if(pattern.x>2.5) segment += randomValue;
    float spot=abs(fract(segment)-0.5)*2.0;
    gate = 1.0-smoothstep(pattern.x<1.5?0.48:0.16,pattern.x<1.5?0.77:0.58,spot);
    if(pattern.x>1.5) d = length(vec2(uv.x + (pattern.x>2.5 ? detail.z*sin(floor(segment)*2.4+randomValue*17.0):0.0),spot*pattern.z));
    if(pattern.x>2.5) gate *= mix(0.24,1.0,fract(sin(floor(segment)*12.21+randomValue*284.1)*1324.63));
  }
  float width = max(0.12,detail.x*(1.0-0.45*t)+style.z);
  float focus = 1.0-smoothstep(width*0.23, width*(0.76+edge.z*0.32)+0.48, d);
  float light = pow(max(0.0,detail.y),tone.w)*tone.z;
  float source = profile*gate*light*edge.w;
  float hot = source*tone.x*focus*(0.72+axis*0.63);
  float glow = max(0.0, light-bloomConfig.w)*profile*gate*bloomConfig.x*edge.w;
  float nearGlow = exp(-pow(d / max(0.15,bloomConfig.y),2.0)*4.0)*glow*0.16;
  float farGlow = exp(-pow(d / max(0.15,bloomConfig.z),2.0)*5.0)*glow*0.031;
  vec4 color = ink;
  if(style.x > 0.5) color = gradient((uv.y+1.0)*0.5);
  vec3 middle = mix(mix(edgeColor,color.rgb,0.74),bodyColor,0.16);
  vec3 beam = mix(middle,coreColor,axis*.72);
  vec3 rgb = (beam*hot + mix(color.rgb,haloColor,0.62)*nearGlow + haloColor*farGlow)*color.a;
  float alpha = clamp((hot+nearGlow+farGlow)*color.a,0.0,1.0);
  result = vec4(rgb,alpha);
}`

export const screenVertex = `#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 uv=p;
 gl_Position=vec4(p*2.0-1.0,0.0,1.0);
}`

export const compositeFragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D back, front;
uniform int mode;
out vec4 result;
void main() {
  vec4 a = texture(back,uv);
  if (mode == 4){ result=a; return; }
  vec4 b = texture(front,uv);
  b.a=max(b.a,max(b.r,max(b.g,b.b)));
  if (mode==0) { result = b + a*(1.0-b.a); return; }
  float alpha = b.a + a.a*(1.0-b.a);
  if(mode==1){ result=vec4(min(a.rgb+b.rgb,vec3(alpha)),alpha); return; }
  vec3 ca=a.rgb/max(a.a,0.00001), cb=b.rgb/max(b.a,0.00001);
  vec3 blend = mode==2 ? ca+cb-ca*cb : ca*cb;
  result=vec4(a.rgb*(1.0-b.a)+b.rgb*(1.0-a.a)+blend*a.a*b.a,alpha);
}`

