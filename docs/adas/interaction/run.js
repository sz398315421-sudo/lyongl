// All planning is in metres and seconds. Keep simulation coordinates independent
// of the wrapped road mesh, the render cadence, and the export resolution.
import {planAdjacentCutIn,planLiveCutIn} from './adjacent-cut-in.js';
import {planRoadLaneChange,continueTraffic} from './road-lane-change.js';
import {coordinateWorkZone,planRoadworksTraffic,planLiveWorkZone,ROADWORKS_CLEARED_DISTANCE,workZoneEdge,ROADWORKS_CONE_SPACING,ROADWORKS_CONE_START} from './roadworks-traffic.js';
import {planJunctionTurn} from './junction-left-turn.js';
import {createTrafficFeedback,feedbackFields} from './traffic-feedback.js';
import {planParkingInteraction} from './parking-interactions.js';
import {parkingVehicle,overlaps} from './parking-kinematics.js';
import {interactionCameraLift} from './interaction-camera.js';
import {requestedJunctionTiming,junctionLiftStart} from './junction-playback.js';
import {DRIVING_EVENT_SECONDS} from './interaction-duration.js';

export const catalogue={
 road:{cutin:'邻车切入',lanechange:'自主变道'},elevated:{works:'施工绕行'},
 ramp:{exit:'驶出时遇切入',merge:'入口汇流'},junction:{left:'路口左转'},
 parking:{'parking-yield':'会车让行','parking-taken':'车位被占'}
};
catalogue.outdoor=catalogue.parking;
export function rng(seed){
 let state=seed;
 const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 draw.reset=()=>{state=seed};
 return draw;
}
const width=3.7, duration=DRIVING_EVENT_SECONDS;
const direction=side=>side>0?'right':'left';
const lerp=(a,b,u)=>a+(b-a)*u;
// Preserve vehicles already on the road when traffic is enabled. A vehicle
// straddling lanes keeps both lanes reserved until the next event.
export function roadEntry(snapshot,pose){
 if(!snapshot.settings.enabled||snapshot.scene!=='road'||!snapshot.cars.length)return;
 const traffic=snapshot.cars.map(c=>({id:'live-'+c.id,x:c.x,z:c.z-pose.z,yaw:0,direction:-1,speed:c.speed}));
 const lead=traffic.filter(c=>Math.abs(c.x-pose.x)<2.2&&c.z<0).sort((a,b)=>b.z-a.z)[0];
 const speed=lead?Math.min(16,Math.sqrt(lead.speed**2+6*Math.max(0,-lead.z-8))):16;
 return {x:pose.x,distance:-pose.z,speed,traffic,live:true};
}
function road(random,event,lanes,carry,settings){
 const outer=(lanes/2-.5)*width;
 const egoX=carry?.x??(lanes===4?1.85:5.55);
 const side=egoX<2?1:egoX>outer-.1?-1:random()<.5?-1:1;
 const speed=carry?.speed??(16+random()*5);
 const traffic=carry?.traffic?.length?carry.traffic.slice():Array.from({length:lanes/2},(_,i)=>i).flatMap(i=>[-1,1].map(sign=>{
  const target=Math.abs(egoX+side*width-(i+.5)*width)<.2;
  const rapid=target&&sign===1&&random()<.55;
  const pace=settings?.enabled?Math.min(29,Math.max(7,(settings.speed+settings.variation*(random()*2-1))/3.6)):13+random()*11;
  return {id:'road-'+i+'-'+sign,x:(i+.5)*width,z:sign*(rapid?35+random()*18:48+random()*61),
   speed:rapid?speed+5+random()*4:pace,direction:-1,yaw:0};
 }));
 // Replenish only outside the camera envelope on long-running roads.
 if(!carry?.live&&carry?.traffic?.length)for(let i=0;i<lanes/2;i++){
  const x=(i+.5)*width;
  for(const sign of [-1,1])if(!traffic.some(c=>Math.abs(c.x-x)<1.5&&c.z*sign>0)){
   traffic.push({id:'inbound-'+i+'-'+sign,direction:-1,x,z:sign*(sign<0?125:48),yaw:0,speed:sign>0?speed+2+random()*6:14+random()*8});
  }
 }
 const sample=event==='cutin'?planLiveCutIn(random,{egoX,speed,outerLane:outer,traffic}).sample:
  planRoadLaneChange(random,{egoX,laneWidth:side*width,live:{traffic,speed,cruiseSpeed:80/3.6}});
 return {duration,sample,egoX,origin:carry?.distance??0};
}
function work(random,side,enabled){
 const mirror=side==='right'?-1:1,speed=16+random()*6;
 const cars=[-1,0,1].flatMap(lane=>[-1,1].map(side=>({
  id:lane+'-'+side,x:width*lane,station:side*(34+random()*49),speed:14+random()*9,direction:-1
 })));
 const offset=planLiveWorkZone(cars,width,0,duration,speed).offset;
 const options={width,offset,duration,initial:{speed,entryX:0},
  clearedDistance:ROADWORKS_CLEARED_DISTANCE+offset,adaptiveTraffic:true,extendUntilClear:true};
 const first=enabled?coordinateWorkZone(random,cars,options):planRoadworksTraffic(random,{...options,trafficEnabled:false});
 let routes=[{time:0,enabled,run:first}];
 const routeAt=t=>routes.findLast(r=>r.time<=t)??routes[0];
 const cones=Array.from({length:14},(_,i)=>{
  const s=ROADWORKS_CONE_START+ROADWORKS_CONE_SPACING*i;
  return {x:mirror*workZoneEdge(s,width),station:s+offset};
 });
 return {get duration(){return routes.at(-1).run.timing.endAt},cones,mirror,egoX:0,
 setTraffic(t,enabled){
  if(routeAt(t).enabled===enabled)return;
  const from=this.sample(t);
  random.reset();
  const run=planRoadworksTraffic(random,{...options,initial:{...from,entryX:0,time:t},trafficEnabled:enabled});
  routes=routes.filter(r=>r.time<t);
  routes.push({time:t,enabled,run,from});
 },
 sample(t){
  const {run,enabled,from,time}=routeAt(t);
  const f=run.sample(t),m=run.timing;
  let lift=interactionCameraLift(t,f.cameraRiseAt??m.signalAt,m.clearAt);
  if(from&&t<time+.75){
   const u=(t-time)/.75,w=u**3*(10-15*u+6*u*u),path=f.pathX;
   lift=lerp(from.lift,lift,w);
   f.pathX=z=>lerp(from.pathX(z-f.distance+from.distance),path(z),w);
   f.holdWeight=lerp(from.holdWeight??0,f.holdWeight??0,w);
  }
  return {...f,lift,workTraffic:enabled,
   signal:t>=m.signalAt&&f.distance<f.mergeEnd,
   lamp:t>=m.signalAt&&f.distance<f.mergeEnd&&(t-m.signalAt)%.8<.4,lampSide:direction(-mirror),
   work:m};
 }};
}
function junction(random,vehicle,tee){
 // At a T junction the north arm is absent. Generate only legal cross traffic.
 const stopZ=-22.55+(vehicle.length||4.85)/2+.59,travel=38-stopZ;
 const approach=requestedJunctionTiming(travel);
 const plan=planJunctionTurn(random,stopZ,null,-22.55,0,parkingVehicle(vehicle),tee);
 const {turnAt,clearAt,duration}=plan.timing;
 const raw=t=>{
  const f=plan.sample(t);
  if(t>=3.5)return f;
  const time=t*approach.stop/3.5,braking=Math.max(0,time-approach.cruise);
  return {...f,z:38-approach.speed*(time-braking**2/(2*approach.brake)),
   speed:approach.speed*(1-braking/approach.brake)*approach.stop/3.5};
 };
 const feedback=createTrafficFeedback(t=>{const f=raw(t);return {ego:f,traffic:f.traffic}},{duration});
 return {duration,sample(t){
  const f=raw(t);
  const u=Math.min(1,Math.max(0,(t-clearAt)/1.5));
  const lift=t<clearAt?interactionCameraLift(t,junctionLiftStart(travel),clearAt):u<.2?1-u*u/.32:u>.8?(1-u)**2/.32:1-(u-.1)/.8;
  return {...f,lampSide:'left',lift,turnAt,clearAt,wheelDistance:t<3.5?-f.z:f.distance-stopZ,
   traffic:f.traffic.map(c=>({...c,...feedbackFields(feedback(c.id,t))}))};
 }};
}
function parking(event,layout,vehicle,random){
 let p;
 const arrivalHold=.7+random()*.6, approachOffset=(random()-.5)*1.2;
 vehicle={...vehicle,wheelbase:vehicle.wheelbase??Math.min((vehicle.length||4.85)*.608,2.98)};
 // A long wheelbase may need to initiate its manoeuvre farther up the aisle.
 for(const z of [approachOffset,0,.45,-.45,.9,-.9,1.35,1.8,2.25,-1.35]){
  try{p=planParkingInteraction(event,{...layout,vehicle,start:{x:0,z},arrivalHold});break}
  catch(error){if(!error.message.startsWith('No clear')||z===-1.35)throw error}
 }
 return {duration:p.duration,parking:p,sample(t){
  const f=p.sample(t),next=p.sample(t+.02).ego;
  return {...f.ego,speed:Math.hypot(f.ego.x-next.x,f.ego.z-next.z)/.02,
   focusZ:lerp(p.originalTarget.z,p.finalTarget.z,Math.min(1,Math.max(0,(t-p.switchAt)/1.8))),target:f.target,phase:f.phase,gear:f.gear,remaining:f.remaining,
   lamp:0,signal:false,
   traffic:[{...f.actor,id:'parking-actor',...feedbackFields(p.feedback('parking-actor',t))}]};
 }};
}
// Validate the assembled fleet, including pairs of ambient vehicles.
function clearPath(run,vehicle){
 for(let i=0;i<=Math.ceil(run.duration*20);i++){
  const f=run.sample(i/20);
  if(!Number.isFinite(f.x+f.z+f.speed+f.yaw)||f.speed<-.001)return false;
  const bodies=[{x:f.x,z:f.z,yaw:f.yaw,width:vehicle.width||2.1,length:vehicle.length||4.96}];
  for(const car of f.traffic){
   const b={x:car.x,z:car.z+(run.scene==='junction'?0:f.z),yaw:car.yaw,width:2.1,length:4.75};
   if(bodies.some(o=>Math.abs(o.z-b.z)<7&&Math.abs(o.x-b.x)<7&&overlaps(o,b,0)))return false;
   bodies.push(b);
  }
  if(run.cones?.some(c=>bodies.some(b=>Math.abs(b.z+c.station)<4&&overlaps(b,{x:c.x,z:-c.station,yaw:0,width:.35,length:.35},0))))return false;
 }
 return true;
}
export function createRun({scene,event,seed,lanes=6,vehicle={},layout,carry,settings,tee=false,side='left',workTraffic=true}){
 const random=rng(seed);
 const p=scene==='road'?road(random,event,lanes,carry,settings):scene==='elevated'?work(random,side,workTraffic):
  scene==='junction'?junction(random,vehicle,tee):scene==='ramp'?
  {duration,egoX:width,sample:planAdjacentCutIn(random,{layout:event==='exit'?'06':'07',egoX:width})}:
  parking(event,layout,vehicle,random);
 const sample=t=>{
  t=Math.max(0,Math.min(p.duration,t));
  const f=p.sample(t);
  if(p.egoX===undefined)return f;
  const mirror=p.mirror??1,distance=f.distance+(f.roadOffset??p.origin??0);
  return {...f,distance,x:p.egoX+mirror*f.x,yaw:mirror*f.yaw,z:-distance,
   pathX:a=>mirror*f.pathX(-a),traffic:f.traffic.map(c=>({...c,x:c.x*mirror,yaw:c.yaw*mirror,...(mirror<0&&c.rearIndicator&&{rearIndicator:c.rearIndicator==='left'?'right':'left'})}))};
 };
 sample(0); // Bake risk and camera cues once, before starting the playback clock.
 const run={scene,event,seed,lanes,tee,side,parking:p.parking,get duration(){return p.duration},setTraffic:p.setTraffic?.bind(p),cones:p.cones,sample};
 if(!scene.match(/^(parking|outdoor)$/)&&!clearPath(run,vehicle))throw Error('Conflicting vehicle trajectories');
 return run;
}

// During the inter-event interval the same cars keep moving. The next
// planner receives their actual relative positions, including a slow leader.
// Complete a committed lateral move before handing off the same road and fleet.
export function roadHandoff(run,t){
 const f=run.sample(t),lane=f.laneChange,cut=f.cutInTiming;
 const release=lane&&t>=lane.steerAt?lane.settledAt:cut&&t>=cut.merge?cut.inLane:t;
 if(release>t&&Number.isFinite(release))return {release:Math.min(run.duration,release)};
 const traffic=f.traffic.filter(c=>(c.growth??1)>.01).map(({id,x,z,speed,yaw,direction,growth,opacity})=>
  ({id,x,z,speed,yaw,direction,growth,opacity}));
 return {carry:{x:f.x,distance:f.distance,speed:f.speed,traffic,live:true}};
}

export function coast(run){
 const f=run.sample(run.duration),traffic=f.traffic.filter(c=>Math.abs(c.z)<145).map((c,i)=>({id:'carry-'+i,x:c.x,z:c.z,speed:c.speed,yaw:c.yaw,direction:c.direction}));
 const leader=traffic.filter(c=>c.direction<0&&Math.abs(f.x-c.x)<1.5&&c.z<0).sort((a,b)=>b.z-a.z)[0];
 const speed=leader?Math.min(f.speed,leader.speed):f.speed;
 const fleet=continueTraffic(traffic,t=>[{x:f.x,station:t*speed,speed,direction:-1}]);
 return t=>({...f,distance:f.distance+t*speed,z:f.z-t*speed,speed,traffic:fleet(t,t*speed),lift:0,lamp:0,signal:false,brakeStrength:0,pathX:()=>f.x});
}
export function guidance(run,frame,time){
 if(frame.pathX)return a=>({x:frame.pathX(a),z:frame.z-a,yaw:Math.atan2(frame.pathX(a-.1)-frame.pathX(a+.1),.2)});
 // Arc-length table for a turning path, also usable while stationary.
 const points=[{...frame,s:0}];
 for(let t=time+.1;t<=run.duration&&points.at(-1).s<64;t+=.1){
  const f=run.sample(t),last=points.at(-1),d=Math.hypot(f.x-last.x,f.z-last.z);
  if(d>.001)points.push({...f,s:last.s+d});
 }
 return a=>{
  const i=points.findIndex(p=>p.s>=a);
  if(i<1){const p=points.at(-1);return {x:p.x-Math.sin(p.yaw)*(a-p.s),z:p.z-Math.cos(p.yaw)*(a-p.s),yaw:p.yaw}}
  const l=points[i-1],r=points[i],u=(a-l.s)/(r.s-l.s);
  return {x:lerp(l.x,r.x,u),z:lerp(l.z,r.z,u),yaw:lerp(l.yaw,r.yaw,u)};
 };
}
