import {installRollingWheels} from './wheels.js';
import {createCutInIndicator} from './cut-in-indicator.js';
import {createLaneTargets,roadworksAssembly} from './targets.js';
import {createParkingView} from './parking-view.js';
import {createDrivingCamera} from './driving-camera.js';
import {createScenery} from './scenery.js';
import {captureParkingView,parkingFrame} from './parking-camera.js';
import {MANUAL_CAMERA_MS} from './manual-camera.js';
import {ribbonRange} from './ribbon.js';
import * as THREE from 'three';
import {createTrafficVehicles} from '../traffic-vehicles.js';
import {guidance} from './run.js';

export function createInteractionView(world){
 const fleet=createTrafficVehicles(world.scene,{feedback:true});
 const props=new THREE.Group();
 props.name='Interaction';world.scene.add(props);
 const targets=createLaneTargets(props),parkingGroup=new THREE.Group();
 const cones=roadworksAssembly(world,'cones'),marker=createCutInIndicator();
 props.add(parkingGroup,cones,marker);
 const parkingView=createParkingView(world,parkingGroup),camera=createDrivingCamera(world),scenery=createScenery(world);
 let tween,yaw=0,lastFrame;
 function transition(start){
  const from=captureParkingView(world.camera,world.car,world.cameraAim);
  const relative=v=>v.clone().sub(world.car.position).applyAxisAngle(THREE.Object3D.DEFAULT_UP,-yaw);
  tween={from,start,position:relative(from.position),aim:relative(from.aim)};
 }
 function draw(run,t,mode,frame=run.sample(t),preview=true){
  const f=frame,parking=!!run.parking,junction=run.scene==='junction',car=world.car,y=car.position.y-.02;
  const continuous=run.scene==='road'||run.scene==='elevated';
  if(continuous)scenery.seek(f.distance);
  const z=continuous?0:f.z;
  const wrap=z-f.z;
  const cars=f.traffic.filter(c=>(c.opacity??1)>.01).map((c,i)=>({...c,key:c.id,id:i+1,
   z:parking||junction?c.z:z+c.z,trafficFeedback:c.trafficFeedback??{}}));
  fleet.group.visible=props.visible=true;fleet.update(cars,y+.02,world.state.mode==='dark');
  cones.visible=!!run.cones;
  if(run.cones){
   cones.position.set(0,y,wrap-run.cones[0].station+10);
   cones.scale.x=run.side==='right'?-1:1;
  }

  car.position.set(f.x,y+.02,z);car.rotation.set(0,f.yaw,0);
  const wheels=installRollingWheels(car);
  if(wheels){
   wheels.distance.value=junction?f.wheelDistance:f.distance||0;
   wheels.steer.value=f.steer||0;
  }
  targets(car,f);
  const actor=cars.find(c=>c.rearIndicator);
  marker.visible=!!actor;
  if(actor){
   marker.position.set(actor.x,car.position.y,actor.z);marker.rotation.y=actor.yaw;
   marker.scale.setScalar(actor.growth??1);
   if(actor.rearIndicator==='right')marker.scale.x*=-1;
  }
  const now=performance.now();
  if(tween&&now-tween.start>=MANUAL_CAMERA_MS)tween=null;
  parkingGroup.visible=parking;
  if(parking){
   parkingView(run.parking,t,mode,preview?tween:null,now);
   world.framing={...world.framing,vehicleFrame:parkingFrame(car,world.camera)};
  }else yaw=camera(f,mode,junction,preview?tween:null,now);
  world.turnIndicator=f.lamp>0?f.lampSide:null;
  world.indicatorStrength=Number(f.lamp||0);
  world.roadGuidance.time=t;
  world.interactionRibbon=parking?null:ribbonRange(f,t,junction,car.userData.vehicleSpec.length||4.85);
  world.interactionPath=parking?null:guidance(run,{...f,z},t);
  world.renderFrame(true);
  lastFrame={cones:run.cones?.map(c=>({x:c.x,z:wrap-c.station})),lamp:world.indicatorStrength,lampVertices:world.indicatorLampVertices,x:f.x,z,yaw:f.yaw,speed:f.speed,distance:f.distance,gear:f.gear,phase:f.phase,target:f.target,indicator:world.turnIndicator,cars};
  return f;
 }
 function hide(){
  props.visible=fleet.group.visible=false;
  const wheels=world.car.userData.draftRolling;
  if(wheels)wheels.distance.value=wheels.steer.value=0;
  scenery.reset();tween=null;world.indicatorStrength=undefined;
  world.turnIndicator=world.interactionRibbon=world.interactionPath=null;world.roadGuidance.time=0;
 }
 hide();
 return {hide,draw,transition,load:model=>fleet.setModels([model]),snapshot:()=>({...lastFrame,fleet:fleet.audit()})};
}
