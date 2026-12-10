import { create } from 'zustand'
import { clamp } from './model'
import { pause as pauseAnimation } from './transport'
import { defaultMusicSettings, smoothMusicLevel, spectrumLevel } from './music-response'
import type { MusicPulse, MusicSettings } from './music-response'

export type { MusicPulse } from './music-response'

type PlayerState = MusicSettings & {
  name:string; duration:number; time:number; playing:boolean; loading:boolean; error:string;
  volume:number; loop:boolean; revision:number;
}
export const defaultMusicVolume = .8
const emptyTrack = {name:'',duration:0,time:0,playing:false,loading:false,error:''}
export const useMusic = create<PlayerState>(()=>({...emptyTrack,...defaultMusicSettings,volume:defaultMusicVolume,loop:false,revision:0}))

export function setMusicSettings(settings:Partial<MusicSettings>) {
  useMusic.setState(state=>({...settings,revision:state.revision+1}))
}

type Analysis = {
  source:MediaElementAudioSourceNode; analyser:AnalyserNode; gain:GainNode;
  spectrum:Float32Array<ArrayBuffer>; waveform:Float32Array<ArrayBuffer>; binHz:number;
  pulse:MusicPulse; bassFloor:number; sampledAt:number;
}
type Track = { audio:HTMLAudioElement; release:()=>void; analysis?:Analysis }
let track:Track|undefined
let context:AudioContext|undefined
const silence:MusicPulse={bass:0,mid:0,treble:0,beat:0}

function resetResponse() {
  if(track?.analysis) {
    track.analysis.pulse=silence
    track.analysis.bassFloor=0
    track.analysis.sampledAt=0
  }
}

export function clearMusic() {
  const old=track
  track=undefined
  old?.release()
  useMusic.setState(state=>({...emptyTrack,revision:state.revision+1}))
}

export function loadMusic(file:File) {
  clearMusic()
  if(!file.size) {
    useMusic.setState({error:'这个音频文件是空的，请重新选择。'})
    return
  }
  const url=URL.createObjectURL(file)
  const audio=new Audio()
  audio.preload='metadata'
  audio.loop=useMusic.getState().loop
  const updateTime=()=>useMusic.setState({time:audio.currentTime||0})
  const updateDuration=()=>{
    if(Number.isFinite(audio.duration)&&audio.duration>0)useMusic.setState({duration:audio.duration,loading:false})
  }
  const ended=()=>{
    resetResponse()
    useMusic.setState(state=>({playing:false,time:state.duration,revision:state.revision+1}))
  }
  const failed=()=>{
    clearMusic()
    useMusic.setState({error:'无法读取这段音乐，请选择浏览器支持的音频，例如 MP3、WAV 或 M4A。'})
  }
  const handlers={
    loadedmetadata:()=>{
      updateDuration()
      if(audio.readyState>=HTMLMediaElement.HAVE_METADATA&&!useMusic.getState().duration)failed()
    },
    durationchange:updateDuration,
    timeupdate:updateTime,
    play:()=>useMusic.setState({playing:true,error:''}),
    pause:()=>useMusic.setState({playing:false,time:audio.currentTime||0}),
    ended,
    error:failed,
  }
  const events=Object.entries(handlers)
  for(const [event,handler] of events)audio.addEventListener(event,handler)
  const current:Track={audio,release:()=>{
    for(const [event,handler] of events)audio.removeEventListener(event,handler)
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    current.analysis?.source.disconnect()
    current.analysis?.analyser.disconnect()
    current.analysis?.gain.disconnect()
    URL.revokeObjectURL(url)
  }}
  track=current
  useMusic.setState({name:file.name,loading:true})
  audio.src=url
  audio.load()
}

export function pauseMusic(reset=false) {
  track?.audio.pause()
  if(reset)resetResponse()
  useMusic.setState(state=>({playing:false,revision:state.revision+(reset?1:0)}))
}

export function seekMusic(time:number) {
  if(!track||!useMusic.getState().duration)return
  const next=clamp(time,0,useMusic.getState().duration)
  resetResponse()
  track.audio.currentTime=next
  useMusic.setState(state=>({time:next,revision:state.revision+1}))
}

export function stopMusic() {pauseMusic();seekMusic(0)}

export async function toggleMusic() {
  const current=track
  if(!current||!useMusic.getState().duration)return
  if(!current.audio.paused){pauseMusic();return}
  pauseAnimation()
  try {
    const audioContext=context??=new AudioContext()
    if(!current.analysis) {
      const analyser=audioContext.createAnalyser()
      analyser.fftSize=2048
      analyser.smoothingTimeConstant=.15
      const gain=audioContext.createGain()
      gain.gain.value=useMusic.getState().volume
      const source=audioContext.createMediaElementSource(current.audio)
      // Analyse before the volume control so muting affects only the speakers.
      source.connect(analyser).connect(gain).connect(audioContext.destination)
      current.analysis={source,analyser,gain,
        spectrum:new Float32Array(analyser.frequencyBinCount),waveform:new Float32Array(analyser.fftSize),
        binHz:audioContext.sampleRate/analyser.fftSize,pulse:silence,bassFloor:0,sampledAt:0}
    }
    await Promise.all([audioContext.resume(),current.audio.play()])
  } catch(error) {
    if(track!==current||(error instanceof DOMException&&error.name==='AbortError'))return
    pauseMusic(true)
    useMusic.setState({error:'音乐未能开始播放。请重试，或更换一个音频文件。'})
  }
}

export function setMusicVolume(volume:number) {
  useMusic.setState({volume})
  if(context&&track?.analysis)track.analysis.gain.gain.setTargetAtTime(volume,context.currentTime,.02)
}

export function toggleMusicLoop() {
  const loop=!useMusic.getState().loop
  if(track)track.audio.loop=loop
  useMusic.setState({loop})
}

export function disposeMusic() {
  clearMusic()
  const oldContext=context
  context=undefined
  void oldContext?.close().catch(()=>{})
}

function bandLevel(analysis:Analysis,low:number,high:number,sensitivity:number) {
  const start=Math.max(1,Math.ceil(low/analysis.binHz))
  const end=Math.min(analysis.spectrum.length,Math.ceil(high/analysis.binHz))
  let peak=-Infinity
  for(let i=start;i<end;i++)peak=Math.max(peak,analysis.spectrum[i])
  return spectrumLevel(peak,sensitivity)
}

const follow=(last:number,next:number,elapsed:number,rise:number,fall:number)=>
  next+(last-next)*Math.exp(-elapsed/(next>last?rise:fall))

export function sampleMusic():MusicPulse|undefined {
  const active=track?.analysis
  if(!active||!context)return
  const settings=useMusic.getState()
  const {playing,sensitivity,smoothing}=settings
  if(playing) {
    active.analyser.getFloatFrequencyData(active.spectrum)
    active.analyser.getFloatTimeDomainData(active.waveform)
    let squareSum=0
    for(const value of active.waveform)squareSum+=value*value
    const gate=clamp((Math.sqrt(squareSum/active.waveform.length)-.002)/.037)
    const now=context.currentTime
    const elapsed=active.sampledAt?clamp(now-active.sampledAt,.005,.15):1/30
    active.sampledAt=now
    const bass=bandLevel(active,35,185,sensitivity)*gate
    const onset=clamp((bass-active.bassFloor-.025)*4)
    active.bassFloor=follow(active.bassFloor,bass,elapsed,.32,.24)
    active.pulse={
      bass:smoothMusicLevel(active.pulse.bass,bass,elapsed,smoothing),
      mid:smoothMusicLevel(active.pulse.mid,bandLevel(active,185,2100,sensitivity)*gate,elapsed,smoothing),
      treble:smoothMusicLevel(active.pulse.treble,bandLevel(active,2100,7800,sensitivity)*gate,elapsed,smoothing),
      beat:Math.max(onset,active.pulse.beat*Math.exp(-elapsed/(.08+smoothing*.002))),
    }
  }
  const {bass,mid,treble,beat}=active.pulse
  if(!settings.strength||bass+mid+treble+beat<.001)return
  return {bass,mid,treble,beat,settings,time:track?.audio.currentTime??0}
}
