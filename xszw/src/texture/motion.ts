import { noise } from './field'
import { clamp, cos01, ease, mix, period, radians, trackControls } from './model'
import type { Motion, MotionTrack, Point } from './model'

export type MotionPreview = { progress: number; pointer?: Point }
export type MotionCell = { scale: number; shift: number; angle: number; hole: number; morph: number; x: number; y: number; fieldX: number; fieldY: number }
const identity: MotionCell = { scale: 1, shift: 0, angle: 0, hole: 0, morph: 0, x: 0, y: 0, fieldX: 0, fieldY: 0 }

function keyframeValue(motion: Motion, track: MotionTrack, t: number) {
  const frames = motion.keyframes.filter(key => key.track === track).toSorted((a, b) => a.at - b.at)
  if (!frames.length) return trackControls[track].initial
  let previous = frames.at(-1)!
  for (const next of frames) {
    if (next.at >= t) {
      const start = previous.at < next.at ? previous.at : previous.at - 1
      return mix(previous.value, next.value, ease(clamp((t - start) / Math.max(.0001, next.at - start)), motion.curve))
    }
    previous = next
  }
  const next = frames[0]
  return mix(previous.value, next.value, ease(clamp((t - previous.at) / Math.max(.0001, next.at + 1 - previous.at)), motion.curve))
}

export function createMotion(motion: Motion, preview?: MotionPreview) {
  if (!preview) return () => identity
  const t = clamp((preview.progress * motion.duration - motion.delay) / (motion.duration - motion.delay))
  const at = preview.progress === 1 ? 0 : preview.progress
  const value = (track: MotionTrack) => keyframeValue(motion, track, at)
  const amplitude = motion.amplitude / 100 * value('amplitude') / 100
  const time = (t === 1 ? 0 : ease(t, motion.curve)) + motion.phase / 360
  const rate = motion.wavelength
  const angle = radians(motion.angle)
  const dx = Math.cos(angle), dy = Math.sin(angle)
  const drift = Math.sin(time * period) * amplitude * .21 * Math.sqrt(rate)

  const sample = (u: number, v: number): MotionCell => {
    const along = dx * u + dy * v
    const r = Math.hypot(u - .5, v - .5)
    const softWave = cos01(time - along / rate)
    switch (motion.kind) {
      case 'static': return identity
      case 'flow': return { ...identity, scale: 1 - amplitude * .36 * softWave, shift: Math.sin(time * period) * amplitude * 145 }
      case 'translate': return { ...identity, fieldX: drift * dx, fieldY: drift * dy }
      case 'radial': return { ...identity, scale: 1 + amplitude * (cos01(time - r * 2.1 / rate) - .55) }
      case 'breath': return { ...identity, scale: 1 + amplitude * .5 * Math.sin((time - .15 * along / rate) * period) }
      case 'rows': return { ...identity, scale: 1 - amplitude * (1 - cos01(time - along * 1.55 / rate) ** 2) * .68 }
      case 'spin': return { ...identity, angle: Math.sin(period * (time - along / rate)) * 100 * amplitude }
      case 'morph': return { ...identity, morph: amplitude * softWave }
      case 'inner': return { ...identity, hole: amplitude * softWave * .84 }
      case 'noise': return { ...identity, scale: 1 + amplitude *
        (noise(u * 5 / rate + Math.cos(time * period), v * 5 / rate + Math.sin(time * period), motion.seed) - .5) }
      case 'gather': return { ...identity, x: (.5 - u) * amplitude * softWave * .32, y: (.5 - v) * amplitude * softWave * .32 }
      case 'pointer': {
        const p = preview.pointer
        const influence = p ? Math.max(0, 1 - Math.hypot(u - p.x, v - p.y) * 4 / rate) : 0
        return { ...identity, scale: 1 + influence * amplitude, angle: influence * amplitude * 60 }
      }
    }
  }
  if (!motion.keyframes.some(key => key.track !== 'amplitude')) return sample
  const scale = value('scale') / 100, angleOffset = value('rotation'), hole = value('hole') / 100
  const x = value('offsetX') / 100, y = value('offsetY') / 100
  return (u: number, v: number) => {
    const cell = sample(u, v)
    return { ...cell, scale: cell.scale * scale, angle: cell.angle + angleOffset, hole: clamp(cell.hole + hole),
      x: cell.x + x, y: cell.y + y }
  }
}
