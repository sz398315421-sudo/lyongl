import * as THREE from 'three';
import {anchorVehicle} from '../framing.js';
import {manualCameraBlend} from './manual-camera.js';

export function createDrivingCamera(world){
 const up=THREE.Object3D.DEFAULT_UP;
 let low,high,key;
 function endpoints(junction){
  const {car,camera}=world;
  const rotation=car.rotation.clone();
  car.rotation.set(0,0,0);
  function endpoint(raised){
   const position=new THREE.Vector3(0,raised?(junction?32:28):8.5,raised?(junction?40:37):23);
   const aim=new THREE.Vector3(0,0,raised&&!junction?-16:-24);
   position.y-=.02;aim.y-=.02;
   camera.clearViewOffset();
   camera.position.copy(position).add(car.position);
   camera.lookAt(aim.clone().add(car.position));
   camera.updateMatrixWorld(true);
   const framing=anchorVehicle(car,camera,raised?'high':'low');
   return {position,aim,offset:new THREE.Vector2(0,camera.view.offsetY),framing};
  }
  low=endpoint(false);high=endpoint(true);car.rotation.copy(rotation);
 }
 return (f,mode,junction,tween,now)=>{
  const next=[world.car.uuid,world.state.id,world.frameWidth].join('/');
  if(key!==next){endpoints(junction);key=next}
  const lift=mode==='high'?1:mode==='low'?0:f.lift||0;
  const yaw=junction?f.yaw:f.cameraYaw||0;
  const position=low.position.clone().lerp(high.position,lift);
  const aim=low.aim.clone().lerp(high.aim,lift);
  const offset=low.offset.clone().lerp(high.offset,lift);
  if(junction){
   const a=new THREE.Spherical().setFromVector3(low.position),b=new THREE.Spherical().setFromVector3(high.position);
   position.setFromSpherical(new THREE.Spherical(THREE.MathUtils.lerp(a.radius,b.radius,lift),THREE.MathUtils.lerp(a.phi,b.phi,lift),0));
  }else if(mode==='auto')aim.x+=f.targetBias||0;
  if(tween){
   const blend=1-manualCameraBlend(now-tween.start);
   position.lerp(tween.position,blend);aim.lerp(tween.aim,blend);offset.lerp(tween.from.offset,blend);
  }
  for(const p of [position,aim])p.applyAxisAngle(up,yaw).add(world.car.position);
  world.applyCamera({position,aim,offset});
  world.framing=(lift>.5?high:low).framing;
  return yaw;
 };
}
