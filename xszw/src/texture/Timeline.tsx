import { PauseIcon as Pause } from '@phosphor-icons/react/Pause'
import { PlayIcon as Play } from '@phosphor-icons/react/Play'
import { SkipBackIcon as Back } from '@phosphor-icons/react/SkipBack'
import { SkipForwardIcon as Forward } from '@phosphor-icons/react/SkipForward'
import { StopIcon as Stop } from '@phosphor-icons/react/Stop'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { clamp, motionNames, trackControls } from './model'
import type { Motion, MotionTrack } from './model'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { CaretUpIcon as CaretUp } from '@phosphor-icons/react/CaretUp'
import { DiamondIcon as Diamond } from '@phosphor-icons/react/Diamond'
import { TimerIcon as Timer } from '@phosphor-icons/react/Timer'
import { TrashIcon as Trash } from '@phosphor-icons/react/Trash'
import { IconButton, NumberBox } from '../StudioControls'
import type { Gesture, OnEdit } from './TextureInspector'

export function useTextureTime(motion: Motion, enabled: boolean) {
  const [playing, setPlaying] = useState(false)
  const [active, setActive] = useState(false)
  const [time, setTime] = useState(0)
  const current = useRef(0)
  const direction = useRef(1)
  const { duration, speed, loop } = motion

  const seek = (value: number) => {
    current.current = clamp(value, 0, duration)
    setTime(current.current)
    setActive(true)
  }
  const stop = useCallback(() => {
    current.current = 0
    direction.current = 1
    setTime(0)
    setActive(false)
    setPlaying(false)
  }, [])
  const toggle = () => {
    if (!playing) {
      if (current.current >= duration) {
        seek(0)
        direction.current = 1
      }
      setActive(true)
    }
    setPlaying(!playing)
  }

  useEffect(() => {
    current.current = clamp(current.current, 0, duration)
    setTime(current.current)
  }, [duration])

  useEffect(() => { if (loop !== 'alternate') direction.current = 1 }, [loop])

  useEffect(() => {
    if (!enabled || !playing) return
    let id = 0
    let last = 0
    let lastDraw = 0
    function tick(timestamp: number) {
      if (last && !document.hidden) {
        let next = current.current + Math.min(.1, (timestamp - last) / 1000) * speed * direction.current
        if (next >= duration || next < 0) {
          if (loop === 'once') {
            current.current = duration
            setTime(duration)
            setPlaying(false)
            return
          }
          if (loop === 'alternate') {
            direction.current *= -1
            next = next >= duration ? 2 * duration - next : -next
          } else {
            direction.current = 1
            next = (next + duration) % duration
          }
        }
        current.current = next
        if (timestamp - lastDraw >= 1000 / 34) {
          setTime(next)
          lastDraw = timestamp
        }
      }
      last = timestamp
      id = requestAnimationFrame(tick)
    }
    const visibility = () => {
      cancelAnimationFrame(id)
      last = 0
      if (!document.hidden) id = requestAnimationFrame(tick)
    }
    document.addEventListener('visibilitychange', visibility)
    visibility()
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      cancelAnimationFrame(id)
      setTime(current.current)
    }
  }, [duration, enabled, loop, playing, speed])

  return { active, playing, time, seek, toggle, stop, pause: () => setPlaying(false) }
}

export function Timeline({ motion, defaults, clock, onEdit, gesture }: {
  motion: Motion; defaults: Motion; clock: ReturnType<typeof useTextureTime>; onEdit: OnEdit; gesture: Gesture
}) {
  const { time, playing, seek, toggle, stop, pause } = clock
  const [open, setOpen] = useState(true)
  const [track, setTrack] = useState<MotionTrack>('amplitude')
  const [selected, select] = useState<string>()
  const dragging = useRef<string | undefined>(undefined)
  const { fps, duration } = motion
  const keyframes = motion.keyframes.filter(key => key.track === track)
  const key = keyframes.find(key => key.id === selected)
  const spec = trackControls[track]
  const patch = (change: Partial<Motion>) => onEdit(doc => ({ ...doc, motion: { ...doc.motion, ...change } }))
  const jump = (value: number) => { pause(); seek(value) }
  const frameAt = (value: number) => clamp(Math.round(value * fps), 0, Math.ceil(duration * fps) - 1) / (fps * duration)
  const setDuration = (value: number) => patch({ duration: value, delay: Math.min(motion.delay, value - .1) })
  const displayTime = time.toFixed(2) + ' / ' + duration.toFixed(2) + ' s'
  const at = frameAt(time)
  const target = keyframes.find(key => Math.abs(key.at - at) < 1e-6)

  const add = () => {
    if (target) {
      select(target.id)
      jump(target.at * duration)
      return
    }
    const id = crypto.randomUUID()
    patch({ keyframes: [...motion.keyframes, { id, track, at, value: key?.value ?? spec.initial }] })
    select(id)
    jump(at * duration)
  }
  const moveKey = (id: string, seconds: number) => {
    const at = frameAt(seconds)
    if (keyframes.some(frame => frame.id !== id && Math.abs(frame.at - at) < 1e-6)) return
    onEdit(doc => {
      const key = doc.motion.keyframes.find(key => key.id === id)
      if (!key || key.at === at) return doc
      return { ...doc, motion: { ...doc.motion, keyframes: doc.motion.keyframes.map(key => key.id === id ? { ...key, at } : key) } }
    })
    jump(at * duration)
  }
  const pointerTime = (event: PointerEvent<HTMLElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    return clamp((event.clientX - bounds.left) / bounds.width) * duration
  }
  const releaseKey = () => {
    if (!dragging.current) return
    dragging.current = undefined
    gesture.onEnd()
  }

  return <div className="wave-mode texture-editor-shell">
    <section className={'editor ' + (open ? 'timeline-open' : 'collapsed')} aria-label="纹理动画时间轴">
      <div className="editor-heading">
        <div className="editor-tabs">
          <button type="button" className="selected" aria-expanded={open} onClick={() => setOpen(!open)}><Timer size={15}/> 时间轴</button>
        </div>
        <div className="transport">
          <IconButton label="上一帧" onClick={() => jump(time - 1 / fps)}><Back size={14}/></IconButton>
          <button type="button" className={'preview-play' + (playing ? ' playing' : '')} aria-label={playing ? '暂停动画' : '播放动画'} onClick={toggle}>
            {playing ? <Pause weight="fill" size={14}/> : <Play weight="fill" size={14}/>}<span>{playing ? '暂停' : '播放'}</span>
          </button>
          <IconButton label="停止动画" onClick={stop}><Stop size={14}/></IconButton>
          <IconButton label="下一帧" onClick={() => jump(time + 1 / fps)}><Forward size={14}/></IconButton>
          <output className="timecode">{displayTime}</output>
          <IconButton label={open ? '收起时间轴' : '展开时间轴'} onClick={() => setOpen(!open)}>{open ? <CaretDown size={13}/> : <CaretUp size={13}/>}</IconButton>
        </div>
      </div>
      {open && <div className="timeline">
        <div className="timeline-controls timeline-motion">
          <label>动画模式 <select aria-label="时间轴动画模式" value={motion.kind} onChange={e => patch({ kind: e.target.value as Motion['kind'] })}>
            {Object.entries(motionNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select></label>
          <span className="timeline-spacer"/>
          <label>时长 <NumberBox label="循环时长" unit="秒" value={duration} defaultValue={defaults.duration} min={.5} max={120} step={.1} onChange={setDuration}/></label>
          <select aria-label="循环时长预设" value={[3, 5, 10].includes(duration) ? String(duration) : 'custom'}
            onChange={e => { if (e.target.value !== 'custom') setDuration(Number(e.target.value)) }}>
            <option value="custom">自定义</option><option value="3">3 秒</option><option value="5">5 秒</option><option value="10">10 秒</option>
          </select>
          <label>帧率 <NumberBox label="项目帧率" value={fps} defaultValue={defaults.fps} min={1} max={120} onChange={fps => patch({ fps: Math.round(fps) })}/></label>
        </div>
        <div className="timeline-controls timeline-keys">
          <label>关键帧参数 <select aria-label="关键帧参数" value={track} onChange={e => { setTrack(e.target.value as MotionTrack); select(undefined) }}>
            {Object.entries(trackControls).map(([id, spec]) => <option key={id} value={id}>{spec.label}</option>)}
          </select></label>
          <button type="button" className="timeline-add" aria-label="在播放头添加关键帧" disabled={!target && motion.keyframes.length >= 96} onClick={add}><Diamond size={14}/> 添加关键帧</button>
          <IconButton label="删除关键帧" disabled={!key} onClick={() => { patch({ keyframes: motion.keyframes.filter(frame => frame.id !== selected) }); select(undefined) }}><Trash size={14}/></IconButton>
          {key && <>
            <label>数值 <NumberBox label="关键帧数值" value={key.value} defaultValue={spec.initial} min={spec.min} max={spec.max} unit={spec.unit}
              onChange={value => patch({ keyframes: motion.keyframes.map(frame => frame.id === key.id ? { ...frame, value } : frame) })}/></label>
            <label>时间 <NumberBox label="关键帧时间" value={key.at * duration} defaultValue={0} min={0} max={duration} step={1 / fps} unit="秒" onChange={time => moveKey(key.id, time)}/></label>
          </>}
        </div>
        <div className="timeline-ruler" style={{ '--time': (time / duration * 100) + '%' } as CSSProperties}>
          <div className="ruler-labels" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); jump(pointerTime(e)) }}
            onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) jump(pointerTime(e)) }}>
            {Array.from({ length: 6 }, (_, i) => <span key={i}>{Number((i * duration / 5).toFixed(2))} 秒</span>)}
          </div>
          <input type="range" aria-label="动画时间" min={0} max={duration} step={Math.min(.01, 1 / fps)} value={time} onChange={e => jump(Number(e.target.value))}/>
          <div className="timeline-keytrack" onPointerMove={e => {
            if (dragging.current) moveKey(dragging.current, pointerTime(e))
          }} onPointerUp={releaseKey} onPointerCancel={releaseKey} onLostPointerCapture={releaseKey}>
            {keyframes.map(frame => <IconButton key={frame.id} className="timeline-key" style={{ left: (frame.at * 100) + '%' }}
              label={'选择 ' + (frame.at * duration).toFixed(2) + ' 秒的关键帧'} active={key?.id === frame.id}
              onPointerDown={e => {
                if (e.button !== 0) return
                dragging.current = frame.id
                e.currentTarget.parentElement?.setPointerCapture(e.pointerId)
                gesture.onBegin()
                select(frame.id)
                jump(frame.at * duration)
              }}
              onClick={() => { select(frame.id); jump(frame.at * duration) }}><Diamond weight="fill" size={14}/></IconButton>)}
          </div>
          <i className="playhead"/>
        </div>
      </div>}
    </section>
  </div>
}
