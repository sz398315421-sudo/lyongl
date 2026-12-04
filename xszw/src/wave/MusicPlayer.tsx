import { MusicNotesIcon as MusicNotes } from '@phosphor-icons/react/MusicNotes'
import { PauseIcon as Pause } from '@phosphor-icons/react/Pause'
import { PlayIcon as Play } from '@phosphor-icons/react/Play'
import { RepeatIcon as Repeat } from '@phosphor-icons/react/Repeat'
import { SquareIcon as Square } from '@phosphor-icons/react/Square'
import { TrashIcon as Trash } from '@phosphor-icons/react/Trash'
import { UploadSimpleIcon as UploadSimple } from '@phosphor-icons/react/UploadSimple'
import { useRef } from 'react'
import { clearMusic, loadMusic, seekMusic, setMusicVolume, stopMusic, toggleMusic, toggleMusicLoop, useMusic } from './music'
import { IconButton } from './ui'

function musicTime(seconds:number) {
  const total=Math.max(0,Math.floor(seconds))
  const hours=Math.floor(total/3600)
  const minutes=Math.floor(total/60)%60
  const rest=String(total%60).padStart(2,'0')
  return hours?`${hours}:${String(minutes).padStart(2,'0')}:${rest}`:`${minutes}:${rest}`
}

export function MusicPlayer() {
  const {name,duration,time,playing,loading,error,volume,loop,strength}=useMusic()
  const input=useRef<HTMLInputElement>(null)
  return <section className="music-player" aria-label="音乐播放器">
    <input ref={input} type="file" aria-label="选择音乐文件" accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac" hidden
      onChange={e=>{
        const file=e.currentTarget.files?.[0]
        e.currentTarget.value=''
        if(file)loadMusic(file)
      }}/>
    <div className="music-file">
      <span className="music-file-icon"><MusicNotes size={18}/></span>
      <div className="music-track">
        <strong title={name||undefined}>{name||'上传音乐，让画面跟随节拍'}</strong>
        <span>{loading?'正在读取音频…':name?'音乐律动 · 本地预览':'MP3、WAV、M4A 等本地音频'}</span>
      </div>
      <button type="button" className="secondary music-upload" onClick={()=>input.current?.click()}><UploadSimple size={15}/>{name?'更换音乐':'上传音乐'}</button>
      {name&&<IconButton label="移除音乐" onClick={clearMusic}><Trash size={16}/></IconButton>}
    </div>
    {error&&<p className="music-error" role="alert">{error}</p>}
    {name&&<>
      <div className="music-controls">
        <button type="button" className={`preview-play ${playing?'playing':''}`} aria-label={playing?'暂停音乐':'播放音乐'}
          disabled={!duration} onClick={()=>void toggleMusic()}>{playing?<Pause size={13} weight="fill"/>:<Play size={13} weight="fill"/>}<span>{playing?'暂停':'播放'}</span></button>
        <IconButton label="停止音乐" disabled={!duration} onClick={stopMusic}><Square size={11} weight="fill"/></IconButton>
        <span className="music-clock">{musicTime(time)}</span>
        <input type="range" className="music-seek" aria-label="音乐播放位置" aria-valuetext={musicTime(time)} min={0} max={duration||1}
          step=".01" disabled={!duration} value={time} onChange={e=>seekMusic(+e.target.value)}/>
        <span className="music-clock">{musicTime(duration)}</span>
        <IconButton label="循环播放音乐" active={loop} aria-pressed={loop} onClick={toggleMusicLoop}><Repeat size={17}/></IconButton>
      </div>
      <div className="music-mix">
        <label><span>音量</span><input type="range" aria-label="音乐音量" aria-valuetext={`${Math.round(volume*100)}%`} min={0} max={1} step=".01"
          value={volume} onChange={e=>setMusicVolume(+e.target.value)}/><output>{Math.round(volume*100)}%</output></label>
        <label><span>律动强度</span><input type="range" aria-label="律动强度" aria-valuetext={`${strength}%`} min={0} max={150} step={1}
          value={strength} onChange={e=>useMusic.setState({strength:+e.target.value})}/><output>{strength}%</output></label>
      </div>
    </>}
  </section>
}
