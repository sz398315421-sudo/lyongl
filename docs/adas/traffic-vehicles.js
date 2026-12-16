import * as THREE from 'three';
import {maxTrafficVehicles,trafficVehicleLength} from './traffic-simulation.js';
import {createTrafficContactShadows} from './contact-shadows.js';

// Each instance reuses the traffic template's geometry and material.
export function createTrafficVehicles(scene,{retain=()=>()=>{}}={}){
 const group=new THREE.Group();group.name='Dynamic traffic';group.visible=false;scene.add(group);
 const tint=new THREE.Color(),white=new THREE.Color(),amber=new THREE.Color(1.95,.84,.085),red=new THREE.Color(2,.085,.035);
 const pose=new THREE.Object3D(),matrix=new THREE.Matrix4(),contactPose=new THREE.Object3D();
 const contact=createTrafficContactShadows(maxTrafficVehicles);
 group.add(contact);
 let templates=[],assignments=new Map(),egoId=null;
 function release(entries){
  for(const entry of entries){
   for(const {mesh}of entry.parts){mesh.removeFromParent();mesh.dispose();}
   entry.release();
  }
 }
 function setModels(models,nextEgoId){
  const sources=models.filter(model=>model.id!==nextEgoId);
  if(egoId===nextEgoId&&sources.length===templates.length&&sources.every((model,index)=>model.id===templates[index].id&&model.root===templates[index].source))return false;
  const next=[];
  try{
   for(const model of sources){
    const entry={id:model.id,source:model.root,parts:[],release:retain(model.id)};next.push(entry);
    const template=model.root.clone(true);template.position.set(0,0,0);template.rotation.set(0,0,0);template.visible=true;template.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(template),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
    if(!Number.isFinite(size.z)||size.z<=0||size.z>trafficVehicleLength+.05)throw Error(`Traffic vehicle has invalid dimensions: ${model.id}`);
    template.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));template.updateMatrixWorld(true);
    entry.length=size.z;entry.width=size.x;
    template.traverseVisible(part=>{
     if(!part.isMesh)return;
     if(part.isSkinnedMesh)throw Error(`Traffic vehicle needs a prepared static mesh: ${model.id}`);
     const mesh=new THREE.InstancedMesh(part.geometry,part.material,maxTrafficVehicles);
     mesh.name=`Traffic ${model.id} / ${part.name}`;mesh.count=0;mesh.frustumCulled=false;
     mesh.renderOrder=part.renderOrder;mesh.layers.mask=part.layers.mask;
     mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
     mesh.userData={...part.userData,sharedVehicleGeometry:true,trafficModelId:model.id,sourceMeshId:part.uuid};
     const morph=part.morphTargetInfluences?.some(value=>value!==0)?part:null;
     entry.parts.push({mesh,local:part.matrixWorld.clone(),morph});
    });
    if(!entry.parts.length)throw Error(`Traffic vehicle contains no visible meshes: ${model.id}`);
   }
  }catch(error){release(next);throw error;}
  const previous=templates;templates=next;egoId=nextEgoId;assignments.clear();
  for(const template of templates)for(const {mesh}of template.parts)group.add(mesh);
  release(previous);group.userData.modelIds=templates.map(template=>template.id);return true;
 }
 function update(cars,y){
  group.position.y=y;
  let contactCount=0;
  const alive=new Set(cars.map(car=>car.id));for(const id of assignments.keys())if(!alive.has(id))assignments.delete(id);
  const buckets=templates.map(()=>[]);
  for(const car of cars){
   if(!templates.length)break;
   if(!assignments.has(car.id))assignments.set(car.id,(car.id-1)%templates.length);
   buckets[assignments.get(car.id)].push(car);
  }
  templates.forEach((template,index)=>{
   const batch=buckets[index];
   contactPose.scale.set(template.width*1.2,1,template.length*1.08);
   for(const car of batch){
    contactPose.scale.set(template.width*1.2,1,template.length*1.08).multiplyScalar(car.growth??1);
    contactPose.position.set(car.x,.014,car.z);
    contactPose.rotation.y=car.yaw;
    contactPose.updateMatrix();
    contact.setMatrixAt(contactCount++,contactPose.matrix);
   }
   for(const {mesh,local,morph}of template.parts){
    mesh.count=batch.length;
    batch.forEach((car,i)=>{
     pose.scale.setScalar(car.growth??1);pose.position.set(car.x,0,car.z);pose.rotation.set(0,car.yaw,0);pose.updateMatrix();
     if(car.trafficFeedback||mesh.instanceColor){
      const {yellow:y=0,red:r=0}=car.trafficFeedback||{};
      tint.copy(white).lerp(amber,y).lerp(red,r);
      mesh.setColorAt(i,tint);
     }
     matrix.multiplyMatrices(pose.matrix,local);mesh.setMatrixAt(i,matrix);if(morph)mesh.setMorphAt(i,morph);
    });
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.instanceMatrix.needsUpdate=true;if(mesh.morphTexture)mesh.morphTexture.needsUpdate=true;
   }
  });
  contact.count=contactCount;
  if(contactCount)contact.instanceMatrix.needsUpdate=true;
 }
 return {group,contact,setModels,update,ready(id){return templates.length>0&&egoId===id;},
  modelId(carId){return templates[assignments.get(carId)]?.id||null;},
  audit(){return {source:'drive-scene-traffic',appearance:'clay',models:templates.map(template=>({id:template.id,length:template.length,width:template.width,meshes:template.parts.length})),renderedCount:templates.reduce((count,template)=>count+(template.parts[0]?.mesh.count||0),0)};},
  dispose(){release(templates);templates=[];assignments.clear();contact.geometry.dispose();contact.material.dispose();contact.dispose();group.removeFromParent();}
 };
}
