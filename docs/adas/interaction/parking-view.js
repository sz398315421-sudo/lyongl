import * as THREE from 'three';
import {accentRadiance} from './path-color.js';
import {parkingViewPose,applyParkingView,sampleParkingView,createParkingArrivalCamera} from './parking-camera.js';
import {parkingCameraChoice,MANUAL_CAMERA_MS} from './manual-camera.js';
import {INTERACTION_CAMERA} from './interaction-camera.js';
const clamp=THREE.MathUtils.clamp;
const ink=hex=>'vec3('+accentRadiance(hex).toArray().map(n=>n.toFixed(6)).join(',')+')';
export const bayShape=`vec2 t=(v-.5)*vec2(4.9,2.8);vec2 q=abs(t)-(vec2(2.45,1.4)-vec2(.15));float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.09;float aa=max(fwidth(d),.001);float fill=1.-smoothstep(-aa,aa,d);float rim=(1.-smoothstep(.045-aa,.045+aa,abs(d+.045)))*fill;`;
export const parkingTargetFragment=`uniform float tone;uniform float celebrate;uniform float alternate;uniform float completion;uniform float success;uniform float selected;varying vec2 v;
void main(){${bayShape.replace('vec2(4.9,2.8)','vec2(8.,2.8)')}float breathRim=(1.-smoothstep(.025-aa,.025+aa,abs(d+.025)))*fill;float stroke=breathRim*max(success,.84*alternate);
float fillAlpha=mix(mix(mix(.38,.48,v.y),.86,celebrate)*.60,.42,alternate)*fill;float a=mix(fillAlpha,.80+.08*celebrate,stroke)*completion;vec3 blue=mix(vec3(.021,.242,.82),vec3(.084,.391,1.),v.y);blue=mix(blue,vec3(.008,.16,.9),celebrate*.9);blue=mix(blue,vec3(.14,.40,.73),stroke);gl_FragColor=vec4(blue,a);
#include <colorspace_fragment>
}`;
export const parkingPathFragment=`varying vec2 v;uniform float tone;uniform float opacity;uniform float startFade;uniform float endFade;void main(){float aa=max(fwidth(v.x),.008);float edge=1.-smoothstep(1.-aa,1.,abs(v.x*2.-1.));float fade=mix(1.,smoothstep(0.,.16,v.y),startFade)*mix(1.,1.-smoothstep(.74,1.,v.y),endFade);vec3 nearColor=mix(${ink('#2d7fe1')},${ink('#2865ba')},tone),midColor=mix(${ink('#1e91f2')},${ink('#2689d8')},tone),farColor=mix(${ink('#4b86ce')},${ink('#4272aa')},tone);vec3 color=mix(mix(nearColor,midColor,smoothstep(0.,.5,v.y)),farColor,smoothstep(.5,1.,v.y));float side=abs(v.x*2.-1.);float rim=smoothstep(.91-aa,.91+aa,side);vec3 edgeColor=mix(${ink('#9bcfff')},${ink('#548fcd')},tone);color=mix(color,edgeColor,rim*mix(.34,.72,tone)*(1.-smoothstep(.65,1.,v.y)));gl_FragColor=vec4(color,opacity*edge*fade);
#include <colorspace_fragment>
}`;
export const parkingStopFragment=`void main(){gl_FragColor=vec4(${ink('#2d7fe1')},1.);
#include <colorspace_fragment>
}`;
 function meshRibbon(mesh,points){
  const count=points.length;
  let geometry=mesh.geometry,position=geometry.getAttribute('position'),uv=geometry.getAttribute('uv');
  if(position?.count!==count*2||uv?.count!==count*2){
   geometry.dispose();geometry=mesh.geometry=new THREE.BufferGeometry();
   position=new THREE.BufferAttribute(new Float32Array(count*6),3);uv=new THREE.BufferAttribute(new Float32Array(count*4),2);
   geometry.setAttribute('position',position);geometry.setAttribute('uv',uv);
   const indices=[];for(let i=0;i<count-1;i++){const n=i*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);}geometry.setIndex(indices);
  }
  let total=0;for(let i=1;i<count;i++)total+=points[i].distanceTo(points[i-1]);total=Math.max(.00001,total);
  let length=0;
  for(let i=0;i<count;i++){
   if(i)length+=points[i].distanceTo(points[i-1]);
   const p=points[i],next=points[Math.min(i+1,count-1)],previous=points[Math.max(0,i-1)];
   const dx=next.x-previous.x,dy=next.y-previous.y,dz=next.z-previous.z,inverse=1/(Math.sqrt(dx*dx+dy*dy+dz*dz)||1),sx=dz*inverse*.5,sz=-dx*inverse*.5;
   const left=p.edges?.[0],right=p.edges?.[1];
   position.setXYZ(i*2,left?.x??p.x+sx,p.y,left?.z??p.z+sz);position.setXYZ(i*2+1,right?.x??p.x-sx,p.y,right?.z??p.z-sz);
   const v=p.routeV??length/total;uv.setXY(i*2,0,v);uv.setXY(i*2+1,1,v);
  }
  position.needsUpdate=true;uv.needsUpdate=true;geometry.computeBoundingSphere();
 }
 function camera({run:interactionRun,elapsed,world,eventCamera,cameraTween,arrival,time}){
  const f=interactionRun.sample(elapsed),car=world.car,pivot=car.position.clone().add(new THREE.Vector3(0,.85,0));
  let goal;
  if(eventCamera!=='auto')goal=parkingViewPose(world.camera,car,parkingCameraChoice(eventCamera),car.rotation.y,world.draftParkingLowShift);
  else{
   const {forwardEnd,parkAt,releaseAt,event}=interactionRun;
   const indoor=['10','14','15','16'].includes(world.state.id);
   if(indoor&&elapsed>=forwardEnd){
    // Hold the raised rig through the gear change, then pick up the fitted
    // framing as the car starts reversing along the path.
    const transition=(elapsed-forwardEnd)/((parkAt-forwardEnd)*.45);
    const reverseView=arrival(elapsed,car);
    const raised=parkingViewPose(world.camera,car,'raised');
    if(event==='parking-yield'&&elapsed<parkAt){
     // Keep the established scale as the camera pitches into the reverse.
     const offset=reverseView.position.clone().sub(pivot);
     const reach=raised.position.distanceTo(pivot);
     if(offset.length()>reach)reverseView.position.copy(pivot).add(offset.setLength(reach));
    }
    goal=transition>=1?reverseView:sampleParkingView(raised,reverseView,transition*MANUAL_CAMERA_MS,pivot);
   }else if(elapsed>=forwardEnd)goal=arrival(elapsed,car);
   else{
    const low=parkingViewPose(world.camera,car,'default');
    const high=parkingViewPose(world.camera,car,'raised');
    goal=sampleParkingView(low,high,(elapsed-.3)/INTERACTION_CAMERA.rise*MANUAL_CAMERA_MS,pivot);
    const start=Math.min(forwardEnd-.001,Math.max(releaseAt+(event==='parking-yield'?1:0),forwardEnd-1));
    if(!indoor&&elapsed>start)goal=sampleParkingView(goal,arrival(elapsed,car),(elapsed-start)/(forwardEnd-start)*MANUAL_CAMERA_MS,pivot);
   }
  }
  if(interactionRun.event==='parking-yield'&&eventCamera!=='low'){
   const enter=clamp((elapsed-interactionRun.decisionAt)/INTERACTION_CAMERA.rise,0,1);
   // Return to High during the forward setup, before the final reverse begins.
   const leave=clamp((elapsed-interactionRun.releaseAt)/INTERACTION_CAMERA.fall,0,1);
   const overheadWeight=enter*(1-leave);
   if(overheadWeight>0){
    // Keep the aisle axis fixed on screen while both vehicles steer past.
    const overhead=parkingViewPose(world.camera,car,'bev',0);
    goal=sampleParkingView(goal,overhead,overheadWeight*MANUAL_CAMERA_MS,pivot);
   }
  }
  const cameraState=cameraTween?sampleParkingView(cameraTween.from,goal,time-cameraTween.start,pivot):goal;
  if(cameraState.complete)cameraTween=null;
  const cameraGoal=goal;applyParkingView(world.camera,car,cameraState);world.cameraAim.copy(cameraState.aim);const cameraHeading=f.ego.yaw;
  return {cameraState,cameraGoal,cameraTween,cameraHeading};
 }
 function ribbon({run:interactionRun,elapsed,assistOn,paths,stops}){
  const legs=interactionRun.route(elapsed).filter(leg=>leg.end-leg.begin>.001);
  // A later leg of the same gear must never create a straight shortcut.
  const changes=legs.findIndex((leg,index)=>index>0&&leg.gear!==legs[index-1].gear&&leg.gear===legs[0].gear);
  const visibleLegs=changes<0?legs:legs.slice(0,changes);
  const {rearOffset,wheelbase}=interactionRun.vehicle,frontOffset=rearOffset-wheelbase;
  const pointAt=(p,offset,heading=p.yaw)=>{
   const point=new THREE.Vector3(p.x+Math.sin(p.yaw)*offset,.036,p.z+Math.cos(p.yaw)*offset);
   point.edges=[-.5,.5].map(x=>({x:point.x+Math.cos(heading)*x,z:point.z-Math.sin(heading)*x}));
   return point;
  };
  for(const [index,gear]of ['D','R'].entries()){
   const points=[],gearLegs=visibleLegs.filter(leg=>leg.gear===gear);
   for(const leg of gearLegs)for(let i=0;i<=96;i++){
    const p=leg.sample(leg.begin+(leg.end-leg.begin)*i/96);
    points.push(gear==='D'?pointAt(p,frontOffset,p.yaw+(p.steer||0)):pointAt(p,rearOffset));
   }
   const previous=visibleLegs[visibleLegs.indexOf(gearLegs[0])-1];
   if(previous){
    // The link spans only the wheelbase at the stopped gear-change pose.
    const stopped=previous.sample(previous.end);
    points.unshift(pointAt(stopped,previous.gear==='D'?frontOffset:rearOffset,stopped.yaw+(previous.gear==='D'?stopped.steer||0:0)));
   }
   paths[index].visible=assistOn&&points.length>1;stops[index].visible=paths[index].visible&&gear==='D';
   if(points.length>1){
    meshRibbon(paths[index],points);
    const last=gearLegs.at(-1),end=points.at(-1);
    stops[index].position.copy(end);stops[index].rotation.z=last.sample(last.end).yaw;
   }
  }
 }

export function createParkingView(world,group){
 const own=m=>{m.userData.displayOverlay=true;group.add(m);return m};
 let highlight,paths,stops,previous,arrival;
 const b={depth:2.8};
  highlight=own(new THREE.Mesh(new THREE.PlaneGeometry(8,b.depth),new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,uniforms:{tone:{value:0},celebrate:{value:0},alternate:{value:0},completion:{value:1},success:{value:0},selected:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:parkingTargetFragment})));
  highlight.name='Parking target space';highlight.renderOrder=2;highlight.rotation.x=-Math.PI/2;highlight.position.y=.032;
  paths=[0,1].map(i=>own(new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,uniforms:{tone:{value:0},opacity:{value:i?.40:.84},startFade:{value:i?0:1},endFade:{value:i?1:0}},vertexShader:'attribute vec2 uv;varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'.replace('attribute vec2 uv;',''),fragmentShader:parkingPathFragment}))));
  // Composite the future reverse leg first: its pale rim must not cross the
  // current approach ribbon. Keep both below stop markers and ground shadows (4).
  paths.forEach((p,i)=>{p.name=i?'Parking reverse path':'Parking approach path';p.renderOrder=i?3:3.5});
  stops=[0,1].map(i=>{const m=own(new THREE.Mesh(new THREE.PlaneGeometry(1,.065),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,toneMapped:false,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:parkingStopFragment})));m.name=i?'Reverse stop line':'Approach stop line';m.rotation.x=-Math.PI/2;m.renderOrder=4;return m;});

 return (run,elapsed,eventCamera,cameraTween,time)=>{
  if(run!==previous){
   arrival=createParkingArrivalCamera(world.camera,run,world.car.position.y);
   previous=run;
  }
  const {target,complete}=run.sample(elapsed);
  highlight.position.set(target.x,.032,target.z);
  const u=highlight.material.uniforms,age=elapsed-run.parkAt;
  u.tone.value=Number(world.state.mode==='dark');
  u.selected.value=THREE.MathUtils.smootherstep(elapsed-(target===run.originalTarget?0:run.switchAt),0,.85);
  u.success.value=THREE.MathUtils.smootherstep(age,0,.2);
  u.celebrate.value=Math.sin(Math.PI*clamp(age/1.8,0,1))**2;
  u.completion.value=1-THREE.MathUtils.smootherstep(age,1.8,2.4);
  highlight.visible=world.roadGuidance.enabled;
  paths.forEach((path,i)=>{
   const uniforms=path.material.uniforms;
   uniforms.tone.value=u.tone.value;
   uniforms.opacity.value=i?.4+.35*THREE.MathUtils.smootherstep(elapsed,run.releaseAt,run.forwardEnd):1;
  });
  ribbon({run,elapsed,assistOn:!complete&&highlight.visible,paths,stops});
  camera({run,elapsed,world,eventCamera,cameraTween,time,arrival});
 };
}
