import {createRun,catalogue,coast,rng,roadHandoff} from './run.js';
import {overlaps} from './parking-kinematics.js';
import {occupiedParkingBays} from '../parked-vehicles.js';
import {parkingBayRows,parkingBaySize} from '../parking-layout.js';
import assert from 'node:assert/strict';

const bays=[-1,1].flatMap(side=>parkingBayRows.map(z=>({x:side*parkingBaySize.centerX,z,width:parkingBaySize.length,depth:parkingBaySize.width})));
const occupied=occupiedParkingBays(bays);
const parked=occupied.map(c=>({...c,width:2.1,length:4.75,yaw:Math.PI/2}));
const columns=[-7.45,7.45].flatMap(x=>[-1.8,-12.6].map(z=>({x,z,width:.78,length:.78,yaw:0})));
const lengths=[4.85,4.54,4.8,4.592,4.72,4.94,4.95,4.96];
const count=Number(process.argv[2]||120);
let failures=0;
function check(f,vehicle,obstacles,run,t){
 const bodies=[{...f,...vehicle,id:'ego'},...f.traffic.filter(c=>(c.growth??1)>.9).map(c=>({...c,width:2.1,length:4.75,z:c.z+(f.target||run.scene==='junction'?0:f.z)}))];
 assert.ok(f.speed>=-1e-6&&Number.isFinite(f.x+f.z+f.yaw+f.speed));
 for(const [i,b] of bodies.entries()){
  assert.ok(Number.isFinite(b.x+b.z+b.yaw));
  for(const o of [...bodies.slice(i+1),...obstacles])if(Math.abs(b.z-o.z)<7&&Math.abs(b.x-o.x)<7&&overlaps(b,o,0))throw Error([t,b.id,o.id,b.x,b.z,o.x,o.z].join(' '));
 }
}
for(const [scene,events] of Object.entries(catalogue))for(const event of Object.keys(events)){
 let fail=0,blocked=0,max=0,red=0,amber=0;
 for(let i=1;i<=count;i++){
  try{
   const vehicle={width:2.1,length:lengths[i%8]},obstacles=scene==='parking'?[...parked,...columns]:scene==='outdoor'?parked:[];
   const run=createRun({scene,event,vehicle,layout:{bays,occupied,obstacles},lanes:i%2?6:4,side:i%2?'right':'left',seed:i*31337,tee:i%3===0});
   max=Math.max(max,run.duration);
   if(event==='works'&&i%3===0){
    const initial=run.sample(2);
    run.setTraffic(2,false);
    assert.equal(run.sample(2).traffic.length,0);
    assert.ok(Math.abs(initial.distance-run.sample(2).distance)<.05);
    run.setTraffic(4,true);
    assert.equal(run.sample(3).workTraffic,false);
    assert.equal(run.sample(4).workTraffic,true);
   }
   if(scene==='road'){
    let at=i%7+.5;
    const pending=roadHandoff(run,at);
    if(pending.release)at=pending.release;
    const {carry}=roadHandoff(run,at),current=run.sample(at);
    assert.ok(carry&&Math.abs(current.x-carry.x)+Math.abs(current.z+carry.distance)<1e-5);
    assert.equal(current.lamp>0&& !current.signal,false);
   }
   const start=JSON.stringify(run.sample(0));
   let f;
   const cones=(run.cones??[]).map(c=>({...c,z:-c.station,yaw:0,width:.35,length:.35,id:'cone'}));
   for(let j=0;j<=Math.ceil(run.duration*20);j++){
    f=run.sample(j/20);
    check(f,vehicle,[...obstacles,...cones],run,j/20);
    if(f.traffic.some(c=>c.cutInColor==='red'))red++;
    if(f.traffic.some(c=>c.cutInColor==='yellow'))amber++;
   }
   if(f.target)assert.ok(f.gear==='P'&&Math.hypot(f.x-f.target.x,f.z-f.target.z)<.01);
   if(f.laneChange?.waiting||f.rampMerge?.strategy==='wait'||f.speed<.01)blocked++;
   assert.equal(JSON.stringify(run.sample(0)),start);
  }catch(e){if(fail++<2)console.log(scene,event,i,e.message.slice(0,180));failures++}
 }
 console.log(scene,event,{count,max,fail,blocked,red,amber});
}
let elapsed=0,rounds=0,carry=null;
const rand=rng(93345);
while(elapsed<1800){
 const event=rand()<.5?'lanechange':'cutin',seed=Math.floor(rand()*2**32);
 const vehicle={width:2.1,length:4.96},run=createRun({scene:'road',event,seed,carry,vehicle});
 const wait=5+10*rand(),cruise=coast(run);
 for(let j=0;j<=Math.floor((run.duration+wait)*20);j++){
  const t=j/20,f=t<=run.duration?run.sample(t):cruise(t-run.duration);
  try{check(f,vehicle,[],run,t)}catch(e){console.error(rounds,event,e.message);failures++;break}
 }
 carry=cruise(wait);
 elapsed+=run.duration+wait;rounds++;
}
console.log({elapsed,rounds,failures,speed:carry.speed,cars:carry.traffic.length});
if(failures)process.exitCode=1;
