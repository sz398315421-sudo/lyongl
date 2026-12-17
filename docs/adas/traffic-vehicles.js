import * as THREE from 'three';
import {maxTrafficVehicles,trafficVehicleLength} from './traffic-simulation.js';
import {createTrafficContactShadows} from './contact-shadows.js';

// Each instance reuses the traffic template's geometry and material.
export function createTrafficVehicles(scene,{retain=()=>()=>{},feedback=false}={}){
 const group=new THREE.Group();group.name='Dynamic traffic';group.visible=false;scene.add(group);
 const tint=new THREE.Color(),tone={value:0};
 function feedbackMaterial(source){
  // Model Y combines the original parts into a vertex-coloured clay mesh.
  // Preserve baked trim contrast while mixing the two original alert paints.
  const copy=source.clone();
  copy.onBeforeCompile=shader=>{
   shader.uniforms.feedbackTone=tone;
   for(const [key,hex] of Object.entries({amberDay:'#DBB34B',amberNight:'#D0A641',redDay:'#C6534D',redNight:'#BD4945'}))
    shader.uniforms[key]={value:new THREE.Color(hex)};
   shader.vertexShader='varying vec2 alertMix;\n'+shader.vertexShader.replace('#include <color_vertex>',
    THREE.ShaderChunk.color_vertex.replace('instanceColor','vec3(1.)')+
    '\nalertMix=vec2(0.);\n#ifdef USE_INSTANCING_COLOR\nalertMix=instanceColor.rg;\n#endif\n');
   shader.fragmentShader='varying vec2 alertMix; uniform float feedbackTone; uniform vec3 amberDay,amberNight,redDay,redNight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 amber=mix(amberDay,amberNight,feedbackTone);
    vec3 red=mix(redDay,redNight,feedbackTone);
    float partLight=mix(.42,1.,smoothstep(.02,.72,diffuseColor.g));
    diffuseColor.rgb=diffuseColor.rgb*(1.-alertMix.x-alertMix.y)+partLight*(amber*alertMix.x+red*alertMix.y);
   `);
  };
  copy.customProgramCacheKey=()=>'interaction-feedback-v1';
  return copy;
 }
 const pose=new THREE.Object3D(),matrix=new THREE.Matrix4(),contactPose=new THREE.Object3D();
 const contact=createTrafficContactShadows(maxTrafficVehicles);
 group.add(contact);
 let templates=[],assignments=new Map(),egoId=null;
 function release(entries){
  for(const entry of entries){
   for(const {mesh}of entry.parts){mesh.removeFromParent();if(feedback)mesh.material.dispose();mesh.dispose();}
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
     const mesh=new THREE.InstancedMesh(part.geometry,feedback?feedbackMaterial(part.material):part.material,maxTrafficVehicles);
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
 function update(cars,y,dark=false){
  tone.value=Number(dark);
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
     if(feedback){
      const {yellow:y=0,red:r=0}=car.trafficFeedback||{};
      tint.setRGB(y,r,0);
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
