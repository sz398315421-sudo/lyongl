import * as THREE from 'three';
// Wheels are often merged into a material mesh. Give only wheel vertices a
// local axle rotation, preserving the prepared materials and body geometry.
export function installRollingWheels(car){
 if(car.userData.draftRolling)return car.userData.draftRolling;
 const wheels=(car.userData.vehicleSpec?.wheels||[]).filter(({min,max})=>max[1]-min[1]>.38&&max[1]-min[1]<1.1&&max[2]-min[2]<1.15),distance={value:0},steer={value:0};
 const centres=wheels.map(w=>(w.min[2]+w.max[2])/2),front=centres.filter(z=>z<0),rear=centres.filter(z=>z>0),wheelbase={value:front.length&&rear.length?rear.reduce((a,b)=>a+b,0)/rear.length-front.reduce((a,b)=>a+b,0)/front.length:2.85};
 if(wheels.length!==4)return null;
 car.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(car.matrixWorld).invert();let affected=0;
 car.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.geometry?.attributes.position)return;
  const toCar=new THREE.Matrix4().multiplyMatrices(inv,mesh.matrixWorld),fromCar=toCar.clone().invert(),p=new THREE.Vector3(),a=mesh.geometry.attributes.position,data=new Float32Array(a.count*4);
  const named=/wheel|tire|tyre|rim|disc/i.test([mesh.name,...(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>m.name)].join(' '));let count=0;
  const axles=wheels.map(({min,max})=>({left:min[0]-.025,right:max[0]+.025,cx:(min[0]+max[0])/2,cy:(min[1]+max[1])/2,cz:(min[2]+max[2])/2,radius:(max[1]-min[1])/2*(named?1.035:.86)}));
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(toCar);
   for(const axle of axles){
    if(p.x>=axle.left&&p.x<=axle.right&&Math.hypot(p.y-axle.cy,p.z-axle.cz)<axle.radius){const offset=i*4;data[offset]=axle.cx;data[offset+1]=axle.cy;data[offset+2]=axle.cz;data[offset+3]=1;count++;break;}
   }
  }
  if(!count)return;affected+=count;mesh.geometry=mesh.geometry.clone();mesh.geometry.setAttribute('draftAxle',new THREE.BufferAttribute(data,4));
  const patch=material=>{const copy=material.clone(),compile=material.onBeforeCompile,key=material.customProgramCacheKey();copy.onBeforeCompile=(shader,renderer)=>{compile.call(copy,shader,renderer);Object.assign(shader.uniforms,{draftWheelDistance:distance,draftWheelSteer:steer,draftWheelbase:wheelbase,draftToCar:{value:toCar},draftFromCar:{value:fromCar}});
   shader.vertexShader='attribute vec4 draftAxle;uniform float draftWheelDistance;uniform float draftWheelSteer;uniform float draftWheelbase;uniform mat4 draftToCar;uniform mat4 draftFromCar;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat wheelAngle=-draftWheelDistance/max(.25,draftAxle.y);float wc=cos(wheelAngle),ws=sin(wheelAngle);mat3 wheelTurn=mat3(1.,0.,0.,0.,wc,ws,0.,-ws,wc);if(draftAxle.z<0.){float tangent=tan(draftWheelSteer);float wheelSteer=atan(draftWheelbase*tangent/(draftWheelbase+draftAxle.x*tangent));float sc=cos(wheelSteer),ss=sin(wheelSteer);wheelTurn=mat3(sc,0.,-ss,0.,1.,0.,ss,0.,sc)*wheelTurn;}if(draftAxle.w>.5)objectNormal=mat3(draftFromCar)*wheelTurn*mat3(draftToCar)*objectNormal;');
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nif(draftAxle.w>.5){vec3 wheelP=(draftToCar*vec4(transformed,1.)).xyz;wheelP=wheelTurn*(wheelP-draftAxle.xyz)+draftAxle.xyz;transformed=(draftFromCar*vec4(wheelP,1.)).xyz;}');};copy.customProgramCacheKey=()=>key+'-rolling-ackermann-v2';return copy;};
  mesh.material=Array.isArray(mesh.material)?mesh.material.map(patch):patch(mesh.material);
 });
 return car.userData.draftRolling={distance,steer,affected};
}
