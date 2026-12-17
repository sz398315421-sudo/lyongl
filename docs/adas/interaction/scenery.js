// Recycle the scenery, keeping the ego and its camera at the authored origin.
// Compute offsets from the saved pose so rewinding gives the same frame.
export function createScenery(world){
 let root,groups=[],marks=[],copies=[];
 function reset(){
  for(const {items} of groups)for(const {mesh,z} of items)mesh.position.z=z;
  for(const {mesh,z} of marks)mesh.position.z=z;
  for(const clone of copies)clone.removeFromParent();
  groups=[];marks=[];copies=[];root=null;world.drivingDistance=0;
 }
 function bind(){
  reset();root=world.root;
  const map=new Map();
  const record=mesh=>({mesh,z:mesh.position.z});
  function add(mesh,key){
   if(!map.has(key))map.set(key,[]);
   map.get(key).push(record(mesh));
  }
  for(const m of root.children){
   if(m.userData.environmentKey)add(m,m.userData.environmentKey);
   if(m.userData.laneDash)marks.push(record(m));
  }
  for(const m of world.vegetation?.children||[])add(m,m.uuid);
  for(const items of map.values()){
   const z=items.reduce((sum,m)=>sum+m.z,0)/items.length;
   const twins=items.map(({mesh})=>{
    const twin=mesh.clone(true);twin.position.z-=210;mesh.parent.add(twin);copies.push(twin);
    return record(twin);
   });
   groups.push({items,z},{items:twins,z:z-210});
  }
 }
 return {reset,seek(distance){
  if(root!==world.root)bind();
  for(const {items,z} of groups){
   const offset=distance-420*Math.max(0,Math.ceil((z+distance-65)/420));
   for(const item of items)item.mesh.position.z=item.z+offset;
  }
  for(const item of marks)item.mesh.position.z=item.z+distance%10;
  world.drivingDistance=distance;
 }};
}
