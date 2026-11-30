import * as THREE from 'three';
import {World} from '../adas/world.js';
import {loadClayModels} from '../adas/traffic-clay-models.js';
import {RoundedBoxGeometry} from '../adas/RoundedBoxGeometry.js';
import {driverCamera,projectRoadPoint} from './projection.mjs';
import {sizes,boardGeometry} from './model.mjs';

export async function createHUDStage(canvas){
  const models=await loadClayModels(),ego=models[0].root.clone(true);
  const world=await World.create(canvas,ego,{width:1280,height:720,aspectRatio:16/9,palette:'balanced'});
  const traffic=new THREE.Group();traffic.name='HUD shared ADAS traffic models';world.scene.add(traffic);
  const rearLens=new THREE.BoxGeometry(.32,.046,.026);
  const rearFinish=new THREE.MeshStandardMaterial({color:'#983e4b',emissive:'#be3445',emissiveIntensity:.65,roughness:.48});
  const cars=[{model:2,lane:0,z:-28},{model:0,lane:1,z:-16},{model:1,lane:1,z:-72},{model:0,lane:0,z:-110},{model:1,lane:-2,z:-44}].map((spec,i)=>{
    const root=models[spec.model].root.clone(true);root.visible=true;root.name=`HUD traffic ${i+1}`;
    root.traverse(mesh=>{if(!mesh.isMesh)return;mesh.material=mesh.material.clone();mesh.material.color.set(i===0?'#d5dce3':i===1?'#6d8296':'#a8b3be');mesh.material.roughness=.42;mesh.material.metalness=.22;});
    for(const side of [-1,1]){
      const rear=new THREE.Mesh(rearLens,rearFinish);rear.position.set(side*.52,.67,models[spec.model].length/2+.023);root.add(rear);
    }
    traffic.add(root);return {root,...spec};
  });
  const cockpit=new THREE.Group();cockpit.name='HUD modeled dashboard';world.scene.add(cockpit);
  const dashMaterial=new THREE.MeshPhysicalMaterial({color:'#161c24',roughness:.62,metalness:.08,clearcoat:.15});
  const dash=new THREE.Mesh(new RoundedBoxGeometry(4.6,.30,1.7,4,.14),dashMaterial);dash.position.set(0,.12,.10);cockpit.add(dash);
  const wheel=new THREE.Mesh(new THREE.TorusGeometry(.33,.032,12,64),new THREE.MeshStandardMaterial({color:'#0b1119',roughness:.58}));wheel.position.set(-.46,.30,.85);wheel.rotation.x=-.25;cockpit.add(wheel);
  const extras=new THREE.Group();extras.name='HUD modeled street lights';world.scene.add(extras);
  const metal=new THREE.MeshStandardMaterial({color:'#62717e',roughness:.5,metalness:.4}),lampMaterial=new THREE.MeshStandardMaterial({color:'#e3ecf4',emissive:'#d8edff',emissiveIntensity:1.1});
  for(let z=-12;z>-250;z-=28)for(const side of [-1,1]){
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.08,7,8),metal);pole.position.set(side*12.4,3.5,z);extras.add(pole);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(1.9,.10,.12),metal);arm.position.set(side*11.5,6.95,z);extras.add(arm);
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(.85,.055,.32),lampMaterial);lamp.position.set(side*10.8,6.84,z);extras.add(lamp);
    const light=new THREE.PointLight('#a8cfff',12,16,2);light.position.set(side*10.8,6.4,z);extras.add(light);
  }
  let config=null,signature='',dashMeshes=[],distance=0,leadZ=-28,disposed=false;
  function setCamera(p,width,height){const c=driverCamera(p);world.camera.clearViewOffset();world.camera.near=.1;world.camera.far=1500;world.camera.fov=c.fov;world.camera.aspect=width/height;world.camera.position.set(c.x,c.y,c.z);world.cameraAim.set(c.x,c.y-Math.sin(c.tilt)*60,c.z-Math.cos(c.tilt)*60);world.camera.lookAt(world.cameraAim);world.camera.updateProjectionMatrix();world.camera.updateMatrixWorld(true);}
  function setPose(){if(!config)return;const c=driverCamera(config),deck=config.scene==='highway'?8.5:0;traffic.visible=config.traffic;
    for(const [i,car]of cars.entries()){
      const travel=i===0?Math.sin(distance*.018)*2:i===1?(distance*.16)%100:((distance*(.08+i*.025))%140);
      car.root.position.set(c.x+car.lane*3.7,deck+.025,car.z+travel);car.root.rotation.y=car.lane<0?Math.PI:0;
    }
    leadZ=cars[0].root.position.z;cockpit.position.set(c.x,deck,0);extras.position.y=deck;
    for(const item of dashMeshes)item.mesh.position.z=item.z+(distance%10);
  }
  async function configure(p){
    if(disposed)throw Error('3D 场景已关闭。');config={...p};const key=JSON.stringify([p.scene,p.time,p.buildings,p.trees,p.traffic,p.size]);
    if(key===signature)return;
    const state={id:p.scene==='highway'?'03':'02',mode:p.time==='day'?'light':'dark',laneCount:6,cameraView:'low',vehicle:false,parkedCars:false,buildings:p.buildings,trees:p.trees,waterfront:false,roadworks:false};
    for(const item of dashMeshes)item.mesh.position.z=item.z;
    if(!world.state)await world.prepareInitialScene(state);world.update(state,{deferRender:true});world.roadGuidance.enabled=false;
    const [outputWidth,outputHeight]=sizes[p.size];world.setResolution(1280,Math.round(1280*outputHeight/outputWidth));setCamera(p,world.width,world.height);
    const night=p.time==='night';
    world.sky.material.uniforms.top.value.set(night?'#0e1a2d':'#86a8c0');world.sky.material.uniforms.bottom.value.set(night?'#3b4b60':'#d0d9df');
    world.scene.fog.color.copy(world.sky.material.uniforms.bottom.value);world.scene.fog.near=70;world.scene.fog.far=260;
    world.mat.road.color.set(night?'#202c3a':'#55616d');world.mat.road.roughness=.6;world.mat.road.metalness=.12;
    world.hemi.intensity=night?.72:1.2;world.sun.intensity=night?1.05:2.7;world.fill.intensity=night?.35:.6;
    for(const light of extras.children.filter(o=>o.isPointLight))light.intensity=night?12:0;
    extras.visible=p.buildings||p.scene==='highway';
    dashMeshes=[];world.root.traverse(mesh=>{if(mesh.userData.laneDash)dashMeshes.push({mesh,z:mesh.position.z});});
    distance=0;setPose();world.reflectionSceneRoot=null;world.renderer.shadowMap.needsUpdate=true;
    await world.prepareScene();world.renderPreparedFrame();signature=key;
    canvas.dataset.engine='ADAS World / Three.js';canvas.dataset.scene=state.id;canvas.dataset.camera='driver';canvas.dataset.ready='true';
    const c=driverCamera(p),deck=p.scene==='highway'?8.5:0,point=new THREE.Vector3(c.x,deck+.05,-10).project(world.camera),g=boardGeometry(p);
    const actual=[((point.x+1)/2*g.width-g.x)/g.scale,((1-point.y)/2*g.height-g.y)/g.scale],expected=projectRoadPoint(p,[c.x,deck+.05,-10]);
    canvas.dataset.projectionError=Math.hypot(actual[0]-expected[0],actual[1]-expected[1]).toFixed(4);canvas.dataset.modelCount=cars.length;
  }
  function render(dt=0,speed=0){if(!config||disposed)return;distance+=Math.min(.15,dt)*speed/3.6;setPose();world.renderFrame(true);}
  async function capture(width,height){if(!config||!signature)throw Error('3D 场景还在准备中，请稍后重试。');const previous=[world.width,world.height];try{world.setResolution(width,height);setCamera(config,width,height);world.renderFrame();const copy=document.createElement('canvas');copy.width=width;copy.height=height;copy.getContext('2d').drawImage(canvas,0,0);return copy;}finally{world.setResolution(...previous);setCamera(config,...previous);world.renderFrame();}}
  function dispose(){disposed=true;world.stopCameraMotion();world.stopEnvironmentMotion();world.stopLayoutMotion();const geometries=new Set(),materials=new Set();world.scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)materials.add(m);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());world.composer.dispose();world.env.dispose();world.renderer.dispose();}
  return {configure,render,capture,dispose,get leadZ(){return leadZ;},get distance(){return distance;},get ready(){return !!signature;}};
}
