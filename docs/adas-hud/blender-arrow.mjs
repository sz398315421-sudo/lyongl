import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {boardGeometry,presets,sizes} from './model.mjs';

export const blenderClips={all:{start:0,end:445},straight:{start:0,end:149},uturn:{start:175,end:324},return:{start:325,end:445}};

export async function createBlenderArrow(canvas){
  const [gltf,response]=await Promise.all([
    new GLTFLoader().loadAsync(new URL('./assets/blender/arrow.glb',import.meta.url).href),
    fetch(new URL('./assets/blender/motion.json',import.meta.url))
  ]);
  if(!response.ok)throw Error('箭头动画数据加载失败。');
  const motion=await response.json();
  const source=document.createElement('canvas');
  const renderer=new THREE.WebGLRenderer({canvas:source,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(1920,720,false);renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NoToneMapping;
  const scene=new THREE.Scene();
  const fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(motion.camera.horizontalFov/2)*720/1920));
  const camera=new THREE.PerspectiveCamera(fov,1920/720,.1,1500);
  camera.position.fromArray(motion.camera.position);camera.quaternion.fromArray(motion.camera.quaternion);
  scene.add(new THREE.HemisphereLight('#cdefff','#102231',1.1));
  const key=new THREE.DirectionalLight('#b8efff',1.6);key.position.set(-6,7,-15);scene.add(key);
  const fill=new THREE.DirectionalLight('#3984ff',.8);fill.position.set(9,-1,-22);scene.add(fill);
  const materials=[],colors=[];
  gltf.scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const attribute=mesh.geometry.getAttribute('color');
    if(attribute)colors.push({attribute,original:attribute.array.slice()});
    for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material]))materials.push({material,emissive:material.emissive.clone()});
    mesh.frustumCulled=false;
  });
  const arrows=Array.from({length:5},()=>{
    const root=new THREE.Group(),body=gltf.scene.clone(true);root.add(body);scene.add(root);return {root,body};
  });
  const ctx=canvas.getContext('2d');let color='';
  function renderRaw(p){
    if(color!==p.color){
      color=p.color;
      for(const {attribute,original}of colors){
        for(let i=0;i<attribute.count;i++){
          const n=i*attribute.itemSize,r=original[n],g=original[n+1],b=original[n+2],l=r*.21+g*.6+b*.19;
          attribute.setXYZ(i,color==='cyan'?r:color==='white'?l:l*.45,color==='cyan'?g:l,color==='cyan'?b:color==='white'?l:l*.65);
        }attribute.needsUpdate=true;
      }
      for(const {material,emissive}of materials){material.emissive.copy(emissive);if(color!=='cyan'){const l=emissive.r*.21+emissive.g*.6+emissive.b*.19;material.emissive.setRGB(color==='white'?l:l*.45,l,color==='white'?l:l*.65);}}
    }
    const index=Math.max(0,Math.min(445,Math.round(p.blenderFrame??212)));
    motion.frames[index].forEach((pose,i)=>{
      const {root,body}=arrows[i];root.position.fromArray(pose.p);root.quaternion.fromArray(pose.q);root.scale.fromArray(pose.s);
      body.scale.z=(p.arrowDepth??100)/100;
    });
    renderer.render(scene,camera);
    canvas.dataset.frame=String(index+1);canvas.dataset.ready='true';
    canvas.dataset.visibleArrows=String(motion.frames[index].filter(pose=>pose.s[0]>.01).length);
  }
  function render(p){
    const [w,h]=sizes[p.size];if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.clearRect(0,0,w,h);if(!p.layers.lanes)return;
    renderRaw(p);
    const g=boardGeometry(p),[x,y]=p.positions.lanes,[bx,by]=presets[p.preset].positions.lanes,s=p.scale/100;
    ctx.save();ctx.globalAlpha=p.brightness/100;
    ctx.translate(g.x+g.scale*(x-s*bx),g.y+g.scale*(y+p.offset-s*by));ctx.scale(g.scale*s,g.scale*s);
    ctx.drawImage(source,0,180,1920,720);ctx.restore();
  }
  return {render,rawImage(p){renderRaw(p);return source.toDataURL('image/png');},dispose(){renderer.dispose();},motion};
}
