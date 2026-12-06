import { quadCorners, shaderHeader } from './advanced-shaders'

const header=shaderHeader('ParticleSurface')
export const particleVertex=header+quadCorners+`
uniform ivec2 samples;
uniform int primitive;
out vec2 shapePosition;
out vec4 ink;
out float energy, radius, segmentLength, spriteExtent;

vec3 node(ivec2 grid){
  vec2 uv=vec2(grid)/vec2(samples-ivec2(1));
  int index=grid.x+grid.y*337;
  float depth=curve(1,uv.y)-.5;
  vec2 spill=(vec2(randomAt(index+2413),randomAt(index+7071))-.5)*surfaceScatter*.008/vec2(samples);
  uv+=spill;
  uv.x+=(curve(5,uv.x)-.5)*.26*sin(uv.x*3.14159);
  float x=uv.x*2.-1., z=uv.y;
  float t=motion.x;
  float amount=motion.y;
  float phase=surfacePhase*DEG+t*(motion.w==3.?1.:0.)+sin(t)*motion.y*variation.x;
  float waveX=x*surfaceFreqX*3.14159;
  float waveZ=z*surfaceFreqZ*TAU;
  float distance=length(vec2(x*.87,(z-.52)*1.57));
  float sea=.57*sin(waveX*.68+waveZ*.56+phase)+.34*sin(waveX*1.18-waveZ*.91+.78-phase)+.17*cos(waveZ*1.33+phase*.0);
  float terrain=1.56*noise2(vec2(x,z)*surfaceNoiseScale+vec2(sin(t),cos(t))*amount*(.31+variation.y*.45))-.79;
  float peak=gauss(length(vec2(x+.3,z-.38)*vec2(2.1,4.))*1.2)*1.4+
             gauss(length(vec2(x-.38,z-.67)*vec2(2.8,4.4)))*1.03-.44;
  float ripple=cos(distance*surfaceFreqZ*12.-phase-t*(motion.w==3.?0.:1.))*exp(-distance*1.06);
  float h=sea;
  if(surfaceType<.5)h=0.;
  else if(surfaceType<1.5)h=mix(sea,terrain,.16);
  else if(surfaceType<2.5)h=peak*.86+terrain*.49;
  else if(surfaceType<3.5)h=ripple;
  else if(surfaceType<4.5)h=gauss((distance-.59)*6.)*.7+ripple*.37;
  else if(surfaceType<5.5)h=terrain;
  else h=(curve(0,uv.x)-.5)*2.+sin(waveZ+phase)*.32;
  if(surfaceType>.5)h+=terrain*surfaceNoise*.006;
  h=mix(sign(h)*pow(abs(h),1.8),h,surfaceSmooth*.01);
  h*=1.+.24*music.x;
  if(motion.w==1.)h*=1.+.67*amount*sin(t);
  else if(motion.w==2.)h+=amount*.43*sin(waveX*.72+waveZ*.46-t);
  else if(motion.w==3.)h+=amount*.56*cos(distance*surfaceFreqZ*9.-t)*exp(-distance);
  else if(motion.w==4.)h+=amount*(.61*terrain+.23*cos(waveX*.8+waveZ*.33+t));
  h+=(curve(0,uv.x)-.5)*.82;
  h*=surfaceAmp*.01;
  float yaw=surfaceYaw*DEG+(motion.w==6.?amount*.62*sin(t):0.);
  float contraction=motion.w==7.?1.-.38*amount*(.5-.5*cos(t)):1.;
  float burst=motion.w==8.?amount*(.5-.5*cos(t)):0.;
  vec2 ground=rotate(vec2(x*surfaceWidth*.0067,(z-.5)*surfaceDepth*.0091)*contraction,yaw);
  ground.x+=(randomAt(index+811)-.5)*burst*.11;
  float localZ=ground.y+.5;
  float perspective=mix(1.,.51+max(-.18,localZ)*.98,surfacePerspective*.01);
  float pitch=sin(surfacePitch*DEG);
  float spacing=surfaceSpacing*.01;
  vec2 at=vec2(.5+ground.x*perspective*spacing,
      .642+(localZ-.5)*(.23+pitch*.94)*spacing-h*(.25+.13*perspective)+depth*.29);
  return vec3(at,sat(.10+.82*localZ+h*.22));
}
void main(){
  int nu=samples.x;
  int total=nu*samples.y;
  int index=primitive==0?gl_VertexID:gl_InstanceID%total;
  ivec2 coord=ivec2(index%nu,index/nu);
  ivec2 offset=gl_InstanceID>=total?ivec2(0,1):ivec2(1,0);
  vec3 a=node(coord),b=a;
  if(primitive==1)b=node(min(coord+offset,samples-ivec2(1)));
  vec2 start=toCanvas(a.xy)*resolution,end=toCanvas(b.xy)*resolution;
  vec2 line=end-start;
  segmentLength=length(line);
  vec2 along=segmentLength>.001?line/segmentLength:vec2(1.,0.);
  float unit=min(resolution.x/1920.,resolution.y/1080.);
  float fade=mix(1.,.13+.87*pow(a.z,1.24),surfaceFade*.01);
  float randomSize=mix(1.,.54+randomAt(index+571)*.96,surfaceSizeNoise*.01);
  radius=max(.40,surfaceSize*unit*(.28+.83*a.z)*randomSize*transformData.x);
  float y=vec2(coord).y/float(samples.y-1);
  float u=vec2(coord).x/float(nu-1);
  float colorIndex=mix(.29+.68*a.z,a.z,surfaceHeightColor*.01);
  colorIndex=sat(colorIndex+(curve(4,u)-.5)*.85);
  ink=palette(a.xy,colorIndex,a.z,u);
  energy=(.66+.44*fade)*fade*(.86+.23*randomAt(index+83))*(1.+music.w*.45+motion.z);
  if(motion.w==8.)energy*=1.-smoothstep(.18,.90,randomAt(index+907))*(.5-.5*cos(motion.x))*motion.y*.95;
  float extent=radius*(2.8+glow.x*.95)+1.5;
  if(primitive==1){
    radius=max(.38,unit*.55);
    extent=radius+1.35;
    energy*=surfaceGridAlpha*.0046;
  }
  spriteExtent=extent;
  if(primitive==0){
    vec2 screen=start/resolution;
    shapePosition=vec2(0.);
    gl_PointSize=extent*2.;
    gl_Position=vec4(screen.x*2.-1.,1.-screen.y*2.,0.,1.);
    return;
  }
  vec2 local=(corner()*2.-1.)*vec2(extent);
  local.x+=corner().x*segmentLength;
  shapePosition=local;
  vec2 screen=(start+along*local.x+vec2(-along.y,along.x)*local.y)/resolution;
  gl_Position=vec4(screen.x*2.-1.,1.-screen.y*2.,0.,1.);
}
`
export const particleFragment=header+`
uniform int primitive;
in vec2 shapePosition;
in vec4 ink;
in float energy, radius, segmentLength, spriteExtent;
out vec4 result;
void main(){
  vec2 local=primitive==0?(gl_PointCoord*2.-1.)*spriteExtent:
    shapePosition-vec2(clamp(shapePosition.x,0.,segmentLength),0.);
  float d=length(local);
  if(primitive==0){
    if(surfaceShape>2.5)d=length(local*vec2(.45,1.38));
    else if(surfaceShape>1.5)d=(abs(local.x)+abs(local.y))*.81;
    else if(surfaceShape>.5)d=max(abs(local.x),abs(local.y));
  }
  float core=(1.-smoothstep(max(0.,radius-.65),radius+.67,d))*energy;
  float halo=primitive==0?glow.x*energy*.45*gauss(d/(radius*(1.45+glow.y)+.25)):0.;
  if(primitive==0&&quality>0)halo+=glow.x*energy*(quality==2?.12:.065)*gauss(d/(radius*(2.1+glow.z)+.25));
  result=glowInk(ink.rgb,core,halo,ink.a);
}
`
