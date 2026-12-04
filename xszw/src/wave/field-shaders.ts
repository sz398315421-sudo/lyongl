const utilities = `
uniform float settings[20];
uniform vec4 geometry, tone, glow, movement;
uniform vec2 flips, resolution;
uniform float spin, phase;
uniform uint seed;
uniform vec3 coreColor, bodyColor, edgeColor, haloColor;
uniform sampler2D curves;
uniform vec4 colors[8];
uniform float stops[8];
uniform int stopCount, mapping;

const float tau=6.28318530718;

float gauss(float x) { return exp(-x*x); }
float peak(vec2 point) { return exp(-dot(point,point)); }
float maximum(vec3 color){ return max(color.r,max(color.g,color.b)); }
uint scramble(uint value){
  value ^= value >> 16;
  value *= 0x7feb352du;
  value ^= value >> 15;
  value *= 0x846ca68bu;
  return value ^ (value >> 16);
}
float randomAt(int index){
  return float(scramble(uint(index)^seed)>>8)/16777216.0;
}
float noise(vec2 point){
  ivec2 cell=ivec2(floor(point));
  vec2 fraction=fract(point);
  fraction=fraction*fraction*(3.0-2.0*fraction);
  int a=cell.x+cell.y*1559;
  return mix(mix(randomAt(a),randomAt(a+1),fraction.x),
             mix(randomAt(a+1559),randomAt(a+1560),fraction.x),fraction.y);
}
vec2 rotate(vec2 point,float angle){
  float c=cos(angle), s=sin(angle);
  return vec2(c*point.x-s*point.y,s*point.x+c*point.y);
}
vec2 transform(vec2 point){
  float aspect=resolution.x/resolution.y;
  point=(point-0.5)*flips*geometry.x;
  point.x*=aspect;
  point=rotate(point,spin);
  point.x/=aspect;
  return point+geometry.yz+0.5;
}
vec2 untransform(vec2 point){
  float aspect=resolution.x/resolution.y;
  point-=geometry.yz+0.5;
  point.x*=aspect;
  point=rotate(point,-spin);
  point.x/=aspect;
  return point*flips/max(0.01,geometry.x)+0.5;
}
vec4 sampleStops(float position){
  vec4 color=colors[0];
  for(int i=1;i<8;i++){
    if(i>=stopCount)break;
    if(position<=stops[i])return mix(color,colors[i],clamp((position-stops[i-1])/max(0.00001,stops[i]-stops[i-1]),0.0,1.0));
    color=colors[i];
  }
  return color;
}
vec4 pigment(vec2 point,float value,float height,float along){
  float pos=mapping==1?1.0-point.y:mapping==2?length(point-0.5)*1.4142:mapping==3?height:mapping==4?value:along;
  return sampleStops(clamp(pos,0.0,1.0));
}
vec4 emission(vec3 light,float opacity){
  light=pow(max(light,vec3(0.0)),vec3(tone.z))*tone.y;
  float peakLight=maximum(light);
  light/=max(1.0,peakLight);
  float gain=clamp(tone.x*opacity*movement.w,0.0,1.0);
  return vec4(light*gain,clamp(peakLight,0.0,1.0)*gain);
}
vec2 profile(float x) {
  vec4 bytes=texture(curves,vec2((clamp(x,0.0,1.0)*255.0+.5)/256.0,.5));
  return (bytes.rb*256.0+bytes.ga)/257.0;
}
`

export const fieldFragment=`#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 result;
uniform int mode;
uniform vec4 lights[5];
uniform vec4 lightTints[5];
${utilities}

vec4 solar(vec2 point){
  float centerX=settings[0]*.01+movement.x*.62;
  float centerY=settings[1]*.01+movement.y*.12;
  float radius=max(.022,settings[2]*.01*(1.0+movement.y*.64));
  float intensity=settings[3]*.01;
  float count=settings[4], width=settings[5]/1920.0;
  float bend=settings[6]*.01*(settings[7]*2.0-1.0);
  float attraction=settings[8]*.01, falloff=settings[9]*.01;
  float randomAmount=settings[10]*.01, halfLength=settings[11]*.005;
  float dx=point.x-centerX;
  float curve=profile(point.x).x;
  float curveOffset=curve-.7;
  float dy=point.y-centerY+curveOffset*.48;
  halfLength*=clamp(1.0+curveOffset*.84,.34,1.28);
  float gather=gauss(dx/(radius*1.32));
  float bendShape=1.95*dy*dy-.45*dy-.18+sin(dy*4.8+dx*9.0+phase)*.075+sin(dy*12.0-phase)*movement.y*.16;
  float warped=point.x+gather*(bend*bendShape*.19+dx*attraction*.47+movement.y*dy*.18);
  warped+=sin(point.x*10.0+point.y*3.2+phase*.0)*bend*.008;
  float grid=warped*count;
  int id=int(floor(grid));
  float random=randomAt(id), neighbor=randomAt(id+887);
  float wobble=sin(point.y*4.4+neighbor*tau)*bend*randomAmount*.15;
  float distance=abs(fract(grid)-.5+(random-.5)*randomAmount*.5+wobble)/count;
  float pixel=max(.45*fwidth(warped),.00008);
  float weight=width*mix(1.0,.57+neighbor*.93,randomAmount)*(1.0+gather*.88);
  float beam=gauss(distance/max(pixel,weight*.68));
  float nearWidth=min(.48/count,max(pixel,weight*(2.6+glow.y*30.0)));
  float nearGlow=gauss(distance/nearWidth);
  float wideGlow=gauss(distance/min(.70/count,weight*(5.6+glow.z*44.0)));
  float longitudinal=1.0-smoothstep(halfLength*.73,halfLength+pixel,abs(dy));
  float side=gauss(dx/max(.027,falloff)) * smoothstep(-.10,.15,point.x);
  float envelope=mix(.42,1.23,curve);
  float hotspot=gauss((dx+dy*dy*.048+dy*.026)/radius);
  float concentration=hotspot*(.45+.74*gauss((dy+.03)/.47))*envelope*intensity;
  concentration*=.88+.18*gauss((dy+(random-.5)*.34)/.26);
  float gain=(.10+concentration*1.15)*side*longitudinal*(1.0+movement.z+.38*movement.x*sin(dy*19.0-phase));
  gain*=mix(1.0,.35+random*.93,randomAmount);
  float signal=clamp(concentration*.94+beam*.12,0.0,1.0);
  vec4 ink=pigment(point,signal,clamp(longitudinal,0.0,1.0),point.x);
  vec3 hot=mix(mix(edgeColor,bodyColor,clamp(concentration*1.68,0.0,1.0)),coreColor,smoothstep(.37,1.04,concentration)*.86);
  vec3 color=(mix(hot,ink.rgb,.23)*beam*tone.w*1.29+
      (mix(bodyColor,coreColor,smoothstep(.54,1.12,concentration)*.46)*nearGlow*.84+haloColor*wideGlow*.29)*glow.x)*gain;
  color+=mix(haloColor,bodyColor,.55)*gauss((dx+.012)/max(.035,radius*.72))*side*longitudinal*gauss(dy/.53)*glow.x*.23;
  return emission(color,ink.a);
}

vec2 ambientSource(vec2 point,vec4 light,float kind,float smoothness,float falloff){
  vec2 offset=point-light.xy;
  offset=rotate(offset,settings[8]*.01745329252*.66);
  vec2 spread=vec2(settings[3],settings[4])*.01;
  if(kind<.5)spread.x=spread.y/max(.5,resolution.x/resolution.y);
  if(kind>1.5)spread*=vec2(1.66,.56);
  spread*=1.0+movement.y*.56;
  vec2 q=offset/max(spread,vec2(.03));
  float broad=pow(peak(q),mix(.57,1.65,falloff));
  float bloom=peak(q*mix(.79,.63,smoothness)/(1.0+glow.z*3.0+glow.y*2.0));
  return vec2(broad,bloom)*light.z;
}

vec4 ambient(vec2 point){
  float smoothness=settings[9]*.01, fall=settings[7]*.01;
  float grain=settings[10]*.01;
  vec2 p=point+vec2(noise(point*4.1)-.5,noise(point*3.8+8.1)-.5)*grain*.22;
  float brightness=0.0, diffuse=0.0, tintWeight=0.0;
  vec3 tint=vec3(0.0);
  for(int i=0;i<5;i++){
    if(i>=int(settings[0]))break;
    vec4 light=lights[i];
    light.xy+=movement.xy*vec2(.45+.11*float(i),.21);
    vec2 energy=ambientSource(p,light,settings[5],smoothness,fall);
    brightness+=energy.x;
    diffuse+=energy.y;
    float weight=energy.x*lightTints[i].a;
    tint+=lightTints[i].rgb*weight;
    tintWeight+=weight;
  }
  float strength=settings[6]*.01*(1.0+movement.z);
  brightness=brightness*strength;
  diffuse*=strength;
  float direction=rotate(point-vec2(settings[1],settings[2])*.01,settings[8]*.01745329252).y;
  float value=clamp(pow(max(0.0,brightness)*.89,.63)+direction*.18,0.0,1.0);
  vec4 ink=pigment(point,value,clamp(diffuse,0.0,1.0),point.x);
  vec3 color=mix(ink.rgb,bodyColor,.07)*min(1.04,pow(max(0.0,brightness),.81));
  float white=smoothstep(.59,1.28,brightness);
  color=mix(color,coreColor*min(1.0,brightness)*tone.w,white*.87);
  color+=mix(edgeColor,haloColor,.73)*diffuse*glow.x*.42;
  if(tintWeight>0.0)color=mix(color,tint/tintWeight*clamp(brightness*1.28,0.0,1.0),clamp(tintWeight,0.0,.86));
  float dither=(randomAt(int(gl_FragCoord.x)+4099*int(gl_FragCoord.y))-.5)*.006;
  color+=dither*smoothstep(.004,.20,brightness);
  return emission(color,ink.a);
}

vec3 glassBackground(vec2 p){
  vec2 origin=vec2(settings[10],settings[11])*.01+movement.xy*vec2(1.05,.38);
  float size=settings[12]*.01;
  vec2 q=p-origin;
  vec2 band=rotate(q,.86+movement.y*.36);
  float sweep=peak(band/vec2(size*.98,.075+size*.15));
  float top=peak((p-vec2(.16+movement.x*.3,-.13))/vec2(size*.9,.24));
  float lower=peak((p-vec2(.47+movement.x*.4,1.07))/vec2(size,.40));
  float energy=sweep*.97+top*.9+lower*.34;
  vec4 ink=pigment(p,clamp(energy,0.0,1.0),sweep,p.x);
  vec3 color=mix(bodyColor,ink.rgb,.70)*ink.a*(sweep*.77+lower*.20);
  color+=coreColor*(top*.91+pow(sweep,4.0)*.31)*tone.w;
  color+=edgeColor*(sweep*.13+lower*.45+.048);
  color+=haloColor*peak(band/vec2(size+glow.z,.10+size*.18+glow.y))*glow.x*.16;
  return color*(1.0+movement.z);
}
vec4 optical(vec2 point){
  float angle=-settings[13]*.01745329252;
  vec2 lens=rotate(point-.5,angle);
  float count=settings[0];
  float grid=lens.x*count+.5+movement.y*.61;
  float cell=fract(grid)-.5;
  float support=max(.10,settings[1]*.005*(1.0-settings[2]*.01));
  float fraction=cell/support;
  // Measure pixel width before wrapping so it stays stable across cell seams.
  float pixelWidth=fwidth(grid)/support;
  float surface=1.0-smoothstep(.87,1.0+pixelWidth*.34,abs(fraction));
  float roundedness=settings[3]*.01;
  float roundness=pow(max(0.0,1.0-fraction*fraction),mix(.22,.86,roundedness));
  float shift=clamp(fraction,-1.0,1.0)*(.67+.33*roundness);
  float azimuth=settings[5]*.01745329252+movement.y*.52;
  vec2 refractDir=rotate(vec2(cos(azimuth),sin(azimuth)),-angle);
  vec2 bend=refractDir*shift*settings[4]*.00127*surface;
  vec3 back=glassBackground(point+bend);
  float dispersion=settings[14]*.01;
  if(dispersion>0.0){
    back.r=glassBackground(point+bend*(1.0+dispersion*.68)).r;
    back.b=glassBackground(point+bend*(1.0-dispersion*.68)).b;
  }
  float soft=settings[9]*.01;
  float rim=gauss((fraction+.89)/(.045+soft*.10+pixelWidth*.46));
  float gloss=gauss((fraction+.47)/(.21+soft*.35));
  float shadow=pow(clamp(fraction*.49+.53,0.0,1.0),.72)*settings[7]*.01;
  float glass=settings[8]*.01*surface;
  vec3 refracted=back*(.54+roundness*.30-shadow*.64);
  vec3 face=bodyColor*(.011+gloss*.068)*glow.x;
  face+=mix(bodyColor,coreColor,clamp(maximum(back)*1.34,0.0,.92))*(rim*.24+gloss*.09)*(settings[6]*.01);
  vec3 color=mix(back*.54,refracted+face,glass);
  return emission(color,1.0);
}

vec4 horizon(vec2 point){
  float count=settings[3];
  float x=point.x;
  vec2 outline=profile(x);
  float base=settings[0]*.01+(outline.y-.5)*.53+settings[1]*.0018*(4.0*(x-.5)*(x-.5)-.49);
  float dy=base-point.y;
  float direction=settings[2];
  float distanceY=direction<.5?dy:direction<1.5?-dy:abs(dy);
  float side=direction>1.5?1.0:smoothstep(-.006,.005,distanceY);
  float focus=settings[12]*.01+movement.x;
  float clusters=.32+gauss((x-focus)/.147)*.56+gauss((x-(focus+.26))/.21)*.18;
  float column=x*count;
  int id=int(floor(column));
  float random=randomAt(id), randomLight=randomAt(id+11612);
  float sampleX=(float(id)+.5)/count;
  float envelope=profile(sampleX).x;
  float directionGain=direction>1.5?.73:1.0;
  float minHeight=min(settings[5],settings[4])*.01;
  float maxHeight=settings[4]*.01;
  float rise=1.0+.93*movement.y*sin(phase+sampleX*16.3+random*1.0)+movement.z*.3;
  float yJitter=mix(1.0,.17+.90*pow(random,1.30),settings[6]*.01);
  float height=mix(minHeight,maxHeight,envelope*yJitter)*rise*directionGain;
  float tail=exp(-max(distanceY,0.0)/max(.007,height*.30));
  tail*=1.0-smoothstep(height*.38,height+.003,distanceY);
  float coordinate=abs(fract(column)-.5+(random-.5)*.44);
  float aa=fwidth(column)*.41;
  float width=mix(.069,.19,randomLight)+aa;
  float line=gauss(coordinate/width);
  float thin=line*(.13+gauss(coordinate/(width*.57))*.57)+gauss(coordinate/(width*2.40))*.14*glow.x;
  float brightness=mix(.6,.07+pow(randomLight,2.1)*1.08,settings[7]*.01);
  float source=(.43+clusters*.72)*(1.0+movement.z);
  float root=exp(-abs(dy)/.061);
  float lift=1.0+sin(distanceY*24.0-phase+random*1.8)*abs(movement.y)*.27;
  float columns=thin*tail*brightness*source*side*settings[13]*lift;
  vec4 ink=pigment(point,clamp(columns*1.2+root*.61,0.0,1.0),envelope,x);
  vec3 color=mix(mix(edgeColor,bodyColor,.65),ink.rgb,clamp(tail*.78,0.0,.64))*columns*1.33;
  color+=coreColor*columns*root*.91*tone.w;
  float bandWidth=settings[8]/1080.0;
  float horizonPower=settings[9]*.01*settings[14];
  float band=gauss(dy/max(1.0/resolution.y,bandWidth*.42))*(.54+.46*clusters)*(.66+.34*noise(vec2(x*87.0,3.4)));
  color+=mix(bodyColor,coreColor,clamp(clusters*.82,0.0,.80))*band*horizonPower*source*.72*tone.w;
  color+=bodyColor*gauss(dy/max(.002,bandWidth*3.0+glow.y*.22))*horizonPower*source*.38*glow.x;
  float fog=settings[10]*.01*settings[15];
  float strands=noise(vec2(x*31.0,dy*.7))*.52+.64;
  color+=mix(haloColor,bodyColor,root*.56)*exp(-abs(dy)/(.026+fog*.17+glow.z*.15))*fog*source*strands*.60*glow.x;
  color+=coreColor*gauss(dy/(.018+fog*.025))*fog*pow(max(0.0,clusters),1.5)*.29;
  float towers=gauss((x-focus+.059)/.020)*.76+gauss((x-focus-.014)/.038)+gauss((x-focus-.078)/.017)*.56;
  color+=mix(haloColor,coreColor,root*.58)*towers*exp(-abs(dy)/(.033+fog*.49))*fog*side*glow.x*.85;
  if(settings[16]>.5&&settings[11]>0.0){
    float cells=max(3.0,sqrt(settings[11])*2.5);
    vec2 grid=vec2(x*cells,(point.y+movement.y*.09+sin(phase)*abs(movement.y)*.025)*cells*.69);
    vec2 local=fract(grid);
    ivec2 cell=ivec2(floor(grid));
    int particle=cell.x+cell.y*113;
    vec2 offset=vec2(randomAt(particle+1449),randomAt(particle+5231))*.65+.18;
    float exists=step(.75,randomAt(particle+432));
    float r=length(local-offset);
    float spark=gauss(r/.025)*.52+gauss(r/.081)*.12;
    color+=coreColor*spark*exists*side*exp(-abs(dy)*11.0)*clusters;
  }
  return emission(color,ink.a);
}

void main(){
  vec2 point=untransform(vec2(uv.x,1.0-uv.y));
  if(mode==0)result=solar(point);
  else if(mode==2)result=ambient(point);
  else if(mode==3)result=optical(point);
  else result=horizon(point);
}
`

export const ribbonVertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 texCoord;
out vec2 ribbonUV;
out float volume;
out float facing;
out vec2 canvasPoint;
${utilities}
void main(){
  float u=texCoord.x, v=texCoord.y;
  float rolls=settings[0], amplitude=settings[1]*.01, twist=settings[2]*.01;
  float width=settings[3]*.01, height=settings[4]*.01, direction=settings[5]*.01745329252;
  float depth=settings[8]*.01, perspective=settings[9]*.01, fluid=settings[10]*.01;
  float theta=u*tau*rolls-1.0+.46*movement.y+.13*sin(u*9.0+phase)*movement.x;
  float taper=1.04-.72*u;
  float front=cos(theta+.53);
  float z=front*depth*taper;
  float strand=sin(theta);
  float offset=u*(1.0+.19*perspective*z)+.21*amplitude*taper*sin(theta+.67)+amplitude*(.19*gauss((u-.23)/.20)-.12*gauss((u-.75)/.19));
  float path=(.5-profile(u).y)*.75;
  vec2 hem=vec2(.5+(offset-.5)*width,
      .621+.193*u-amplitude*.263*taper*strand+path
      +sin(u*19.0+phase)*fluid*.030+movement.x*.26);
  hem.y+=z*perspective*.085;
  float length=height*(.51+.64*taper)*(1.0+.44*z*perspective)+movement.y*.08;
  float seedPhase=randomAt(63)*tau;
  vec2 curtain=rotate(vec2(twist*(.031*strand+.145*z)*v*v-.036*taper*sin(theta+.95)*v,-v*max(.025,length)),direction);
  curtain.x+=fluid*sin(u*28.0+phase*2.0+seedPhase)*.035*v*v;
  vec2 point=transform(hem+curtain);
  gl_Position=vec4(point.x*2.0-1.0,1.0-point.y*2.0,0.0,1.0);
  ribbonUV=texCoord;
  volume=z;
  facing=abs(1.0+.21*amplitude*taper*tau*rolls*cos(theta+.67));
  canvasPoint=point;
}
`

export const ribbonFragment=`#version 300 es
precision highp float;
precision highp int;
in vec2 ribbonUV;
in vec2 canvasPoint;
in float volume;
in float facing;
out vec4 result;
${utilities}
void main(){
  float u=ribbonUV.x,v=ribbonUV.y;
  float softness=settings[7]*.01;
  float edge=settings[6]*.01;
  float inside=smoothstep(-(.010+(1.0-edge)*.035),.005,v);
  float height=max(0.0,v);
  float veil=exp(-height*mix(6.6,3.65,softness))*pow(max(0.0,1.0-height),1.45)*inside;
  float trimWidth=mix(.045,.013,edge)+fwidth(v)*.27;
  float rim=gauss(v/trimWidth)*.27;
  veil*=mix(.55,1.0,smoothstep(0.0,.69,facing+.22*(1.0-height)));
  float sheen=gauss((v-.055)/(.074+glow.y*.90))*.28;
  float haze=exp(-height*(3.9-glow.z*11.0))*inside*pow(max(0.0,1.0-height),3.0)*glow.x*.18;
  float light=(1.25-.49*u)*(.91+.40*volume)*(1.0+movement.z);
  light*=.89+.11*sin(u*9.4-.6);
  float endFade=(.71+.29*smoothstep(0.0,.15,u))*(.94+.06*smoothstep(1.0,.84,u));
  vec4 ink=pigment(canvasPoint,clamp(veil,0.0,1.0),height,clamp(u+movement.x*.65,0.0,1.0));
  float weave=.977+.023*sin(canvasPoint.x*485.0+(noise(vec2(u*15.0,v*3.3))-.5)*1.8);
  vec3 color=mix(edgeColor,ink.rgb,.92)*veil*.71;
  color+=mix(ink.rgb,coreColor,.48-volume*.14)*rim*tone.w;
  color+=mix(bodyColor,ink.rgb,.72)*sheen+mix(haloColor,ink.rgb,.71)*haze;
  result=emission(color*light*endFade*weave,ink.a);
}
`
