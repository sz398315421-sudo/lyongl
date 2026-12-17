import * as THREE from 'three';
const LANE=3.7,JUNCTION_Z=-40;
const ARROW_LIFT=.039,CITY_ARROW_LENGTH=4.5;
const mirror=shape=>shape.map(([u,v])=>[-u,v]).reverse();
// Local arrow outlines: u is lateral (right), v is forward from the tail, metres.
// GB 5768.3-2025, 5.13 / figure 43: 6m urban/ramp arrows,
// .30m shaft, 2.40m straight head, 45-degree turn branches. Dimensions in metres.
const LEFT=[[-.15,0],[.15,0],[.15,3.9],[-1.05,5.1],[-1.05,6],[-1.45,4.3],[-1.05,2.8],[-1.05,3.9],[-.15,3.0]];
const STRAIGHT_LEFT=[[-.15,0],[.15,0],[.15,3.6],[.45,3.6],[0,6],[-.45,3.6],[-.15,3.6],[-.15,1.6],[-.95,2.4],[-.95,3.4],[-1.35,1.8],[-.95,.3],[-.95,1.2],[-.15,.4]];
const MERGE_LEFT=[[-.15,0],[.15,0],[.14,.9],[.07,1.7],[-.08,2.5],[-.3,3.2],[-.02,3.32],[-1.2,6],[-1.34,3.0],[-.59,3.12],[-.38,2.42],[-.23,1.65],[-.16,.88]];
const ARROW_SHAPES={
 straight:[[-.15,0],[.15,0],[.15,3.6],[.45,3.6],[0,6],[-.45,3.6],[-.15,3.6]],
 left:LEFT,right:mirror(LEFT),straightLeft:STRAIGHT_LEFT,straightRight:mirror(STRAIGHT_LEFT),mergeLeft:MERGE_LEFT
};

// Centre the complete road symbol, including its branch, within its lane.
// Junctions use the 4.5m urban family (GB 5768.3-2025 figure 45).
function arrowOutline(arrow){
 const scale=arrow.scale??1,shape=ARROW_SHAPES[arrow.kind],xs=shape.map(p=>p[0]),mid=(Math.min(...xs)+Math.max(...xs))/2;
 return shape.map(([u,v])=>[(u-mid)*scale,v*scale]);
}
// Chosen traffic assignment, not a universal rule for every three-lane junction.
// The first head is 3m before the stop line; repeat 37.5m upstream at the solid-lane entry.
function arrowPlan(id){
 const cross=id==='05',approaches=[
  {heading:[0,-1],stop:17.45,kinds:cross?['left','straight','straightRight']:['left','left','right']},
  {heading:[-1,0],stop:17.25,kinds:cross?['left','straight','straightRight']:['left','straight','straight']},
  {heading:[1,0],stop:17.25,kinds:cross?['left','straight','straightRight']:['straight','straight','straightRight']}
 ];
 if(cross)approaches.push({heading:[0,1],stop:17.45,kinds:['left','straight','straightRight']});
 const arrows=[];
 for(const {heading:[hx,hz],stop,kinds}of approaches)for(const repeat of [0,37.5])kinds.forEach((kind,lane)=>{
  const offset=LANE*(lane+.5),d=stop+3+CITY_ARROW_LENGTH/2+repeat,x=-hx*d-hz*offset,z=JUNCTION_Z-hz*d+hx*offset;
  arrows.push({kind,scale:.75,lane:['inner','middle','outer'][lane],heading:[hx,hz],center:[x,z],tail:[x-hx*CITY_ARROW_LENGTH/2,z-hz*CITY_ARROW_LENGTH/2],far:Math.abs(x)<15.1&&z< -50});
 });
 return arrows;
}
function rampArrowPlan(id){
 const arrows=[];
 if(id==='06'){
  // Mainline choice before the exit opens: straight / straight / straight-or-exit.
  for(const z of [0,30,60])for(const [i,x]of [-3.7,0,3.7].entries())arrows.push({kind:i===2?'straightRight':'straight',lane:String(i+1),heading:[0,-1],center:[x,z],tail:[x,z+3],far:false});
 }else{
  // Incoming branch bends left into the mainline; never paint a perpendicular turn.
  for(const q of [40,52])for(const offset of [-1.85,1.85]){
   const slope=.018*q,n=Math.sqrt(1+slope*slope),hx=-slope/n,hz=-1/n,x=1.85+.009*q*q-hz*offset,z=q-60+hx*offset;
   arrows.push({kind:'mergeLeft',lane:offset<0?'inner':'outer',heading:[hx,hz],center:[x,z],tail:[x-hx*3,z-hz*3],far:true});
  }
 }
 return arrows;
}
function pushTriangle(position,a,b,c){
 // Face upward regardless of the outline winding.
 if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<0)[b,c]=[c,b];
 position.push(...a,...b,...c);
}
function flatGeometry(position,mask){
 const geometry=new THREE.BufferGeometry(),count=position.length/3;
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(Array.from({length:count},()=>[0,1,0]).flat(),3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(count*2),2));
 // Marks as paint for World.prepareStructureOffsets: it stays put and fades.
 geometry.setAttribute('structurePaintMask',new THREE.Float32BufferAttribute(new Float32Array(count).fill(mask),1));
 return geometry;
}
function arrowGeometry(arrows,y,mask){
 const position=[];
 for(const arrow of arrows){
  const {heading:[hx,hz],tail:[tx,tz]}=arrow,shape=arrowOutline(arrow),world=shape.map(([u,v])=>[tx-hz*u+hx*v,y,tz+hx*u+hz*v]);
  for(const [a,b,c]of THREE.ShapeUtils.triangulateShape(shape.map(([u,v])=>new THREE.Vector2(u,v)),[]))pushTriangle(position,world[a],world[b],world[c]);
 }
 return flatGeometry(position,mask);
}
function paintMaterial(world,transparent,factor){
 // Same shader hooks and color family as World road paint.
 const source=world.mat.white,material=source.clone();
 material.onBeforeCompile=source.onBeforeCompile;material.customProgramCacheKey=source.customProgramCacheKey;material.defaultAttributeValues=source.defaultAttributeValues;
 material.transparent=transparent;material.depthWrite=!transparent;material.polygonOffset=true;material.polygonOffsetFactor=factor;material.polygonOffsetUnits=factor*2;
 return material;
}

function flatMesh(geometry,material,name){const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=false;mesh.receiveShadow=false;mesh.name=name;return mesh;}

export function addRoadSymbols(world,id){
 const plan=['05','08'].includes(id)?arrowPlan(id):rampArrowPlan(id);
 for(const far of [false,true]){
  const arrows=plan.filter(a=>a.far===far);
  if(!arrows.length)continue;
  const paint=paintMaterial(world,true,-3);
  paint.opacity=.72;
  const mesh=flatMesh(arrowGeometry(arrows,ARROW_LIFT,Number(far)),paint,'road-arrows');
  mesh.userData.roadSymbol=true;
  world.root.add(mesh);
 }
}
