import {boardGeometry} from './model.mjs';
// A single driver camera is shared by the ADAS World and exported AR artwork.
export function driverCamera(p){return {x:p.scene==='highway'?0:1.85,y:(p.scene==='highway'?8.5:0)+1.6,z:2.4,tilt:.04,fov:58};}
export function projectRoadPoint(p,[x,y,z]){
  const camera=driverCamera(p),g=boardGeometry(p),dy=y-camera.y,dz=z-camera.z;
  const depth=-dy*Math.sin(camera.tilt)-dz*Math.cos(camera.tilt),up=dy*Math.cos(camera.tilt)-dz*Math.sin(camera.tilt);
  const focal=g.height/(2*Math.tan(camera.fov*Math.PI/360));
  return [(g.width/2+(x-camera.x)*focal/depth-g.x)/g.scale,(g.height/2-up*focal/depth-g.y)/g.scale].map(v=>Math.round(v*100)/100);
}
export function roadProjection(p,{leadZ=-28,phase=0}={}){
  const camera=driverCamera(p),deck=p.scene==='highway'?8.5:0;
  const point=(x,y,z)=>projectRoadPoint(p,[camera.x+x,deck+y,z]);
  const left=[],right=[];for(let i=0;i<=16;i++){const z=-4.8-i*1.3;left.push(point(-1.38,.055,z));right.push(point(1.38,.055,z));}
  const chevrons=[0,1,2,3].map(i=>{const z=-6.5-i*4.2-(phase%1)*4.2;return [point(-.84,.065,z),point(0,.065,z-1.8),point(.84,.065,z),point(.65,.065,z+.65),point(0,.065,z-.85),point(-.65,.065,z+.65)];});
  const boxA=point(-1.18,1.75,leadZ+2.4),boxB=point(1.18,.08,leadZ+2.4);
  const dots=[];for(let i=0;i<21;i++){const z=-5.4-i*1.05-(phase%1)*1.05;for(const side of [-1,1]){const center=point(side*1.27,.06,z),edge=point(side*1.27+.045,.06,z);dots.push({x:center[0],y:center[1],radius:Math.max(1.1,Math.abs(edge[0]-center[0])),opacity:.85-i*.025});}}
  const bands=Array.from({length:8},(_,i)=>{const z=-5.7-i*2.35-(phase%1)*2.35;return [point(-1.28,.06,z),point(1.28,.06,z),point(1.28,.06,z-.38),point(-1.28,.06,z-.38)];});
  const roadGlyph=[[-.24,-6.5],[-.24,-8.3],[-.65,-8.3],[0,-9.6],[.65,-8.3],[.24,-8.3],[.24,-6.5]].map(([x,z])=>point(x,.07,z));
  const direction=p.direction==='left'?-1:p.direction==='right'?1:0,anchorX=direction*2.7,anchorZ=-15;
  const floating={tip:point(anchorX,direction?2.5:3.3,anchorZ),ground:point(anchorX,.07,anchorZ),ring:Array.from({length:33},(_,i)=>{const angle=i/32*Math.PI*2;return point(anchorX+Math.cos(angle)*.55,.07,anchorZ+Math.sin(angle)*.55);})};
  return {left,right,chevrons,dots,bands,roadGlyph,floating,leadZ,box:{x:boxA[0],y:boxA[1],width:boxB[0]-boxA[0],height:boxB[1]-boxA[1]},vanishing:point(0,1.6,-10000)};
}
export const pointsPath=points=>points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
