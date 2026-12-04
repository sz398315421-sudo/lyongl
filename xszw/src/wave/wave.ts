import { animatedParams, motionAt, TAU } from './animation'
import { sample } from './curves'
import { clamp, hash, lerp, rgb } from './model'
import type { Curves, Layer, Params } from './model'
import type { MusicPulse } from './music'
import { musicMotionAt } from './music-response'

export type RGB = number[]
export type Strand = {
  x:number; y:number; top:number; bottom:number; tilt:number; bend:number; weight:number;
  light:number; color:RGB; alpha:number; random:number; dotOffset:number;
}
export type Wave = { params: Params; strands: Strand[]; core: RGB; body: RGB; edge: RGB; halo: RGB }

function noise(x: number, seed: number) {
  const floor = Math.floor(x)
  const t = x-floor
  return lerp(hash(floor,seed),hash(floor+1,seed),t*t*(3-2*t))
}
function signal(p: Params, x: number, phaseShift: number) {
  const a = x*p.frequency*TAU + p.phase*TAU/360 + phaseShift
  switch (p.wave) {
    case 'Sine': return Math.abs(Math.sin(a)) ** lerp(2.4,.55,p.smoothness/100)
    case 'Cosine': return .5 + .5*Math.cos(a)
    case 'Gaussian': return Math.exp(-((x-.48 + phaseShift*.08)**2)*p.frequency**2*3) * (.85+.15*Math.cos(a*.55))
    case 'Exponential decay': return Math.exp(-x*p.frequency*.8) * (.64+.36*Math.abs(Math.sin(a)))
    case 'Noise': return noise(x*p.frequency*4 + phaseShift,p.seed)
    case 'FBM': return .55*noise(x*p.frequency*3+phaseShift,p.seed) + .3*noise(x*p.frequency*7+phaseShift,p.seed+1) + .15*noise(x*p.frequency*15+phaseShift,p.seed+2)
    case 'Custom Bézier': return 1
    default: return clamp(.59 + .24*Math.sin(a+1.12) + .19*Math.sin(a*1.73-.58) + .06*Math.cos(a*(1+p.peaks*.34)))
  }
}

function positions(curves: Curves, p: Params) {
  const cdf = [0]
  for (let i=1; i<=100; i++) {
    const x = (i-.5)/100
    cdf.push(cdf[i-1] + Math.max(.06,.15+sample(curves.density,x)*1.7+(x-.5)*p.distribution/59))
  }
  let index = 1
  return Array.from({length: Math.round(p.count)}, (_, line) => {
    const target = line/(p.count-1)*cdf[100]
    while (index < 100 && cdf[index] < target) index++
    return (index-1 + (target-cdf[index-1])/(cdf[index]-cdf[index-1]))/100
  })
}

export function makeWave(layer: Layer, width: number, height: number, time: number, duration: number, music?:MusicPulse): Wave {
  const p = animatedParams(layer,time,duration), c = layer.curves
  const unit = Math.min(width/1920,height/1080)
  const span = p.layout === 'Fixed spacing' ? (p.count-1)*p.spacing*unit : width*p.width/100
  const baseHeight = height*p.height/100 * (p.amplitude/76)**.65
  const sharpness = 1.6-p.smoothness/100
  const palette = p.stops.toSorted((a,b) => a.position-b.position).map(stop => ({...stop,rgb:rgb(stop.color)}))
  const stops = p.colorMode === 'Two colors' ? [palette[0], palette.at(-1)!] : palette
  const body = rgb(p.bodyColor)
  const gradient = (at:number) => {
    if (p.colorMode === 'Solid') return { color:body, alpha:1 }
    const index = stops.findIndex(stop => stop.position >= at)
    const a = stops[Math.max(index-1,0)] ?? stops[0]
    const b = stops[index] ?? stops.at(-1)!
    const t = index < 0 ? 1 : clamp((at-a.position)/(b.position-a.position || 1))
    return {color:a.rgb.map((channel,i) => lerp(channel,b.rgb[i],t)), alpha:lerp(a.alpha,b.alpha,t)}
  }

  const strands = positions(c,p).map((x,index) => {
    const random = hash(index,p.seed), sampleNoise = noise(x*34,p.seed)
    const motion = motionAt(p,time,duration,x,random)
    if(music) {
      const response=musicMotionAt(music,x)
      motion.height*=response.height
      motion.light*=response.light
      motion.phaseShift+=response.phaseShift
      motion.shift+=response.shift
      motion.spread*=response.spread
    }
    const envelope = sample(c.amplitude,x)
    const wave = signal(p,x,motion.phaseShift)**sharpness
    const shape = lerp(1,wave,p.amplitude/150) * (1+(x-.5)*p.asymmetry/90)
    const detail = Math.sin(x*TAU*(p.frequency+p.peaks+1)+p.phase*TAU/360) * p.peaks*.007*sharpness
    const variation = (random-.5)*p.lengthRandom/100 + (sampleNoise-.5)*p.jitter/165
    const half = Math.max(1,baseHeight*envelope*.62*Math.max(.04,shape + detail + variation)*motion.height)
    const balance = p.symmetric ? 0 : p.vertical/150
    const upper = p.symmetric ? 1 : .37 + 1.13*sample(c.upper,x)
    const lower = p.symmetric ? 1 : .37 + 1.13*sample(c.lower,x)
    const lens = 1 + (x-.5)*p.perspective/74 + Math.cos(x*TAU)*p.stretch/390
    const y = height*(.5 + p.axis/100 + (.5-sample(c.center,x))*.50 + p.depth/670 * Math.sin(x*TAU) + motion.shift)
      + Math.sin(x*TAU*p.frequency+.38+motion.phaseShift)*baseHeight*.088 + (sampleNoise-.5)*p.noise/100*height*.28
    const xx = width*.5 + (x-.5)*span*motion.spread + (random-.5)*unit*p.jitter*.11
    const brightness = sample(c.brightness,x)
    const centerLight = Math.exp(-18*(x-.51)**2)*p.energy/100
    const light = (brightness*(.62+random*.58) + centerLight*.41)*motion.light
    const position = p.mapping === 'Height' ? envelope : p.mapping === 'Brightness' ? clamp(brightness) : p.mapping === 'Radial' ? Math.abs(x-.5)*2 : p.mapping === 'Vertical' ? .5 : x
    const color = gradient(position)
    return {
      x:xx, y, top:half*(1+balance)*upper*lens, bottom:half*(1-balance)*lower*lens,
      tilt:Math.tan(p.tilt*Math.PI/180)*half + (x-.5)*p.radial*half/150,
      bend:(p.bend*(p.lineMode==='Arc'?2:1) + p.twist*Math.sin(x*TAU))*half/165 + (sampleNoise-.5)*p.noise*unit*.28,
      weight:p.thickness*unit*(1-p.taper/130*Math.abs(x-.5))*(.83+random*.34),
      light, ...color, random, dotOffset:(random-.5)*p.spread*unit,
    }
  })
  // Secondary ribbons share the same geometry and animation model.
  if (p.depth !== 0) {
    const ribbon = strands.filter((_,i) => i%2===0).map(s => ({
      ...s, x:s.x + Math.sin(s.x/width*TAU)*p.depth*unit*.42, y:s.y+p.depth*unit*.9,
      light:s.light*.37, bend:-s.bend*.65, top:s.top*.73, bottom:s.bottom*.73,
    }))
    strands.push(...ribbon)
  }
  return {params:p, strands, core:rgb(p.coreColor), body, edge:rgb(p.edgeColor), halo:rgb(p.haloColor)}
}

export function strandPoint(s: Strand, t: number) {
  return [s.x + s.tilt*t + s.bend*t*t, s.y + t*(t < 0 ? s.top : s.bottom)]
}
