import {unlockIndicatorSound,stopIndicatorSound,resetIndicatorSound,updateIndicatorSound} from './interaction/indicator-sound.js';
export function turnDirection({rampExit,parkingExit,laneChange}){
 if(rampExit||parkingExit===1)return 'right';
 if(parkingExit===-1)return 'left';
 return laneChange?.direction==='left'||laneChange?.direction==='right'?laneChange.direction:null;
}

export const turnSignalBeat=elapsedMs=>Math.floor(elapsedMs/400);

export function mountTurnSignal(container,initialMuted,onMute){
 const button=document.createElement('button');
 button.type='button';button.className='studio-signal';button.hidden=true;
 let muted=initialMuted;
 function unlock(){if(!muted)unlockIndicatorSound()}
 function update(active,on,silent){
  button.hidden=!active;
  updateIndicatorSound(active,on,{silent:silent||muted||document.hidden||!document.hasFocus()});
 }
 button.addEventListener('click',()=>{muted=!muted;onMute(muted);updateButton();if(!muted)unlock();else stopIndicatorSound();});
 function updateButton(){
  button.textContent=muted?'转向提示音已关闭':'转向提示音';
  button.setAttribute('aria-pressed',String(!muted));
 }
 updateButton();container.append(button);
 window.addEventListener('pagehide',stopIndicatorSound);
 window.addEventListener('blur',stopIndicatorSound);
 return {unlock,reset:resetIndicatorSound,suspend:stopIndicatorSound,
  interaction(host,active,on,silent){
   if(button.parentNode!==host)host.append(button);
   button.disabled=false;
   update(active,on,silent);
  },
  sync(snapshot,exporting){
   if(button.parentNode!==container)container.append(button);
   button.disabled=exporting;
   update(!!turnDirection(snapshot)&&snapshot.status!=='finished',turnSignalBeat(snapshot.elapsedMs)%2===0,exporting||snapshot.status!=='playing');
  }};
}
