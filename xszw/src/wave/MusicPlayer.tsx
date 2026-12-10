import { MusicNotesIcon as MusicNotes } from '@phosphor-icons/react/MusicNotes'
import { PauseIcon as Pause } from '@phosphor-icons/react/Pause'
import { PlayIcon as Play } from '@phosphor-icons/react/Play'
import { RepeatIcon as Repeat } from '@phosphor-icons/react/Repeat'
import { SquareIcon as Square } from '@phosphor-icons/react/Square'
import { TrashIcon as Trash } from '@phosphor-icons/react/Trash'
import { UploadSimpleIcon as UploadSimple } from '@phosphor-icons/react/UploadSimple'
import { useRef } from 'react'
import { numberResetHint } from '../StudioControls'
import { clearMusic, defaultMusicVolume, loadMusic, seekMusic, setMusicSettings, setMusicVolume, stopMusic, toggleMusic, toggleMusicLoop, useMusic } from './music'
import { defaultMusicSettings, musicBands, musicModes } from './music-response'
import { IconButton, Select } from './ui'

const responseControls = [
  ['strength','律动强度',300], ['sensitivity','灵敏度',200], ['smoothing','平滑度',100],
  ['amplitude','振幅变化',200], ['brightness','亮度变化',200], ['displacement','位移变化',200],
] as const
const modeHelp = {
  '节拍脉冲':'突出鼓点，带动画面缩放与闪亮。',
  '频谱波浪':'低、中、高音分别带动不同位置的波形。',
  '流动律动':'随音乐强弱产生流动、位移与形变。',
  '柔和呼吸':'平缓地跟随音乐起伏，适合舒缓片段。',
}

function musicTime(seconds:number) {
  const total=Math.max(0,Math.floor(seconds))
  const hours=Math.floor(total/3600)
  const minutes=Math.floor(total/60)%60
  const rest=String(total%60).padStart(2,'0')
  return hours?`${hours}:${String(minutes).padStart(2,'0')}:${rest}`:`${minutes}:${rest}`
}

export function MusicPlayer() {
  const music=useMusic()
  const {name,duration,time,playing,loading,error,volume,loop,mode,band}=music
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
    </>}
    <div className="music-response-controls">
      <label>动画模式 <Select label="音乐动画模式" items={musicModes} value={mode} onChange={mode=>setMusicSettings({mode})}/></label>
      <label>响应频段 <Select label="音乐响应频段" items={musicBands} value={band} onChange={band=>setMusicSettings({band})}/></label>
      <button type="button" className="secondary music-reset" onClick={()=>setMusicSettings({...defaultMusicSettings})}>恢复默认</button>
    </div>
    <div className="music-mix">
      {responseControls.map(([key,label,max])=><label key={key} title={numberResetHint} onDoubleClick={()=>setMusicSettings({[key]:defaultMusicSettings[key]})}>
        <span>{label}</span><input type="range" aria-label={label} aria-valuetext={`${music[key]}%`} min={0} max={max} step={1}
          value={music[key]} onChange={e=>setMusicSettings({[key]:+e.target.value})}/><output>{music[key]}%</output>
      </label>)}
      <label title={numberResetHint} onDoubleClick={()=>setMusicVolume(defaultMusicVolume)}><span>音量</span><input type="range" aria-label="音乐音量" aria-valuetext={`${Math.round(volume*100)}%`} min={0} max={1} step=".01"
        value={volume} onChange={e=>setMusicVolume(+e.target.value)}/><output>{Math.round(volume*100)}%</output></label>
    </div>
    <p className="music-response-hint">{modeHelp[mode]}{!name&&' 上传音乐后点击播放，即可预览律动。'}</p>
  </section>
}
