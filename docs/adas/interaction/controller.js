import {MANUAL_CAMERA_MS} from './manual-camera.js';
import {createRun,catalogue,coast,roadEntry,roadHandoff} from './run.js';
import {createInteractionView} from './view.js';
import {caption} from './caption.js';
import {loadTrafficModelY} from '../traffic-model-y.js';

const $=id=>document.getElementById(id);
const choice=items=>items[Math.floor(Math.random()*items.length)];
const events=scene=>Object.keys(catalogue[scene]);
const toggle=(id,label)=>'<label class="toggle"><span>'+label+'</span><input type="checkbox" role="switch" id="'+id+'"><span class="track" aria-hidden="true"></span></label>';
export function mountInteractions({signalSound,world,current,prepare,weather,sync,refresh,settings,traffic}){
 const panel=document.createElement('section');
 panel.className='interaction-panel';panel.setAttribute('aria-label','场景交互');
 panel.innerHTML='<h2>场景交互</h2><div class="studio-weather-options" id="interaction-mode"><button type="button" aria-pressed="true">单次演示</button><button type="button" aria-pressed="false">连续随机</button></div>'+
 '<div id="interaction-events"></div><div class="studio-property" id="work-direction" hidden><span>绕行方向</span><div class="studio-weather-options"><button type="button">左侧</button><button type="button">右侧</button></div></div>'+toggle('work-traffic','施工区车流')+toggle('interaction-tour','跨场景随机轮播')+
 '<div class="studio-property"><span>跟拍视角</span><div class="studio-weather-options" id="interaction-camera"><button type="button" aria-pressed="true">自动</button><button type="button" aria-pressed="false">低位</button><button type="button" aria-pressed="false">高位</button></div></div>'+
 '<button type="button" id="interaction-previous" hidden>回看上一轮</button><p id="interaction-hint" role="status"></p>';
 $('traffic-control').after(panel);
 const bar=document.createElement('div');bar.id='interaction-bar';bar.hidden=true;
 bar.innerHTML='<div class="interaction-caption"><strong></strong><span></span><output></output></div><div class="interaction-timeline"><button type="button" id="interaction-play">暂停</button><div class="interaction-track"><input type="range" min="0" step=".01" aria-label="交互时间轴"><i hidden aria-hidden="true"></i></div><time></time><button type="button" id="interaction-replay">回看本轮</button><button type="button" id="interaction-new">换一轮</button><button type="button" id="interaction-stop">结束</button></div>';
 document.querySelector('.studio-transport').after(bar);
 const parkingStatus=document.createElement('div');
 parkingStatus.className='interaction-parking';parkingStatus.hidden=true;
 parkingStatus.innerHTML='<b></b><div><strong></strong><small>泊车中，请注意周围环境</small></div>';
 $('preview').append(parkingStatus);
 const waitBand=bar.querySelector('.interaction-track i');
 const timeline=bar.querySelector('input'),play=$('interaction-play'),tour=$('interaction-tour'),options=$('interaction-events'),hint=$('interaction-hint');
 const modes=[...$('interaction-mode').children],cameras=[...$('interaction-camera').children];
 const title=bar.querySelector('strong'),reason=bar.querySelector('span'),speed=bar.querySelector('output'),clock=bar.querySelector('time');
 const sides=[...$('work-direction').querySelectorAll('button')];
 const workTraffic=$('work-traffic');workTraffic.checked=true;
 let side='left',switchUntil=0;
 let queued=null,view,run,previous,origin,frame=0,last=null,t=0,remaining=0,coasting,waitLength=0,camera='auto';
 let ready=false,busy=false,loading=false,playing=false,multi=false,version=0,error='',group='',pool=new Set(),bag=[];
 function controls(){
  const {scene,state}=current();
  const key=scene+'-'+(scene==='road'?state.laneCount:scene==='ramp'?state.id:'');
  if(key!==group){
   error='';
   group=key;
   options.innerHTML=Object.entries(catalogue[scene]||{}).map(([id,label])=>toggle('event-'+id,label)).join('');
  }
  $('work-direction').hidden=workTraffic.parentElement.hidden=scene!=='elevated';
  workTraffic.disabled=!ready||loading;
  sides.forEach((b,i)=>{b.disabled=loading||!ready;b.setAttribute('aria-pressed',String(i===Number(side==='right')))});
  const incompatible=scene==='road'&&(state.laneCount===2||state.roadworks);
  for(const input of options.querySelectorAll('input')){
   input.checked=pool.has(input.id.slice(6));
   input.disabled=!ready||loading||incompatible;
  }
  modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(multi))));
  cameras.forEach((b,i)=>b.setAttribute('aria-pressed',String(['auto','low','high'][i]===camera)));
  tour.disabled=!ready||loading;
  bar.hidden=!run;
  if(!run?.parking)parkingStatus.hidden=true;
  $('interaction-previous').hidden=!previous||previous===run||loading||previous.model!==world.car.userData.vehicleSpec.id;
  play.textContent=playing?'暂停':t>=run?.duration&&!remaining?'重播':'继续';
  document.documentElement.toggleAttribute('data-interaction',!!world.interactionActive);
  for(const element of document.querySelectorAll('.scene-options,.environment-control,#traffic-control,#vehicle-picker-trigger,.studio-transport')){
   element.inert=!!world.interactionActive;
  }
  panel.inert=bar.inert=busy;
  hint.textContent=error||(queued?'当前车辆完成变道后，将接着演示'+catalogue.road[queued.event]+'。':loading?'正在准备车辆和路线…':incompatible?'请选用四或六车道，并关闭静态施工。':run?
   '灰色为普通旁车，黄色表示影响决策，红色表示预测冲突。':multi?'开启一个或多个事件，间隔 5–15 秒随机触发。':'打开事件开关即可演示，结束后可拖动回看。');
 }
 function draw(seconds=t,preview=true){
  if(!run)return;
  const waiting=preview&&remaining>0;
  const f=view.draw(run,seconds,camera,waiting&&coasting?coasting(waitLength-remaining):undefined,preview);
  if(!preview)return;
  signalSound.interaction(title.parentElement,!!f.signal,Number(f.lamp)>.5,!playing||busy||loading||waiting||document.hidden);
  weather((seconds+(waiting?waitLength-remaining:0))*1000);
  const [stage,detail]=waiting?[coasting?'继续巡航':'本轮结束',Math.ceil(remaining)+' 秒后开始下一轮']:caption(f,t);
  title.textContent=catalogue[run.scene][run.event]+' · '+stage;
  reason.textContent=detail;
  speed.value=(f.gear?f.gear+'  ':'')+Math.round(f.speed*3.6)+' km/h';
  timeline.max=run.duration;timeline.value=t;
  if(run.setTraffic)workTraffic.checked=f.workTraffic;
  const p=run.parking;
  parkingStatus.hidden=!p;
  if(p){
   const done=f.gear==='P',distance=f.remaining;
   parkingStatus.dataset.gear=f.gear;
   parkingStatus.querySelector('b').textContent=f.gear;
   parkingStatus.querySelector('strong').textContent=done?'泊车完成':Number.isFinite(distance)?
    (f.gear==='R'?'倒车 ':'前进 ')+distance.toFixed(1)+' 米':stage;
   parkingStatus.querySelector('small').textContent=done?'车辆已停稳':detail;
  }
  const wait=p?[p.yieldEnd??p.decisionAt,p.releaseAt]:f.turnAt?[3.5,f.turnAt]:null;
  waitBand.hidden=!wait;
  if(wait){
   waitBand.style.left=100*wait[0]/run.duration+'%';
   waitBand.style.width=100*(wait[1]-wait[0])/run.duration+'%';
   waitBand.classList.toggle('released',t>=wait[1]);
  }
  clock.textContent=t.toFixed(1)+' / '+run.duration.toFixed(1)+' s';
  $('preview').dataset.interaction=JSON.stringify({event:run.event,seed:run.seed,t,stage,playing,remaining});
 }
 function schedule(){
  cancelAnimationFrame(frame);
  if((playing||switchUntil)&&run&&!busy&&!loading&&!document.hidden&&!world.suspended)frame=requestAnimationFrame(tick);
 }
 function tick(now){
  if(now>=switchUntil)switchUntil=0;
  if(!playing){draw();schedule();return}
  if(last===null)last=now;
  const dt=Math.min(.25,(now-last)/1000);last=now;
  if(remaining>0){
   remaining=Math.max(0,remaining-dt);
   if(!remaining){
    const carry=coasting?.(waitLength);
    if(tour.checked)nextScene();else start(run.scene,choice([...pool]),carry);
    return;
   }
  }else{
   t=Math.min(run.duration,t+dt);
   if(queued&&t>=queued.release){
    const {event,release}=queued;
    queued=null;switchRoad(event,release);return;
   }
   if(t>=run.duration){
    previous=run;
    if((multi||tour.checked)&&pool.size){
     remaining=waitLength=5+10*Math.random();
     coasting=run.scene==='road'&&!tour.checked?coast(run):null;
    }else{playing=false;pool.clear()}
    controls();refresh();
   }
  }
  draw();schedule();
 }
 function restore(){
  signalSound.reset();switchUntil=0;view?.hide();weather(null);
  if(origin&&origin.root===world.root){
   world.applyCamera(origin);world.car.quaternion.copy(origin.rotation);world.framing=origin.framing;
  }
  origin=null;world.interactionActive=false;
 }
 function stop(redraw=true){
  if(!world.interactionActive&&!loading&&!run)return;
  version++;cancelAnimationFrame(frame);queued=null;run=null;coasting=null;remaining=0;playing=loading=false;
  pool.clear();tour.checked=false;bag=[];delete $('preview').dataset.interaction;
  restore();controls();
  if(redraw){sync();if(!world.suspended)world.renderFrame();refresh()}
 }
 function nextScene(){
  if(!bag.length)bag=Object.keys(catalogue);
  const scene=choice(bag.filter(s=>s!==current().scene))||bag[0];
  bag.splice(bag.indexOf(scene),1);
  const event=choice(events(scene));pool=new Set([event]);
  start(scene,event);
 }
 async function start(scene,event,carry,replay,autoplay=true){
  queued=null;signalSound.unlock();signalSound.reset();
  if(replay?.side)side=replay.side;
  const token=++version;
  if(scene==='road'&&!run&&!replay&&current().scene==='road'&&!tour.checked){
   carry=roadEntry(traffic(),world.car.position);
  }
  const fade=!!run&&!carry;
  cancelAnimationFrame(frame);loading=true;error='';world.interactionActive=true;
  controls();sync();
  try{
   const model=await loadTrafficModelY();
   if(token!==version)return;
   if(fade&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    await $('preview').animate([{opacity:1},{opacity:.15}],{duration:165}).finished;
    if(token!==version)return;
   }
   view??=createInteractionView(world);view.load(model);
   restore();world.interactionActive=true;run=null;
   await prepare(scene,event,()=>token===version,replay);
   if(token!==version)return;
   origin={...world.captureCamera(),rotation:world.car.quaternion.clone(),root:world.root};
   const bays=world.parkingBays,occupied=world.state.parkedCars?world.parkedVehicles:[];
   const obstacles=occupied.map(c=>({...c,yaw:c.angle})).concat(world.parkingColumns.map(c=>({x:c.position.x,z:c.position.z,width:.78,length:.78,yaw:0})));
   const vehicle={length:world.car.userData.vehicleSpec.length||4.85,width:2.1};
   run=replay;
   for(let attempt=0;!run;attempt++){
    try{
     run=createRun({event,scene,side,workTraffic:workTraffic.checked,seed:crypto.getRandomValues(new Uint32Array(1))[0],vehicle,carry,
      lanes:world.state.laneCount,layout:{bays,occupied,obstacles},tee:world.state.id==='08',settings:settings()});
    }catch(e){
     if(e.message!=='Conflicting vehicle trajectories'||attempt>=3)throw e;
     if(carry?.live)carry=null;
    }
   }
   run.model=world.car.userData.vehicleSpec.id;run.parkedCars=world.state.parkedCars;
   t=remaining=0;coasting=null;last=null;loading=false;playing=autoplay;
   sync();controls();draw();refresh();schedule();
   if((!carry||carry.live)&&matchMedia('(max-width:760px)').matches&&(!tour.checked||!fade))$('preview').scrollIntoView({block:'start'});
   if(fade&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('preview').animate([{opacity:.15},{opacity:1}],{duration:250});
  }catch(e){
   if(token!==version)return;
   console.error('Interaction planning failed',e);error='无法建立安全路线，请切换场景或重试。';stop();
  }
 }
 function seek(seconds,resume){
  if(!run||loading)return;
  if(queued&&seconds!==t){queued=null;pool=new Set([run.event])}
  if(resume)signalSound.unlock();
  if(seconds===0)signalSound.reset();
  remaining=0;coasting=null;t=seconds;last=null;playing=resume;
  if(resume&&!pool.size)pool.add(run.event);
  controls();draw();refresh();schedule();
 }
 function switchRoad(event,at){
  const {release,carry}=roadHandoff(run,at);
  if(release!==undefined&&release>at){
   queued={event,release};controls();return;
  }
  previous=run;
  start('road',event,carry,null,playing||t>=run.duration);
 }
 options.addEventListener('change',e=>{
  const event=e.target.id.slice(6);
  tour.checked=false;bag=[];
  if(queued&&(!e.target.checked||event===run.event)){
   queued=null;pool=new Set([run.event]);controls();return;
  }
  if(!e.target.checked){pool.delete(event);if(!pool.size)stop();return}
  if(!multi)pool.clear();
  pool.add(event);
  if(!multi&&run?.scene==='road'&&event!==run.event){switchRoad(event,t);return}
  if(!multi||!run||!playing)start(current().scene,event);
  else controls();
 });
 modes.forEach((button,i)=>button.onclick=()=>{
  if(multi===!!i)return;
  stop();multi=!!i;controls();
 });
 tour.onchange=()=>{
  if(!tour.checked){stop();return}
  multi=true;bag=Object.keys(catalogue).filter(s=>s!==current().scene);
  nextScene();
 };
 workTraffic.onchange=()=>{
  if(!run?.setTraffic)return;
  run.setTraffic(t,workTraffic.checked);
  last=null;draw();refresh();schedule();
 };
 sides.forEach((button,i)=>button.onclick=()=>{
  const next=i?'right':'left';
  if(side===next)return;
  side=next;controls();
  if(run?.event==='works'){pool.add('works');start(run.scene,run.event,null,null,playing)}
 });
 cameras.forEach((button,i)=>button.onclick=()=>{
  if(run&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const now=performance.now();switchUntil=now+MANUAL_CAMERA_MS;view.transition(now);schedule();
  }
  camera=['auto','low','high'][i];controls();draw();refresh();
 });
 play.onclick=()=>{
  if(remaining){playing=!playing;last=null;controls();schedule();return}
  seek(!playing&&t>=run.duration?0:t,!playing);
 };
 timeline.oninput=()=>seek(+timeline.value,false);
 $('interaction-replay').onclick=()=>seek(0,true);
 $('interaction-new').onclick=()=>{
  if(tour.checked){nextScene();return}
  if(!pool.size)pool.add(run.event);
  start(run.scene,choice([...pool]));
 };
 $('interaction-previous').onclick=()=>{
  const replay=previous;
  tour.checked=false;multi=false;pool=new Set([replay.event]);
  start(replay.scene,replay.event,null,replay);
 };
 $('interaction-stop').onclick=()=>stop();
 document.addEventListener('visibilitychange',()=>{last=null;if(document.hidden)signalSound.suspend();schedule()});
 $('scenes').addEventListener('click',e=>{if(e.target.closest('.scene'))stop()},true);
 return {
  stop,draw, get active(){return !!run},get duration(){return run?.duration},get weatherMs(){return (t+(remaining?waitLength-remaining:0))*1000},get loading(){return loading},
  sync(enabled,frozen){
   ready=enabled;busy=frozen;
   if(busy||document.hidden)last=null;
   controls();schedule();
  },
  snapshot(){return {event:run.event,seed:run.seed,elapsedMs:t*1000,durationMs:run.duration*1000,camera,
   status:playing?'playing':t>=run.duration?'finished':'paused',waitSeconds:remaining,previousSeed:previous?.seed,frame:view.snapshot()}},
 };
}
