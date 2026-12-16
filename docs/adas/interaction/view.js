import * as THREE from 'three';
import {createTrafficVehicles} from '../traffic-vehicles.js';
import {guidance} from './run.js';

export function createInteractionView(world){
 const fleet=createTrafficVehicles(world.scene);
 const props=new THREE.Group();
 props.name='Interaction';world.scene.add(props);
 const orange=new THREE.MeshStandardMaterial({color:0xff6122}),chalk=new THREE.MeshStandardMaterial({color:0xffffff});
 const dark=new THREE.MeshStandardMaterial({color:0x30353e}),signal=new THREE.MeshBasicMaterial();
 const blue=new THREE.MeshBasicMaterial({color:0x328af5,transparent:true,opacity:.33,depthWrite:false});
 const bulb=new THREE.MeshBasicMaterial({color:0xffa21a,toneMapped:false});
 const box=new THREE.BoxGeometry(1,1,1);
 function block(parent,material,w,h,d,x,y,z){
  const mesh=new THREE.Mesh(box,material);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 const cones=new THREE.Group(),light=new THREE.Group(),extension=new THREE.Group();
 props.add(cones,light,extension);
 const cone=new THREE.Group();
 block(cone,dark,.45,.06,.45,0,.04,0);
 for(let i=0;i<3;i++){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(.14-i*.05,.19-i*.05,.25,12),i===1?chalk:orange);
  m.position.y=.19+.25*i;cone.add(m);
 }
 for(let i=0;i<14;i++)cones.add(cone.clone());
 block(light,dark,.16,6.25,.16,11.5,3.15,-52);
 block(light,dark,9.8,.17,.16,6.7,6.2,-52);
 block(light,dark,1.65,.8,.3,2,6.04,-52);
 const lamp=new THREE.Mesh(new THREE.SphereGeometry(.255,16,10),signal);lamp.position.set(2,6.04,-51.86);light.add(lamp);
 // The exit planner starts 105 m before the fork, beyond the editor's
 // original +70 m back edge. Extend only this approach, with matching lanes.
 for(const x of [0,-12.7]){
  block(extension,world.mat.road,11.1,.1,110,x,-.035,125);
  for(const side of [-1,1]){
   block(extension,world.mat.white,.12,.01,110,x+side*5.3,.028,125);
   for(let z=80;z<=180;z+=10)block(extension,world.mat.white,.12,.01,3.8,x+side*1.85,.028,z-1.9);
  }
 }
 block(extension,world.mat.curb,.68,.62,110,-6.35,.31,125);
 const target=block(props,blue,4.88,.01,2.76,0,.052,0);
 target.userData.displayOverlay=true;
 const slot=block(props,blue,2.3,.01,5.5,0,0,0);
 slot.material=blue.clone();slot.userData.displayOverlay=true;
 const marker=block(props,bulb,.46,.12,.09,0,0,0);
 const brake=new THREE.Group();props.add(brake);
 const brakeMat=new THREE.MeshBasicMaterial({color:0xff2921,transparent:true,depthWrite:false});
 for(const side of [-1,1])block(brake,brakeMat,.5,.075,.05,.65*side,.86,2.4);
 const offset=new THREE.Vector2(),eye=new THREE.Vector3(),aim=new THREE.Vector3(),projected=new THREE.Vector3();
 let lastFrame;
 function draw(run,t,mode,frame=run.sample(t)){
  const f=frame,parking=!!f.target,junction=run.scene==='junction',y=world.car.position.y-.02;
  const wrap=['road','elevated'].includes(run.scene)?130*Math.floor(f.distance/130):run.event==='merge'&&f.distance>150?100:0;
  const z=f.z+wrap;
  const cars=f.traffic.filter(c=>(c.opacity??1)>.01).map((c,i)=>({...c,key:c.id,id:i+1,
   z:parking||junction?c.z:z+c.z,trafficFeedback:c.trafficFeedback??{}}));
  fleet.group.visible=props.visible=true;fleet.update(cars,y+.02);
  cones.visible=!!run.cones;
  run.cones?.forEach((c,i)=>cones.children[i].position.set(c.x,y+.02,-c.station+wrap));
  extension.visible=run.event==='exit';light.visible=junction;
  signal.color.setHex(t<7.5?0xff3023:0x19ee8b);
  slot.visible=(f.targetSlot?.opacity??0)>.001;
  if(slot.visible){
   slot.position.set(f.targetSlot.x,y+.056,z+f.targetSlot.z);
   slot.material.opacity=f.targetSlot.opacity*.26;
  }
  target.visible=parking;
  if(parking)target.position.set(f.target.x,.059,f.target.z);
  const actor=cars.find(c=>c.rearIndicator);
  marker.visible=!!actor;
  if(actor){
   marker.rotation.y=actor.yaw;
   marker.position.set(actor.rearIndicator==='left'?-.74:.74,.91,2.31).applyAxisAngle(THREE.Object3D.DEFAULT_UP,actor.yaw);
   marker.position.add(new THREE.Vector3(actor.x,y,actor.z));
  }
  const car=world.car;
  car.position.set(f.x,y+.02,z);car.rotation.set(0,f.yaw,0);
  brake.visible=f.brakeStrength>.04||junction&&t<f.turnAt;
  brake.position.copy(car.position);brake.rotation.y=f.yaw;
  brake.scale.z=(car.userData.vehicleSpec.length||4.85)/4.84;
  brakeMat.opacity=.4+.55*Math.min(1,f.brakeStrength||1);
  const lift=mode==='high'?1:mode==='low'?0:parking?.75:f.lift||0;
  const yaw=parking?0:f.cameraYaw??(junction?f.yaw:f.yaw*.45);
  // Frame both ends of the manoeuvre. The camera moves gradually as
  // the longitudinal separation closes, including during reverse.
  const focusZ=parking?f.focusZ:z;
  const separation=parking?Math.abs(z-focusZ):0;
  const distance=parking?16-11*lift:17+6*lift;
  const height=parking?12+13*lift+separation*.85:6.4+13.5*lift;
  const dx=Math.sin(yaw),dz=Math.cos(yaw);
  eye.set(f.x+dx*distance,y+height,z+dz*distance);
  aim.set(f.x-dx*6,y+.5,z-dz*6);
  // Keep ego in the same part of the frame for all three output ratios.
  world.camera.clearViewOffset();world.camera.position.copy(eye);world.camera.lookAt(aim);world.camera.updateMatrixWorld();
  if(parking){
   const mid=z+(focusZ-z)*.46;
   eye.set(f.x*.6,y+height,mid+distance);
   aim.set(f.x*.6,y,mid);
   world.camera.position.copy(eye);world.camera.lookAt(aim);world.camera.updateMatrixWorld();
  }
  projected.copy(car.position);projected.y+=.7;projected.project(world.camera);
  const anchor=parking?(1-projected.y)/2:.68-.055*lift;
  offset.set(0,((1-projected.y)/2-anchor)*world.frameHeight);
  world.applyCamera({position:eye,aim,offset});
  const h=Math.min(.35,4.3/Math.hypot(distance,height)),w=h/world.camera.aspect;
  world.framing={...world.framing,viewOffset:{x:0,y:offset.y},vehicleFrame:{left:.5-w/2,top:anchor-h/2,width:w,height:h,bottom:anchor+h/2}};
  world.turnIndicator=f.lamp>.1?f.lampSide:null;
  world.roadGuidance.time=t;
  world.interactionRange=junction&&t<f.turnAt?Math.max(0,z+26):Math.min(34,...f.traffic.filter(c=>c.z<0&&c.constraining&&Math.abs(c.x-f.x)<2.1&&!junction).map(c=>-c.z-3));
  world.interactionPath=parking?null:guidance(run,{...f,z},t);
  world.renderFrame(true);
  lastFrame={cones:run.cones?.map(c=>({x:c.x,z:wrap-c.station})),signal:junction?(t<7.5?'red':'green'):undefined,x:f.x,z,yaw:f.yaw,speed:f.speed,distance:f.distance,gear:f.gear,phase:f.phase,target:f.target,indicator:world.turnIndicator,cars};
  return f;
 }
 function hide(){
  props.visible=fleet.group.visible=false;
  world.turnIndicator=world.interactionRange=world.interactionPath=null;world.roadGuidance.time=0;
 }
 hide();
 return {hide,draw,load:model=>fleet.setModels([model]),snapshot:()=>({...lastFrame,fleet:fleet.audit()})};
}
