import { create } from 'zustand'
import { useStudio } from './store'

export const useTransport=create<{time:number; playing:boolean}>(()=>({time:0,playing:false}))
let currentTime=0
let handle=0
let previous=0
let lastLabel=0

export const playhead=()=>currentTime
export function seek(time:number) {
  currentTime=Math.min(useStudio.getState().project.duration,Math.max(0,time))
  useTransport.setState({time:currentTime})
}
export function pause() {
  cancelAnimationFrame(handle)
  useTransport.setState({playing:false,time:currentTime})
}
export function togglePlayback() {
  if(useTransport.getState().playing){pause();return}
  const {duration}=useStudio.getState().project
  if(currentTime>=duration)seek(0)
  previous=performance.now()
  lastLabel=0
  useTransport.setState({playing:true})
  const tick=(now:number)=>{
    const {duration}=useStudio.getState().project
    currentTime=(currentTime+(now-previous)/1000)%duration
    previous=now
    if(now-lastLabel>=42){ useTransport.setState({time:currentTime});lastLabel=now }
    if(useTransport.getState().playing)handle=requestAnimationFrame(tick)
  }
  handle=requestAnimationFrame(tick)
}
export function stop(){pause();seek(0)}

