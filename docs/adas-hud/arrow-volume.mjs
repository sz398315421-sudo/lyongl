import {driverCamera,projectRoadPoint} from './projection.mjs';

const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalize=v=>{const length=Math.hypot(...v)||1;return v.map(n=>n/length);};
const arc=(x,y,r,start,end,steps=10)=>Array.from({length:steps+1},(_,i)=>{const a=start+(end-start)*i/steps;return [x+r*Math.cos(a),y+r*Math.sin(a)];});
const profiles=new Map();
export function arrowProfile(direction='straight'){
  if(profiles.has(direction))return profiles.get(direction).map(v=>[...v]);
  let points;
  if(direction==='straight')points=[[-.24,-.7],[.24,-.7],[.24,.10],[.67,.10],[0,.88],[-.67,.10],[-.24,.10]];
  else if(direction==='chevron')points=[[-.72,-.25],[0,.30],[.72,-.25],[.72,.04],[0,.59],[-.72,.04]];
  else if(direction==='uturn')points=[[.48,-.68],...arc(0,.28,.48,0,Math.PI),[-.48,-.04],[-.83,-.04],[-.28,-.72],[.27,-.04],[-.08,-.04],...arc(0,.28,.08,Math.PI,0),[.08,-.68]];
  else points=[[-.60,-.70],...arc(-.10,.08,.50,Math.PI,Math.PI/2),[.42,.58],[.42,.95],[1.05,.38],[.42,-.19],[.42,.18],...arc(-.10,.08,.10,Math.PI/2,Math.PI),[-.20,-.70]].map(([x,y])=>[direction==='left'?-x:x,y]);
  points=points.filter((p,i)=>!i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>1e-7);
  const min=points.reduce((a,p)=>[Math.min(a[0],p[0]),Math.min(a[1],p[1])],[Infinity,Infinity]),max=points.reduce((a,p)=>[Math.max(a[0],p[0]),Math.max(a[1],p[1])],[-Infinity,-Infinity]);
  points=points.map(([x,y])=>[x-(min[0]+max[0])/2,y-(min[1]+max[1])/2]);
  const area=points.reduce((a,p,i)=>{const q=points[(i+1)%points.length];return a+p[0]*q[1]-q[0]*p[1];},0);
  if(area<0)points.reverse();profiles.set(direction,points);return points.map(v=>[...v]);
}
function insetPolygon(points,amount){return points.map((p,i)=>{
  const prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
  const before=normalize([p[0]-prev[0],p[1]-prev[1]]),after=normalize([next[0]-p[0],next[1]-p[1]]),a=[-before[1],before[0]],b=[-after[1],after[0]],bisector=normalize(add(a,b));
  const distance=Math.min(amount*2.6,amount/Math.max(.1,dot(bisector,a)));return add(p,bisector.map(v=>v*distance));
});}
function rotation([x,y,z],yaw,pitch,roll){
  const xr=x*Math.cos(roll)-y*Math.sin(roll),yr=x*Math.sin(roll)+y*Math.cos(roll);
  const yp=yr*Math.cos(pitch)-z*Math.sin(pitch),zp=yr*Math.sin(pitch)+z*Math.cos(pitch);
  return [xr*Math.cos(yaw)+zp*Math.sin(yaw),yp,-xr*Math.sin(yaw)+zp*Math.cos(yaw)];
}

// Closed, beveled extrusion in world meters. Every visible wall is projected
// through the same driver camera as the Three.js road and exported as a face.
export function arrowVolume(p,{kind='floating',direction=p.direction,z=-8.2}={}){
  const camera=driverCamera(p),deck=p.scene==='highway'?8.5:0,floating=kind==='floating';
  const side=direction==='left'?-1:direction==='right'?1:0;
  const center=floating?[camera.x+side*2.7,deck+(side?2.65:3.35),-13.5]:[camera.x,deck+.17,z];
  const depth=(floating?.48:direction==='chevron'?.15:.22)*(p.arrowDepth??100)/100,bevel=Math.min(floating?.07:.045,depth*.32);
  if(!floating)center[1]=deck+depth/2+.04;
  const points=arrowProfile(direction),inset=insetPolygon(points,bevel);
  const transform=([x,y,w])=>floating?add(center,rotation([x*1.12,y*1.12,w],side?side*-.48:-.44,.16,side*-.06)):[center[0]+x*(direction==='chevron'?.82:.95),center[1]+w,center[2]-y*(direction==='chevron'?1.2:1.6)];
  const front=inset.map(([x,y])=>transform([x,y,depth/2])),outer=points.map(([x,y])=>transform([x,y,depth/2-bevel])),back=points.map(([x,y])=>transform([x,y,-depth/2]));
  const light=normalize([-.45,.8,.9]),eye=[camera.x,camera.y,camera.z],faces=[];
  function face(vertices,role,normalOverride){
    const normal=normalOverride||normalize(cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0]))),centroid=vertices.reduce((sum,v)=>add(sum,v.map(n=>n/vertices.length)),[0,0,0]);
    if(dot(normal,sub(eye,centroid))<=0)return;
    const projected=vertices.map(v=>projectRoadPoint(p,v)),viewDepth=-(centroid[1]-camera.y)*Math.sin(camera.tilt)-(centroid[2]-camera.z)*Math.cos(camera.tilt);
    faces.push({points:projected,role,light:Math.max(0,dot(normal,light)),depth:viewDepth,normal});
  }
  const frontNormal=floating?normalize(rotation([0,0,1],side?side*-.48:-.44,.16,side*-.06)):[0,1,0];
  face(front,'front',frontNormal);
  face([...back].reverse(),'back',frontNormal.map(v=>-v));
  for(let i=0;i<points.length;i++){const j=(i+1)%points.length;face([back[i],back[j],outer[j],outer[i]],'side');face([outer[i],outer[j],front[j],front[i]],'bevel');}
  faces.sort((a,b)=>b.depth-a.depth);
  const visible=faces.flatMap(f=>f.points),bounds={left:Math.min(...visible.map(v=>v[0])),right:Math.max(...visible.map(v=>v[0])),top:Math.min(...visible.map(v=>v[1])),bottom:Math.max(...visible.map(v=>v[1]))};
  const shadow=points.map(([x,y])=>{const v=transform([x,y,-depth/2]),drop=v[1]-deck-.045;return projectRoadPoint(p,[v[0]+drop*.28,deck+.045,v[2]-drop*.5]);});
  const ground=projectRoadPoint(p,[center[0],deck+.055,center[2]]);
  const ring=Array.from({length:33},(_,i)=>{const a=i/32*Math.PI*2;return projectRoadPoint(p,[center[0]+Math.cos(a)*.58,deck+.055,center[2]+Math.sin(a)*.58]);});
  return {faces,bounds,shadow,ground,ring,depth,bevel,worldCenter:center};
}
