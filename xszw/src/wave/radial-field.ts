import { shaderHeader } from './advanced-shaders'

export const radialFragment=shaderHeader('RadialField')+`
in vec2 uv;
out vec4 result;
vec3 rays(vec2 p,vec2 center,int centerIndex){
  float aspect=resolution.x/resolution.y;
  vec2 q=(p-center)*vec2(aspect,100./radialEllipse);
  float r=length(q);
  float t=motion.x;
  float bend=radialBend*.01+(radialStroke==1.? .26:0.);
  float twist=radialSpiral*.01+(radialType==3.? .46:0.);
  float curveBend=curve(2,sat(r))-.5;
  float warp=r*((.95+curveBend)*(bend*r*.79+twist*1.65)+curveBend*.74);
  float orientation=radialAngle*DEG+(motion.w==4.?sin(t)*motion.y*1.2:0.);
  float span=radialSpan*DEG;
  if(radialType==1.)span=min(span,2.65);
  if(radialType==2.)span=min(span,1.80);
  float count=radialCount;
  float theta=atan(q.y,q.x)-warp-orientation;
  float centered=mod(theta+TAU+3.14159265,TAU)-3.14159265;
  float stepAngle=span/count;
  float angle01=sat(centered/span+.5);
  float distribution=(curve(5,angle01)-.5)*.12*sin(angle01*3.14159265)*span;
  float index=(centered+distribution)/stepAngle+count*.5;
  float hole=radialHole*.006;
  float rayLength=radialLength*.014;
  float aa=1.0/(resolution.y*transformData.x);
  float light=0.,softGlow=0.;
  for(int neighbor=-1;neighbor<=1;neighbor++){
    float cell=floor(index)+float(neighbor);
    if(span<TAU-.003&&(cell<0.||cell>=count))continue;
    int id=int(mod(cell,count))+centerIndex*391;
    float random=randomAt(id);
    float jitter=(random-.5)*radialJitter*.0089;
    float nearAngle=(cell+.5+jitter-index)*stepAngle;
    float distance=abs(sin(nearAngle))*r;
    float depth=radialPerspective*.01;
    float width=max(.00032,radialWidth/1550.*mix(.71,1.48,random)*(1.+r*depth*.44));
    float outer=hole+rayLength*mix(1.,.29+randomAt(id+487)*.86,radialLengthNoise*.01)*(.47+curve(0,float(id%int(count))/count));
    float tunnel=radialType==5.?(.15+random*.62):0.;
    float streak=pow(randomAt(id+669),4.)*radialLengthNoise*.0054;
    float start=hole+mix(.002,outer*.73,max(streak,randomAt(id+807)*tunnel));
    float fade=smoothstep(start-aa,start+.004+radialFadeIn*.0014,r)*(1.-smoothstep(outer*(1.-radialFadeOut*.0051),outer+aa,r));
    float burst=sin(r*(9.+variation.y*6.)-t+random*.38);
    if(motion.w==7.)burst=sin(r*12.+t+random*.38);
    if(motion.w==3.)burst=sin(log(.26+r)*13.-t+random*.6);
    if(motion.w==5.)burst=pow(.5+.5*burst,6.)*2.-1.;
    if(motion.w==1.)burst=cos(t);
    float path=.43+.85*curve(4,sat(r/max(.03,rayLength)));
    float segment=(.49+.51*smoothstep(-.24,.17,sin(r*(radialType==5.?31.:46.)-t*.0+random*8.)));
    if(radialStroke==2.)fade*=segment;
    else if(radialStroke==3.)fade*=.39+.61*pow(.5+.5*sin(r*18.-t+random*7.),4.);
    float energy=fade*path*(.26+.88*pow(randomAt(id+1367),1.65))*(1.+motion.z+burst*motion.y*(.55+.50*variation.x)+music.w*.65+music.z*.23);
    float smoothing=quality==2?1.13:quality==0?.78:1.;
    float core=1.-smoothstep(max(0.,width-aa*.58*smoothing),width+aa*.72*smoothing,distance);
    light+=core*energy;
    softGlow+=energy*(.35*gauss(distance/(width*3.6+aa))+ .13*gauss(distance/(width*(7.+glow.y*32.)+aa)));
  }
  float centerLight=radialCore*.01*gauss((r-hole*.65)/(.0045+radialHalo*.00028))*(1.+motion.z+music.w*.52);
  float mist=gauss(r/(.02+radialHalo*.0062))*radialCore*.0014;
  return vec3(clamp(light,0.,1.4),softGlow+mist,centerLight);
}
void main(){
  vec2 p=toField(vec2(uv.x,1.-uv.y));
  vec3 light=vec3(0.);
  int count=int(max(radialCenters,radialType==4.?2.:1.));
  vec2 middle=vec2(radialX,radialY)*.01;
  for(int i=0;i<5;i++){
    if(i>=count)break;
    vec2 shift=i==0?vec2(0.):(vec2(randomAt(i+831),randomAt(i+617))-.5)*vec2(1.15,.91);
    light+=rays(p,middle+shift,i)*(i==0?1.:.62);
  }
  float r=length((p-middle)*vec2(resolution.x/resolution.y,1.));
  vec4 ink=palette(p,r*.91,sat(r),sat(light.x+light.z*.66));
  vec3 tint=mix(mix(edgeColor,ink.rgb,.80),coreColor,sat(light.x*.61+light.z*.52)*tone.w);
  result=emit(tint*(light.x+light.z)+haloColor*light.y*glow.x,ink.a);
}
`
