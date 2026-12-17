let context;
let indicatorPhase=null,indicatorActive=false,indicatorBurstEdges=0;
const indicatorVoices=new Set();
function audioContext(){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return null;return context??=new Audio({latencyHint:'interactive'})}
// Lamp edges own this cue; no second clock or interval can drift out of sync.
export function unlockIndicatorSound(){
 const audio=audioContext();if(audio?.state==='suspended')void audio.resume().catch(()=>{});
}
export function stopIndicatorSound(){
 indicatorPhase=null;
 for(const source of indicatorVoices){try{source.stop()}catch{}}
 indicatorVoices.clear();
}
// Stopping playback or losing focus never replenishes an activation's four ticks.
export function resetIndicatorSound(){stopIndicatorSound();indicatorActive=false;indicatorBurstEdges=0;}
export function updateIndicatorSound(active,on,{silent=false}={}){
 if(!active){if(indicatorActive)resetIndicatorSound();return;}
 if(!indicatorActive){indicatorActive=true;indicatorBurstEdges=0;}
 if(silent){for(const source of indicatorVoices){try{source.stop()}catch{}}indicatorVoices.clear();return;}
 if(indicatorPhase===on)return;
 const initial=indicatorPhase===null;indicatorPhase=on;
 if(initial&&!on)return;
 if(indicatorBurstEdges>=4)return;
 const audio=audioContext();if(!audio||audio.state!=='running')return;
 const duration=.045,buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++){
  const t=i/audio.sampleRate,attack=Math.min(1,t/.0015),decay=Math.exp(-t/(on?.008:.011));
  // A brief damped relay impulse, with separate closing/opening resonances.
  data[i]=attack*decay*(Math.sin(2*Math.PI*(on?960:720)*t)*.65+Math.sin(2*Math.PI*(on?1920:1560)*t)*.23);
 }
 const source=audio.createBufferSource(),gain=audio.createGain();source.buffer=buffer;gain.gain.value=.12;
 source.connect(gain);gain.connect(audio.destination);indicatorVoices.add(source);
 source.onended=()=>{source.disconnect();gain.disconnect();indicatorVoices.delete(source)};source.start();
 indicatorBurstEdges++;
}
