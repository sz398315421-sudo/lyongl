import * as THREE from 'three';
// Highlight vertices belonging to the existing rear lamps. The same pulse
// is captured by the existing vehicle mirror, using the road material response.
export function createVehicleIndicators(world){
 const pulse={value:0},side={value:-1},installed=new WeakSet();let lampVertices=0;
 function install(){
  const car=world.car;if(!car?.children.length||car===current)return;current=car;
  lampVertices=0;
  car.updateMatrixWorld(true);const inverse=car.matrixWorld.clone().invert();
  const length=car.userData.vehicleSpec?.length||4.85;
  const model=car.userData.vehicleSpec?.id||'x6';
  // The assets merge tail, reflector and auxiliary lamp surfaces. Limit the
  // indicator to the main cluster; never flash lower fascia or high brake lamps.
  const lampBand=({ 'model-3':[.72,.96], x6:[1.08,1.16], ix:[1.01,1.07], xc90:[1.17,1.39],
   'clk-gtr':[.50,.62],artura:[.70,.76],'911-gt3-r':[.64,.71],'lynk-05':[1.06,1.19] })[model]??[.72,1.2];
  car.traverse(mesh=>{
   if(!mesh.isMesh)return;
   if(installed.has(mesh)){lampVertices+=mesh.userData.draftLeftLampVertices||0;return;}installed.add(mesh);
   const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   const isLamp=m=>model==='911-gt3-r'?/lights_glass|carbon_fiber_lights/i.test(m.name):
    model==='clk-gtr'?/redglass|clearglass/i.test(m.name):
    ['tail','tail-lens'].includes(m.userData.surfaceRole)||(/tail|rear.?light|^lights$/i.test(m.name))||(m.color?.r>m.color?.g*2.5&&m.color?.r>m.color?.b*2.5&&m.emissiveIntensity>0);
   if(!materials.some(isLamp))return;
   const transform=new THREE.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld),positions=mesh.geometry.attributes.position,point=new THREE.Vector3();let count=0,hasRearLamp=false;
   for(let i=0;i<positions.count;i++){point.fromBufferAttribute(positions,i).applyMatrix4(transform);if(Math.abs(point.x)>.3&&point.z>length*.32&&point.y>=lampBand[0]&&point.y<=lampBand[1]){hasRearLamp=true;if(point.x<0)count++;}}
   if(!hasRearLamp)return;lampVertices+=count;mesh.userData.draftLeftLampVertices=count;
   const patch=material=>{
    if(!isLamp(material))return material;
    const copy=material.clone(),compile=material.onBeforeCompile,key=material.customProgramCacheKey();
    copy.onBeforeCompile=(shader,renderer)=>{compile.call(copy,shader,renderer);shader.uniforms.draftLeftPulse=pulse;shader.uniforms.draftLampSide=side;shader.uniforms.draftLampTransform={value:transform};shader.uniforms.draftLampBounds={value:new THREE.Vector3(length*.32,lampBand[0],lampBand[1])};
     shader.vertexShader='varying vec3 vDraftLampLocal;uniform mat4 draftLampTransform;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDraftLampLocal=(draftLampTransform*vec4(transformed,1.0)).xyz;');
     shader.fragmentShader='varying vec3 vDraftLampLocal;uniform vec3 draftLampBounds;uniform float draftLeftPulse;uniform float draftLampSide;\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','float lampMask=step(.3,vDraftLampLocal.x*draftLampSide)*step(draftLampBounds.x,vDraftLampLocal.z)*step(draftLampBounds.y,vDraftLampLocal.y)*step(vDraftLampLocal.y,draftLampBounds.z);\noutgoingLight=mix(outgoingLight,vec3(2.4,.50,.018),lampMask*draftLeftPulse);\n#include <opaque_fragment>');};
    copy.customProgramCacheKey=()=>key+'-rear-indicator-v4';return copy;
   };
   mesh.material=Array.isArray(mesh.material)?materials.map(patch):patch(mesh.material);
  });
 }
 let current;
 return {update(direction,strength=1){
  if(direction)install();
  pulse.value=direction?Number(strength):0;
  side.value=direction==='right'?1:-1;
  world.indicatorLampVertices=lampVertices;
  return pulse.value*side.value;
 }};
}
