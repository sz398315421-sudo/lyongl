import * as THREE from 'three';

function contactMaterial(opacity, body, distanceFade=0){
 return new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
  uniforms:{opacity:{value:opacity},body:{value:body},distanceFade:{value:distanceFade}},
  vertexShader: `varying vec2 v;
   varying float distanceToCamera;
   void main(){
    v=uv;
    vec4 point=vec4(position,1.);
    #ifdef USE_INSTANCING
     point=instanceMatrix*point;
    #endif
    vec4 viewPoint=modelViewMatrix*point;
    distanceToCamera=-viewPoint.z;
    gl_Position=projectionMatrix*viewPoint;
   }`,
  fragmentShader: `varying vec2 v;
   varying float distanceToCamera;
   uniform float opacity;
   uniform float body;
   uniform float distanceFade;
   void main(){
    vec2 p=(v-.5)*2.;
    float r=pow(pow(abs(p.x),4.)+pow(abs(p.y),4.),.25);
    float a=mix(exp(-dot(p,p)*3.8),1.-smoothstep(.5,1.,r),body)*opacity;
    a*=1.-distanceFade*smoothstep(45.,120.,distanceToCamera);
    gl_FragColor=vec4(.008,.010,.014,a);
   }`
 });
}

// Contact occlusion complements cast shadows and is shared by every BMW view.
export function createContactShadows(car){
 const group=new THREE.Group();
 const patch=(x,z,w,d,opacity,body=0)=>{
  const material=contactMaterial(opacity,body);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.035,z);group.add(mesh);
 };
 patch(0,0,2.5,5.1,.52,1);
 for(const wheel of car.userData.vehicleSpec.wheels){const x=(wheel.min[0]+wheel.max[0])/2,z=(wheel.min[2]+wheel.max[2])/2;patch(x,z,.56,.80,.88);}
 return group;
}

export function createTrafficContactShadows(capacity){
 const geometry=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
 const contact=new THREE.InstancedMesh(geometry,contactMaterial(.33,.86,1),capacity);
 contact.name='Traffic ground contact';
 contact.count=0;contact.frustumCulled=false;
 contact.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 return contact;
}

export function updateContactShadows(group,car){
 group.position.set(car.position.x,car.position.y-.02,car.position.z);
 group.quaternion.copy(car.quaternion);
}
