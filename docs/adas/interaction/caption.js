export function caption(f,t){
 const risk=f.traffic.some(c=>c.trafficFeedback?.level===2);
 const limited=f.traffic.some(c=>c.constraining||c.trafficFeedback?.level===1);
 const change=f.laneChange,cut=f.cutInTiming,merge=f.rampMerge;
 if(risk)return ['冲突预警','未来 2.5 秒内行驶空间可能重叠，扩大间距'];
 if(f.target){
  if(f.gear==='P')return ['泊车完成','车身已进入目标车位'];
  if(f.gear==='R')return ['倒车入位','沿修正后的轨迹倒入蓝色车位'];
  return ({
   approach:['寻找车位','检查车位和通道内的车辆'],
   'make-room':['向左避让','对向来车需要通过通道'],
   yield:['停车等待','待对向车辆驶过再重新起步'],
   'space-taken':['暂停入位','前车正准备倒入目标车位'],
   'find-space':['改选车位','原车位被占，等待前车让出通道']
  })[f.phase]||['调整车身','前移至倒车起点，预留转弯空间'];
 }
 if(f.turnAt!==undefined){
  if(t<7.5)return [t<3.5?'接近路口':'红灯等待','在停止线前让行'];
  if(t<f.turnAt)return ['绿灯让行','来车仍占用左转路径，等待安全间隙'];
  if(t<f.clearAt)return ['通过路口','冲突区已空出，开始左转'];
  return ['驶离路口','转向完成，逐步提速'];
 }
 if(f.work){
  const side=f.lampSide==='left'?'左':'右';
  if(t>=f.work.clearAt)return ['通过施工区','恢复巡航速度'];
  if(t>=f.work.mergeAt)return ['绕过锥桶','沿'+side+'侧开放车道通行'];
  if(limited||f.speed<1)return ['等待间隙','旁车限制并线，暂缓驶入施工区'];
  return ['发现施工','前方车道收窄，评估'+side+'侧间隙'];
 }
 if(change){
  const side=change.side==='left'?'左':'右';
  if(t>=change.settledAt)return ['变道完成',limited?'调整跟车距离':'沿新车道巡航'];
  if(t>=change.steerAt)return ['向'+side+'变道','目标车道前后间距充足'];
  if(t>=change.conflictAt&&t<change.clearAt||change.waiting)return ['保持车道','目标间隙不足，暂缓变道'];
  return ['观察邻道','检查'+side+'侧前车和后车的相对速度'];
 }
 if(merge){
  if(t>=merge.settledAt)return ['汇入主路',limited?'跟随主路前车':'恢复巡航速度'];
  if(t<merge.decisionAt)return ['接近汇流区','比较主路和匝道的车速'];
  if(merge.strategy==='wait'||t<merge.releaseAt&&merge.strategy==='yield')return ['减速让行','等待主路或内侧匝道上的车辆通过'];
  return ['寻找汇入点',merge.strategy==='accelerate'?'前方有足够空间，加速汇入':'跟随已通过的车辆汇入'];
 }
 if(cut){
  if(!Number.isFinite(cut.merge))return ['保持车道','邻车没有足够的切入空间'];
  if(t<cut.merge)return ['观察邻车','监测相邻车道的行驶意图'];
  if(limited||f.brakeStrength>.05)return ['减速跟车','切入车辆缩短了车距，降低接近速度'];
  if(t<cut.inLane)return ['邻车切入','根据相对速度调整跟车距离'];
 }
 return ['稳定巡航','前方间距充足，保持车道'];
}
