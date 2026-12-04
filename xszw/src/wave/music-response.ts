export const musicModes = ['节拍脉冲', '频谱波浪', '流动律动', '柔和呼吸'] as const
export const musicBands = ['全频段', '低音', '中音', '高音'] as const
export type MusicSettings = {
  mode:typeof musicModes[number]; band:typeof musicBands[number];
  strength:number; sensitivity:number; smoothing:number;
  amplitude:number; brightness:number; displacement:number;
}
export const defaultMusicSettings:MusicSettings = {
  mode:'频谱波浪', band:'全频段', strength:150, sensitivity:110, smoothing:30,
  amplitude:100, brightness:80, displacement:65,
}
export type MusicPulse = {
  bass:number; mid:number; treble:number; beat:number;
  time?:number; settings?:MusicSettings;
}
const clamp=(value:number,min=0,max=1)=>Math.max(min,Math.min(max,value))

// Leave headroom for loud sections instead of flattening most music at 100%.
export const spectrumLevel=(db:number,sensitivity:number)=>
  clamp((db+76)/68)**2*sensitivity*.01

export function smoothMusicLevel(last:number,next:number,elapsed:number,smoothing:number) {
  const amount=clamp(smoothing*.01)
  const seconds=next>last ? .012+amount*.09 : .055+amount*.38
  return next+(last-next)*Math.exp(-elapsed/seconds)
}

export function musicMotionAt(pulse:MusicPulse,x=.5) {
  const settings=pulse.settings??defaultMusicSettings
  const {bass,mid,treble,beat}=pulse
  const selected=settings.band==='低音'?bass:settings.band==='中音'?mid:settings.band==='高音'?treble:bass*.5+mid*.32+treble*.18
  const energy=clamp(selected,0,1.5), intensity=settings.strength*.01
  const hit=settings.band==='全频段'||settings.band==='低音'?beat:beat*clamp(selected*2)
  const t=pulse.time??0, angle=x*Math.PI*2-t*3
  let height=0, light=0, shift=0, spread=0, phaseShift=0
  switch(settings.mode) {
    case '节拍脉冲': {
      const drive=energy*.3+hit*1.25
      height=drive; light=drive*1.5; spread=drive*.08
      phaseShift=hit*.35
      break
    }
    case '频谱波浪': {
      const spectrum=settings.band==='全频段'
        ? bass*(.3+.7*Math.cos(x*Math.PI)**2)+mid*Math.sin(x*Math.PI)**2+treble*(.2+.8*Math.sin(x*Math.PI*3)**2)
        : energy*(.35+.65*Math.sin(x*Math.PI*2)**2)
      height=spectrum*.9+hit*.7; light=spectrum*.8+hit
      phaseShift=Math.sin(angle)*(energy+hit*.4)
      shift=Math.sin(angle)*energy*.025
      break
    }
    case '流动律动': {
      const flow=Math.sin(angle)
      height=energy*(.55+.45*flow)+hit*.5
      light=energy*(.7+.5*flow)+hit*.8
      phaseShift=flow*energy*1.6; shift=flow*energy*.06; spread=energy*.04
      break
    }
    case '柔和呼吸':
      height=energy*.7+hit*.15; light=energy*.8+hit*.2
      spread=energy*.035; phaseShift=energy*.25
      break
  }
  return {
    height:1+clamp(height*intensity*settings.amplitude*.01,0,3),
    light:1+clamp(light*intensity*settings.brightness*.01,0,4),
    shift:clamp(shift*intensity*settings.displacement*.01,-.2,.2),
    spread:1+spread*intensity*settings.displacement*.01,
    phaseShift:phaseShift*intensity*settings.displacement*.01,
  }
}
