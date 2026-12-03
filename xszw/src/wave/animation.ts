import { clamp, lerp } from './model'
import type { Layer, Params } from './model'

export const TAU = Math.PI * 2
export function ease(x: number, kind: Params['easing']) {
  if (kind === 'Smooth') return x * x * (3 - 2*x)
  if (kind === 'Ease in / out') return (1 - Math.cos(Math.PI*x)) / 2
  return x
}

export function animatedParams(layer: Layer, time: number, duration: number): Params {
  if (!layer.keyframes.length) return layer.params
  const params = {...layer.params}
  const keys = new Map<string, typeof layer.keyframes>()
  for (const frame of layer.keyframes) {
    if (frame.time >= duration) continue
    const list = keys.get(frame.parameter) ?? []
    list.push(frame)
    keys.set(frame.parameter, list)
  }
  for (const frames of keys.values()) {
    const sorted = frames.sort((a,b) => a.time - b.time)
    const t = ((time % duration) + duration) % duration
    const before = sorted.findLast(frame => frame.time <= t)
    const after = sorted.find(frame => frame.time > t)
    const a = before ?? sorted.at(-1)!
    const b = after ?? sorted[0]
    const start = before ? a.time : a.time - duration
    const end = after ? b.time : b.time + duration
    params[a.parameter] = lerp(a.value,b.value,ease(clamp((t-start)/(end-start || duration)),params.easing))
  }
  return params
}

export function motionAt(p: Params, time: number, duration: number, x: number, random: number) {
  const cycle = (((time / duration) % 1) + 1) % 1
  const angle = TAU * p.speed * ease(cycle,p.easing) * (p.direction === 'Forward' ? 1 : -1)
  const amp = p.motion / 100, amount = p.phaseMotion / 100, glow = p.lightMotion / 100
  const pulse = Math.sin(angle - x*TAU*1.3)
  const periodic = (.65*Math.sin(angle + TAU*random) + .35*Math.cos(2*angle + x*17))
  const phase = amount * Math.sin(angle)
  const sweep = (1-Math.cos(angle))/2
  let height = 1, light = 1, shift = 0, spread = 1, phaseShift = 0
  switch (p.animation) {
    case 'Breathing': height += amp*Math.sin(angle); light += glow*Math.sin(angle); phaseShift = phase*.25; break
    case 'Flow': {
      const crest = Math.max(0,pulse)
      height += amp*.94*pulse
      light += glow*(1.28*pulse+.72*crest**3)
      phaseShift = amount*1.22*pulse
      shift = amount*.022*pulse
      break
    }
    case 'Traveling wave': height += amp*pulse; phaseShift = amount*pulse*1.5; light += glow*pulse; break
    case 'Organic motion': height += periodic*amp; phaseShift = periodic*amount; light += periodic*glow; shift = periodic*p.organic/3200; break
    case 'Pulse': light += glow*(2*Math.max(0,pulse)**5-.35); height += amp*Math.max(0,pulse)**5; phaseShift = phase*.5; break
    case 'Reveal': light *= lerp(1, .06 + .94*clamp((sweep-(p.direction==='Forward'?x:1-x)) * 12 + 1),amp); phaseShift = phase*.2; break
    case 'Converge': spread = 1-amp*.78*sweep; light += glow*sweep; height += amount*.22*sweep; break
    case 'Dissolve': shift = periodic*sweep*p.organic/1100; light *= 1-glow*sweep*random; height += amp*periodic*sweep; spread += amount*.18*sweep; phaseShift = phase*.65; break
  }
  return { height, light, shift, spread, phaseShift }
}
