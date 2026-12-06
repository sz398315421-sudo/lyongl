import { shaderHeader } from './advanced-shaders'

export const liquidFragment=shaderHeader('LiquidField')+`
in vec2 uv;
out vec4 result;

float smoothUnion(float a,float b,float radius){
  float blend=sat(.5+.5*(b-a)/max(.0001,radius));
  return mix(b,a,blend)-radius*blend*(1.-blend);
}
float shapes(vec2 p,float phase,float action){
  float d=20.;
  int count=int(liquidCount);
  float size=liquidSize*.01;
  float viscosity=1.-liquidViscosity*.0082;
  float tension=liquidTension*.01;
  float warp=liquidWarp*.01*(.42+1.16*curve(2,p.x*.57+.5));
  float localProfile=curve(0,p.x*.6+.5)-.5;
  float panning=sin(phase)*viscosity*action*(.64+.74*variation.x);
  float flow=(motion.w==7.?sin(phase)*action*viscosity:0.);
  float fusion=mix(.006,.97,liquidFusion*.01)*(1.+flow*.7);
  float complexity=liquidComplexity*.01;
  for(int i=0;i<7;i++){
    if(i>=count)break;
    float index=float(i);
    float id=index/max(1.,float(count-1));
    float var=randomAt(i+561);
    float lane=(id-.5)*size*.55;
    float signAt=i%2==0?1.:-1.;
    float angle=p.x*liquidFrequency*2.65+id*2.07+.78;
    float height=sin(angle+panning*.82)*(.092+warp*.26);
    height+=signAt*sin(p.x*4.1-id*3.1)*warp*.079*p.x;
    height+=sin(angle*.77+2.1+var+sin(phase)*(.28+.52*variation.y)*action)*warp*complexity*.072;
    height-=localProfile*.34;
    float separate=(motion.w==8.?1.:motion.w==6.?-1.:0.)*panning*.28;
    float width=size*mix(.17,.30,tension)*(1.0+var*.23)*(1.0+(motion.w==1.?panning*.39:0.)+music.x*.23);
    float xExtent=(.75+size*.78)*(1.-tension*.29);
    if(liquidMaterial==1. || liquidMaterial==4.){
      xExtent*=.71+var*.24;
      height*=.69;
      width*=1.28;
    }
    vec2 coord=vec2((p.x-(id-.5)*.39)/xExtent,(p.y-height-lane*(1.+separate))/max(.015,width));
    float span=pow(abs(coord.x),mix(5.8,2.3,tension));
    float bulk=sqrt(coord.y*coord.y+span)-1.;
    d=i==0?bulk:smoothUnion(d,bulk,fusion);
  }
  return d;
}

vec3 environment(vec3 direction,float rough,float size,float phase){
  float face=direction.y+direction.x*.26;
  vec3 base=mix(vec3(.018,.027,.065),vec3(.33,.48,.67),sat((face+.83)*.57));
  float width=.035+rough*.25+size*.11;
  float windowA=gauss((face-.55+sin(phase)*.16)/width);
  float windowB=gauss((face+.46)/(width*1.28))*sat(.53+direction.x*.47);
  float strip=gauss((face-.12+direction.x*.21)/(width*.39+.012));
  vec3 light=vec3(.79,.91,1.)*windowA*1.35+vec3(.98,.67,.36)*windowB*.69;
  if(quality>0)light+=vec3(.66,.75,1.)*strip*.69;
  if(quality>1)light+=vec3(.73,.91,.96)*gauss((face+.69+direction.x*.13)/(width*.33+.008))*.75;
  return base+light;
}
vec3 backdrop(vec2 p,float phase){
  float bright=gauss((p.y-.29+.093*sin(p.x*3.7+phase))/.11);
  float streak=gauss((p.y+.23-.10*sin(p.x*2.7-phase*.0))/.055);
  return edgeColor*.21+bodyColor*(.19+.82*bright)+haloColor*streak*.61;
}
float surfaceHeight(float d,float smoothness,float thickness){
  float power=mix(.30,.72,smoothness);
  return (pow(sat(-d)+.025,power)-pow(.025,power))*(.087+thickness*.17);
}
void main(){
  vec2 point=toField(vec2(uv.x,1.-uv.y));
  float aspect=resolution.x/resolution.y;
  float aspectScale=mix(1.2,aspect,.60);
  float angle=-liquidDirection*DEG;
  vec2 p=rotate((point-vec2(liquidX,liquidY)*.01)*vec2(aspectScale,1.),angle);
  float action=motion.y;
  float phase=motion.x;
  float d=shapes(p,phase,action);
  float aa=max(.006,fwidth(d)*.66);
  float edgeSoft=liquidEdge*.00165;
  float coverage=1.-smoothstep(-aa-edgeSoft,aa+edgeSoft,d);
  float thickness=liquidThickness*.01;
  float smoothness=liquidSmooth*.01;
  float height=surfaceHeight(d,smoothness,thickness);
  float slope=mix(.69,1.25,thickness);
  vec2 gradient=vec2(dFdx(height),dFdy(height))*resolution.y;
  if(coverage<.0005){result=vec4(0.);return;}
  if(quality>0){
    float stepSize=max(.0014,1.0/resolution.y);
    vec2 dx=rotate(vec2(stepSize*aspectScale/aspect,0.),angle);
    vec2 dy=rotate(vec2(0.,-stepSize),angle);
    float hx=surfaceHeight(shapes(p+dx,phase,action),smoothness,thickness);
    float hy=surfaceHeight(shapes(p+dy,phase,action),smoothness,thickness);
    gradient=(vec2(hx,hy)-height)/stepSize;
  }
  vec3 normal=normalize(vec3(-gradient*slope,1.));
  float fresnel=pow(1.-normal.z,2.9);
  vec3 reflection=reflect(vec3(0.,0.,-1.),normal);
  float rough=liquidRough*.01;
  float spec=liquidSpecular*.01;
  float size=liquidHighlight*.01;
  float material=liquidMaterial;
  float lightingPhase=motion.w==2.?phase*0.+sin(phase)*action:0.;
  vec3 lightDirection=normalize(vec3(cos(liquidLightAngle*DEG)*.73,sin(liquidLightAngle*DEG)*.73,1.));
  vec3 light=environment(reflection,rough,size,lightingPhase);
  float highlight=pow(max(0.,dot(reflection,lightDirection)),mix(118.,10.,sat(rough+size*.41)));
  float refractSize=liquidRefraction*.0028*(.67+.62*thickness);
  vec2 bend=normal.xy*refractSize;
  vec3 transmitted=backdrop(p+bend,lightingPhase);
  float dispersion=liquidDispersion*.01;
  transmitted.r=backdrop(p+bend*(1.+dispersion*.44),lightingPhase).r;
  transmitted.b=backdrop(p+bend*(1.-dispersion*.44),lightingPhase).b;
  float hue=p.x*.45+.5+(curve(5,sat(point.x))-.5)*.82;
  if(motion.w==3.)hue+=sin(phase+p.x*4.)*action*.44;
  vec4 pigment=palette(point,hue,sat(height*3.7),max(fresnel,highlight));
  float inner=(.4+.95*curve(4,sat(point.x)))*liquidEmission*.01;
  vec3 rgb=transmitted*(.31+.73*height)+pigment.rgb*(.12+inner*.53)*(.30+.70*normal.z);
  float metal=material==2.?1.:0.;
  float gel=material==1.?1.:0.;
  float glass=material==0.?1.:0.;
  rgb=mix(rgb,light*mix(bodyColor,vec3(1.),.58)*.78,metal);
  rgb+=pigment.rgb*gel*(.11+.35*pow(normal.z,2.)*inner);
  if(material==3.)rgb+=mix(pigment.rgb,vec3(.17,.78,.91),.37)*(.06+.45*fresnel)*(.7+.3*cos(reflection.y*7.));
  if(material==4.)rgb=mix(rgb,pigment.rgb*(.26+.65*normal.z),.65);
  rgb+=light*mix(vec3(1.),coreColor,.34)*spec*(.38+.62*fresnel)*(1.-gel*.66);
  rgb+=coreColor*highlight*spec*(.61+tone.w*.4);
  float rim=fresnel*.70+gauss((d+aa*.72)/(.012+aa*2.1))*.34;
  rgb+=mix(pigment.rgb,coreColor,.72)*rim*liquidFresnel*.012;
  rgb+=haloColor*inner*(.28+.44*fresnel)*glow.x;
  rgb+=(randomAt(int(gl_FragCoord.x)+int(gl_FragCoord.y)*4099)-.5)*.0025;
  rgb=max(rgb,vec3(0.))*(1.+motion.z+music.w*.22);
  float alpha=mix(.98,.27,liquidTransparency*.01)*(1.-glass*.15)+.47*fresnel+.29*highlight+.17*rim;
  result=vec4(clamp(graded(rgb),0.,1.),1.)*sat(alpha*coverage*tone.x*pigment.a);
}
`
