import * as THREE from 'three';
import {ROADWORKS_CONE_SPACING as coneSpacing, ROADWORKS_TAPER_INTERVALS as taperIntervals} from './roadworks-traffic.js';
const laneWidth=3.7;
const obstacleDepth = coneSpacing * taperIntervals + 8;

export function roadworksAssembly(world, obstacle) {
 // Build the same cones and service truck used by Road, at deck height.
 const root = world.root;
 const zone = world.roadworkZone;
 const assembly = new THREE.Group();
 try {
  world.root = assembly;
  world.roadworks(3 * laneWidth, {
   additionalClosedWidth: laneWidth,
   coneSpacing,
   taperIntervals,
   truckZ: -10 - obstacleDepth,
   serviceTruck: obstacle === 'cones',
  });
  if (obstacle === 'barrier') {
   const z = -10 - obstacleDepth;
   for (const x of [-.18, 1.85, 3.88]) {
    world.box(1.94, .26, .68, x, .15, z, 'cone', .06);
    world.box(1.94, .64, .36, x, .56, z, 'cone', .06);
    world.box(1.66, .14, .025, x, .69, z + .19, 'white', .02);
   }
  }
 } finally {
  world.root = root;
  world.roadworkZone = zone;
 }
 assembly.name = 'elevated-roadworks-' + obstacle;

 return assembly;
}
const laneHighlightLength = 184;
const laneHighlightRear = 44;

function createTargetLane(root) {
 const material = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, toneMapped: false,
  uniforms: {opacity: {value: 0}, ink: {value: new THREE.Color('#4caeff')}},
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;
   uniform float opacity;
   uniform vec3 ink;
   void main(){
    float distanceFade=1.-smoothstep(.57,1.,v.y);
    gl_FragColor=vec4(ink,opacity*distanceFade*.12);
    #include <colorspace_fragment>
   }`,
 });
 const mesh = new THREE.Mesh(new THREE.PlaneGeometry(laneWidth, laneHighlightLength), material);
 mesh.name = 'lane-change-lane';
 mesh.rotation.x = -Math.PI / 2;
 mesh.renderOrder = 1;
 root.add(mesh);
 return mesh;
}

function createLaneChangeTarget(root) {
 const material = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, toneMapped: false,
  uniforms: {
   opacity: {value: 0}, rimWeight: {value: 0}, selected: {value: 0},
   neutralInk: {value: new THREE.Color('#c3c9d0')},
  },
  vertexShader: 'varying vec2 v;void main(){v=uv.yx;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;
   uniform float opacity, rimWeight, selected;
   uniform vec3 neutralInk;
   void main(){
    vec2 t=(v-.5)*vec2(4.9,2.8);
    vec2 q=abs(t)-(vec2(2.45,1.4)-vec2(.4));
    float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.34;
    float aa=max(fwidth(d),.001);
    float fill=1.-smoothstep(-aa,aa,d);
    float edge=(1.-smoothstep(.02-aa,.02+aa,abs(d+.02)))*fill;
    float rimAlpha=rimWeight*(mix(.18,.28,selected)+.0175);
    gl_FragColor=vec4(neutralInk,opacity*(.12*fill+rimAlpha*edge));
    #include <colorspace_fragment>
   }`,
 });
 const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
 mesh.name = 'lane-change-target';
 mesh.rotation.x = -Math.PI / 2;
 mesh.renderOrder = 2;
 root.add(mesh);
 return mesh;
}

export function createLaneTargets(root){
 const targetLane=createTargetLane(root),targetSlot=createLaneChangeTarget(root);
 targetLane.userData.displayOverlay=targetSlot.userData.displayOverlay=true;
 let model;
 return (car,frame)=>{
  if(!frame.targetSlot){targetLane.visible=targetSlot.visible=false;return}
  if(model!==car){
   model=car;
   const rotation=car.rotation.clone();car.rotation.set(0,0,0);
   const {x: width, z: length}=new THREE.Box3().setFromObject(car).getSize(new THREE.Vector3());
   car.rotation.copy(rotation);
     // Preserve the car's aspect ratio in the visible footprint, with 16% clearance.
     targetSlot.scale.set(width * 1.16 / (1 - .12 / 2.8), length * 1.16 / (1 - .12 / 4.9), 1);

  }
  const base={carPosition:car.position};
    const {x, z, opacity, rim, selected} = frame.targetSlot;
    targetLane.visible = frame.laneHighlight > 0;
    targetLane.position.set(x, base.carPosition.y + .002, base.carPosition.z + laneHighlightRear - laneHighlightLength / 2);
    targetLane.material.uniforms.opacity.value = frame.laneHighlight;
    targetSlot.visible = opacity > 0;
    targetSlot.position.set(x, base.carPosition.y + .045, base.carPosition.z + z);
    const uniforms = targetSlot.material.uniforms;
    uniforms.opacity.value = opacity;
    uniforms.rimWeight.value = rim;
    uniforms.selected.value = selected;

 };
}
