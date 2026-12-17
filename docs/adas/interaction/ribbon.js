import * as THREE from 'three';
import {drivingRibbonEnd} from './driving-ribbon-clearance.js';
import {junctionBrakeReveal,previewDistance} from './junction-playback.js';
import {accentRadiance} from './path-color.js';

export function ribbonRange(f,t,junction,length){
 const near=length/2-.65,stop=f.z+22.31;
 let far=near+previewDistance(f.speed);
 if(junction){
  const release=f.pathRelease??0;
  far=THREE.MathUtils.lerp(stop,Math.max(near+14,far),release);
 }else{
  if(f.holdWeight>0)far=THREE.MathUtils.lerp(far,THREE.MathUtils.clamp(-f.holdZ,near,far),f.holdWeight);
  // In the camera-relative lane frame the negative Z coordinate is distance ahead.
  far=drivingRibbonEnd({plan:{}},0,.5,f.traffic,z=>f.pathX(-z),near,far,(_,__,___,z)=>-z);
 }
 return {near,far,brake:f.brakeStrength||0,stopping:junction&&!f.pathRelease,reveal:junctionBrakeReveal(t)};
}

const PATH_PALETTE={light:{nearColor:'#2d7fe1',midColor:'#1e91f2',farColor:'#4b86ce',edgeColor:'#9bcfff',sweepColor:'#70b9ff'},dark:{nearColor:'#2865ba',midColor:'#2689d8',farColor:'#4272aa',edgeColor:'#548fcd',sweepColor:'#579bdf'}};
const PATH_RADIANCE=Object.fromEntries(Object.entries(PATH_PALETTE).map(([tone,palette])=>[tone,Object.fromEntries(Object.entries(palette).map(([key,hex])=>[key,accentRadiance(hex)]))]));

export function createInteractionRibbon(){
 const uniforms=Object.fromEntries(Object.entries(PATH_RADIANCE.light).map(([key,value])=>[key,{value:value.clone()}]));
 for(const key of ['junctionBrake','junctionReveal','roadworksBrake','endS','nearDepth','farDepth','edgeBlend'])uniforms[key]={value:0};
 const material=new THREE.ShaderMaterial({
  transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,uniforms,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;
   uniform vec3 nearColor,midColor,farColor,edgeColor;
   uniform float endS,nearDepth,farDepth,edgeBlend,junctionBrake,junctionReveal,roadworksBrake;
   void main(){
    float t=v.y,vS=t*endS,vSide=v.x*2.-1.,startS=0.,junctionStop=endS,sweep=1.;
    float coverage=(1.-smoothstep(.925,1.075,t))*.98;
    float projected=clamp(t*farDepth/max(mix(nearDepth,farDepth,t),.001),0.,1.);
    float contactMin=.72,farRatio=1.,opacity=1.,shadow=1.;
 float aa=max(fwidth(vSide),.012),edge=1.-smoothstep(farRatio-aa,farRatio+aa,abs(vSide));
 float fadeT=clamp((t-.38)/.62,0.,1.);float tail=1.-fadeT*fadeT*fadeT*(fadeT*(fadeT*6.-15.)+10.);
 float head=smoothstep(0.,.18,vS-startS);
 float contact=mix(contactMin,1.,smoothstep(0.,4.8,vS-startS));
 float rim=smoothstep(.91-aa,.91+aa,abs(vSide));
 vec3 surface=mix(nearColor,midColor,smoothstep(.02,.52,projected));
 surface=mix(surface,farColor,smoothstep(.56,1.,projected));

    surface=mix(surface,edgeColor,rim*edgeBlend*(1.-smoothstep(.65,1.,projected)));
    if(junctionBrake>.5||roadworksBrake>0.){
  float along=junctionBrake>.5?endS-vS:startS-vS;
  float phase=fract((along+abs(vSide)*.65)/2.8);
  float bandAA=max(fwidth(phase),.015);
  float band=smoothstep(.08-bandAA,.08+bandAA,phase)*(1.-smoothstep(.52-bandAA,.52+bandAA,phase));
  float strength=roadworksBrake*(1.-smoothstep(.25,.85,t));
  if(junctionBrake>.5){
   float enter=smoothstep(0.,1.,junctionReveal);
   strength=enter*(1.-smoothstep(enter-.12,enter+.12,t));
  }
  surface*=1.-.14*band*strength;
 }
 if(junctionBrake>.5){
  float stopBlend=(1.-smoothstep(3.,14.,junctionStop-startS))*smoothstep(-1.2,0.,endS-junctionStop);
  tail=mix(tail,1.,stopBlend);coverage=(1.-smoothstep(sweep-.035,sweep+.035,t))*.98;
  float stopEdge=(1.-smoothstep(.10,.17,junctionStop-vS))*stopBlend;
  surface=mix(surface,vec3(1.),stopEdge);head=1.;
 }
 gl_FragColor=vec4(surface*contact*shadow,opacity*edge*head*tail*coverage);
    #include <colorspace_fragment>
   }`
 });
 const p=new THREE.Vector3();
 material.userData.sync=(world,color)=>{
  const {near,far,stopping,brake,reveal}=world.interactionRibbon;
  const dark=world.state.mode==='dark',palette=dark?PATH_RADIANCE.dark:PATH_RADIANCE.light;
  for(const key in palette)uniforms[key].value.copy(palette[key]);
  if(color)for(const key of ['nearColor','midColor','farColor'])uniforms[key].value.copy(color);
  const depth=a=>{
   const point=world.interactionPath(a);
   return -p.set(point.x,world.car.position.y,point.z).applyMatrix4(world.camera.matrixWorldInverse).z;
  };
  uniforms.nearDepth.value=depth(near);uniforms.farDepth.value=depth(far);
  uniforms.edgeBlend.value=dark?.72:.34;
  uniforms.endS.value=far-near;
  uniforms.junctionBrake.value=Number(stopping);
  uniforms.roadworksBrake.value=brake;
  uniforms.junctionReveal.value=reveal;
 };
 return material;
}
