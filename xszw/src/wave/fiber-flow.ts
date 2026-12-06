import { shaderHeader } from './advanced-shaders'

const header=shaderHeader('FiberFlow')
export const fiberVertex=header+`
uniform int segments;
out float lateral, pixelRadius, energy;
out vec4 ink;
vec2 cubic(vec2 a,vec2 b,vec2 c,vec2 d,float t){return mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t);}
vec2 path(float t){
  float type=fiberPath;
  float warp=fiberCurve*.01;
  float wave=sin(t*TAU);
  vec2 base=cubic(vec2(-.075,1.17),vec2(1.19,.89),vec2(.40,.01),vec2(1.15,.06),t);
  if(type>5.5)base=vec2(mix(-.09,1.09,t),1.-curve(1,t));
  else if(type>4.5)base=vec2(mix(-.09,1.09,t),.57-.21*sin(t*3.14159));
  else if(type>2.5){
    base=vec2(mix(-.12,1.12,t),.53-.18*wave);
  }else if(type>1.5)base=vec2(mix(-.13,1.13,t),.49+.28*wave);
  else if(type>.5)base=cubic(vec2(-.11,.98),vec2(.23,.02),vec2(.88,-.15),vec2(1.12,.68),t);
  if(type<5.5){
    base.y=mix(.83-.55*t,base.y,warp);
    base.y-=(curve(1,t)-.5)*.73;
  }
  return base;
}
vec3 strand(float t,float strandId,float offset){
  vec2 main=path(t);
  vec2 tangent=path(t+.001)-path(t-.001);
  vec2 normal=normalize(vec2(-tangent.y,tangent.x));
  float expand=sin(sat(t)*3.14159265);
  float crowd=mix(1.-fiberStart*.009,1.-fiberEnd*.009,t)+expand*fiberSpread*.011;
  crowd*=.6+.8*curve(5,t);
  float tightness=fiberPath<.5?1.-.75*gauss((t-.63)/.15):1.;
  float twist=(t-.14)*fiberTwist*DEG*fiberTwistFreq+(.5-curve(2,t))*4.;
  twist+=variation.x*.6*sin(motion.x)*motion.y;
  float phase=motion.x;
  if(motion.w==3.)twist+=motion.y*sin(phase)*1.58;
  if(fiberPath>2.5&&fiberPath<5.5)twist+=(t-.5)*3.4;
  float front=sin(twist+offset*2.8);
  float across=offset*mix(.54,1.,abs(cos(twist)))+.18*front;
  if(fiberPath>3.5&&fiberPath<4.5)across+=cos(twist+(strandId<.5?0.:3.14159))*.59;
  if(fiberPath>4.5&&fiberPath<5.5)across+=(strandId-.5)*sin((t-.5)*3.14159)*1.37;
  float size=fiberBundle*.0083*fiberSpacing*.01*crowd*tightness*(.36+1.25*curve(0,t));
  if(motion.w==1.)size*=1.+motion.y*.54*cos(phase);
  if(motion.w==6.)size*=1.+motion.y*.46*sin(phase);
  if(motion.w==7.)size*=1.-motion.y*.65*(.5-.5*cos(phase));
  size*=1.+music.x*.20+music.w*.19;
  float disturbance=sin(t*8.+strandId*5.1+sin(phase)*motion.y*(.48+variation.y))*fiberNoise*.00076;
  if(fiberPath<.5){
    float bottom=pow(1.-sat(t),2.2)*1.24;
    float top=pow(sat(t),3.5)*.91;
    vec2 crossSection=vec2(bottom+.035,-bottom*.15+top);
    float lateral=offset*(.84+.16*cos(twist))+.05*front;
    main+=crossSection*(lateral*size*1.46)+normal*disturbance;
  }else main+=normal*(across*size+disturbance);
  if(motion.w==4.)main.y+=sin(t*6.-phase)*motion.y*.14;
  main.x+=front*fiberDepth*.0008*sin(t*3.14159);
  return vec3(main,mix(1.,.73+.45*front,fiberDepth*.01));
}
void main(){
  int i=gl_InstanceID;
  float strandId=float(i)/max(1.,fiberCount-1.);
  float offset=strandId*2.-1.;
  float t=float(gl_VertexID/2)/float(segments);
  vec3 center=strand(t,strandId,offset);
  vec2 at=toCanvas(center.xy);
  vec2 direction=(toCanvas(strand(t+.001,strandId,offset).xy)-toCanvas(strand(t-.001,strandId,offset).xy))*resolution;
  vec2 normal=normalize(vec2(-direction.y,direction.x)+vec2(.00001));
  float unit=min(resolution.x/1920.,resolution.y/1080.);
  float noise=randomAt(i+197);
  pixelRadius=max(.31,unit*fiberWidth*transformData.x*(.63+.39*noise)*center.z*.74);
  float radius=pixelRadius*(2.9+glow.x*(2.8+glow.y*1.3)+fiberTrail*.009)+1.4;
  lateral=gl_VertexID%2==0?-radius:radius;
  vec2 screen=at+normal*lateral/resolution;
  gl_Position=vec4(screen.x*2.-1.,1.-2.*screen.y,0.,1.);
  float shifted=2.*sin(.5*(t*TAU-motion.x*fiberEnergySpeed));
  float band=gauss(shifted/(.09+fiberEnergyLength*.011));
  float tail=gauss(shifted/(.17+fiberEnergyLength*.012+fiberTrail*.013));
  float fade=smoothstep(0.,.01+fiberFadeStart*.009,t)*smoothstep(0.,.01+fiberFadeEnd*.009,1.-t);
  float randomOpacity=mix(1.,.34+.66*noise,fiberOpacityNoise*.01);
  float power=.94+.69*band+.25*tail+motion.z+music.w*.46+music.z*.26;
  if(motion.w==5.)power+=band*motion.y*.75;
  energy=fade*(.46+curve(4,t))*power*randomOpacity*center.z;
  ink=palette(center.xy,mix(strandId,t,fiberPathColor*.01),center.z*.64,energy);
}
`
export const fiberFragment=header+`
in float lateral, pixelRadius, energy;
in vec4 ink;
out vec4 result;
void main(){
  float d=abs(lateral);
  float core=(1.-smoothstep(max(0.,pixelRadius-.62),pixelRadius+.68,d))*energy;
  float halo=energy*glow.x*(.42*gauss(d/(pixelRadius*(2.0+glow.y)+.52))+.20*gauss(d/(pixelRadius*(4.0+glow.z)+.75)));
  result=glowInk(ink.rgb,core,halo,ink.a);
}
`
