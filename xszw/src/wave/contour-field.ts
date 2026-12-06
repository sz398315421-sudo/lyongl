import { shaderHeader } from './advanced-shaders'

export const contourFragment=shaderHeader('ContourField')+`
in vec2 uv;
out vec4 result;
float hills(vec2 p,vec2 origin,float range){
  float value=0.;
  int count=int(contourType==0.?1.:contourPeaks);
  for(int i=0;i<8;i++){
    if(i>=count)break;
    vec2 offset=i==0?vec2(0.):(vec2(randomAt(i+503),randomAt(i+1153))-.5)*vec2(1.48,1.17);
    if(motion.w==4.)offset+=motion.y*.16*vec2(sin(motion.x+float(i)),cos(motion.x-float(i)));
    if(motion.w==7.)offset*=1.-motion.y*.72*(.5-.5*cos(motion.x));
    vec2 q=p-origin-offset;
    float localRange=range*(.61+.71*randomAt(i+713));
    float signedHeight=i==0?1.:mix(-.86,.98,randomAt(i+992))*(i%2==0?1.:-1.);
    value+=exp(-dot(q,q)/(localRange*localRange))*signedHeight;
  }
  return value;
}
float terrainNoise(vec2 p){
  float amplitude=.52, value=0.;
  p*=contourNoiseScale;
  for(int i=0;i<5;i++){
    if(i>=int(contourOctaves))break;
    value+=(noise2(p)-.49)*amplitude;
    float roughness=mix(.69,.37,contourSmooth*.01);
    amplitude*=roughness;
    p=rotate(p,1.13)*2.01+vec2(12.2,3.6);
  }
  return value;
}
void main(){
  vec2 p=toField(vec2(uv.x,1.-uv.y));
  vec2 origin=vec2(contourX,contourY)*.01;
  vec2 q=p*vec2(100./contourStretch,1.);
  origin.x*=100./contourStretch;
  float phase=motion.x;
  float warp=contourWarp*.01;
  vec2 drift=vec2(sin(phase),cos(phase)-1.)*motion.y*(.14+.15*variation.x);
  if(motion.w==2.)q+=drift*vec2(.87,.5);
  float complexity=variation.y;
  q+=vec2(sin(q.y*7.7+q.x*2.5-drift.x),sin(q.x*8.4-q.y*3.3-drift.y))*.109*warp;
  q+=vec2(noise2(q*3.8+vec2(4.1,9.8))-.5,noise2(q*3.7+vec2(7.0,2.7))-.5)*warp*.13;
  float range=contourRange*.0094*(1.+music.x*.33);
  float mountain=hills(q,origin,range)*contourHeight*.01;
  float n=terrainNoise(q+(motion.w==8.?drift*(1.6+complexity):vec2(0.)));
  float r=length((q-origin)*vec2(1.17,1.));
  float phaseWave=motion.w==3.?phase:0.;
  float h=mountain;
  if(contourType==2.)h=.75*sin(q.y*8.3+q.x*3.1)+.62*mountain;
  if(contourType==3.)h=cos(r*20.-phaseWave)*exp(-r*1.9)*.65+.3*mountain;
  if(contourType==4.)h=mountain*.73+.52*sin(q.x*7.0-q.y*7.6+.83*sin(q.y*4.9))+.32*cos(q.x*4.0+q.y*8.5);
  if(contourType==5.)h=1.91*n+.48*mountain;
  if(contourType==6.)h=(curve(0,q.x)-.5)*1.84+.44*mountain+.20*cos(q.y*9.2);
  if(motion.w==3.&&contourType!=3.)h+=sin(r*21.-phase)*exp(-r*1.6)*motion.y*.27;
  h+=(curve(0,sat(p.x))-.5)*.42+n*contourNoise*.022;
  h=.58+h*contourAmp*.0059;
  if(motion.w==1.)h+=(h-.48)*cos(phase)*motion.y*.29;
  h+=(curve(5,sat(h))-.5)*.28;
  float count=contourCount*100./contourInterval*100./contourSpacing;
  float levels=h*count;
  float stepWidth=max(fwidth(levels),.0001);
  float dist=abs(fract(levels+.5)-.5)/stepWidth;
  float isMajor=1.-step(.5,mod(floor(levels+.5),contourMajor));
  float pixel=min(resolution.x/1920.,resolution.y/1080.);
  float width=mix(contourWidth,contourMajorWidth,isMajor)*(.36+.29*pixel)*transformData.x;
  float aliasFade=1.-smoothstep(.54,1.55,stepWidth);
  float nearEdge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
  float fade=contourEdge>0.?smoothstep(-.018,.014+contourEdge*.003,nearEdge):1.;
  float dash=sin((q.x+q.y*.73)*57.+floor(levels+.5)*1.12);
  fade*=mix(1.,smoothstep(-.24,-.07,dash),contourDash*.01);
  float local=curve(4,sat(p.x));
  float power=.23+.44*local+.12*isMajor;
  float diagonal=gauss((q.y+q.x*.57-.83+.15*sin(q.x*6.8))/.174);
  float pools=gauss((q.x-.80)/.27)*gauss((q.y-.25)/.19)+gauss((q.x-.28)/.23)*gauss((q.y-.78)/.25);
  power*=.60+.46*sin(h*18.+1.4)+diagonal*.84+pools*.57+music.w*.42+motion.z;
  power*=.49+.87*diagonal+.65*pools;
  float softness=quality==2?.78:quality==1?.64:.52;
  float line=(1.-smoothstep(max(0.,width-softness),width+softness,dist))*power*fade*aliasFade;
  float nearGlow=gauss(dist/(2.0+glow.y*55.))*power*fade*aliasFade*.55;
  float wideGlow=gauss(dist/(4.0+glow.z*65.))*power*fade*aliasFade*.30*(diagonal+.24);
  vec4 ink=palette(p,clamp(p.x,0.,1.),mix(p.x,sat(h),contourHeightColor*.01),sat(power));
  vec3 color=mix(mix(edgeColor,ink.rgb,.84),coreColor,sat(power*.81+isMajor*.15)*tone.w)*line;
  color+=haloColor*(nearGlow+wideGlow)*glow.x;
  color+=ink.rgb*(.035+.12*sat(h))*.88*contourFill*fade;
  result=emit(color,ink.a);
}
`
