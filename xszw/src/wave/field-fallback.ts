import { animatedParams, TAU } from './animation'
import { sample } from './curves'
import { fieldMotion, fieldMotionWithMusic } from './field-renderer'
import { fieldValue, lightPlacement } from './fields'
import type { FieldKey } from './fields'
import { clamp, hash, rgb } from './model'
import type { Layer, Params } from './model'
import type { MusicPulse } from './music'

const rgba=(hex:string,alpha:number)=>`rgba(${rgb(hex).map(c=>Math.round(c*255)).join(',')},${clamp(alpha)})`
const radians=(angle:number)=>angle*Math.PI/180

function ellipse(c:CanvasRenderingContext2D,x:number,y:number,rx:number,ry:number,p:Params,light:number,color?:string){
  c.save();c.translate(x,y);c.scale(rx,ry)
  const gradient=c.createRadialGradient(0,0,0,0,0,1)
  const stops=p.stops.toSorted((a,b)=>b.position-a.position)
  gradient.addColorStop(0,rgba(color??p.coreColor,light))
  if(p.colorMode!=='Solid'&&!color){
    for(const stop of stops)gradient.addColorStop((1-stop.position)*.8+.07,rgba(stop.color,light*stop.alpha*(.24+.66*stop.position)))
  }else gradient.addColorStop(.45,rgba(color??p.bodyColor,light*.55))
  gradient.addColorStop(1,rgba(color??p.haloColor,0))
  c.fillStyle=gradient;c.fillRect(-1,-1,2,2);c.restore()
}

function sunlight(c:CanvasRenderingContext2D,layer:Layer,p:Params,v:(key:FieldKey)=>number,motion:ReturnType<typeof fieldMotion>){
  const x=(v('solarX')+motion.x*62)*.01,y=(v('solarY')+motion.y*12)*.01
  const radius=v('solarRange')*.01, number=v('beamCount'), width=v('beamWidth')/1920
  const length=v('beamLength')*.01, spread=v('solarFalloff')*.01
  c.globalCompositeOperation='lighter'
  ellipse(c,x,y,radius*1.65,length*.66,p,v('solarIntensity')*.0022,p.haloColor)
  for(let i=0;i<number;i++){
    const random=hash(i,p.seed), jitter=(random-.5)*v('beamNoise')*.01/number
    const pos=(i+.5)/number+jitter
    const curve=sample(layer.curves.amplitude,pos)
    const offset=curve-.7
    const midpoint=y-offset*.48
    const beamLength=length*clamp(1+offset*.84,.34,1.28)
    const d=pos-x
    const focus=Math.exp(-((d/radius)**2))*v('solarIntensity')*.01
    const bend=v('beamCurve')*.0012*Math.exp(-((d/(radius*1.45))**2))*(v('beamDirection')?1:-1)
    const fade=Math.exp(-((d/spread)**2))*(.18+focus*(.42+.81*curve))*(1+motion.z)
    const start=midpoint-beamLength*.5,end=midpoint+beamLength*.5
    const gradient=c.createLinearGradient(0,start,0,end)
    gradient.addColorStop(0,rgba(p.edgeColor,fade*.35))
    gradient.addColorStop(.38,rgba(focus>.5?p.coreColor:p.bodyColor,fade))
    gradient.addColorStop(.68,rgba(p.bodyColor,fade*.82))
    gradient.addColorStop(1,rgba(p.edgeColor,fade*.35))
    c.beginPath();c.moveTo(pos+bend,start);c.quadraticCurveTo(pos-1.3*bend,midpoint,pos+bend,end)
    c.strokeStyle=rgba(p.haloColor,fade*p.bloom*.003);c.lineWidth=width*5;c.stroke()
    c.strokeStyle=gradient;c.lineWidth=width*(.67+random*.65);c.stroke()
  }
}

function aurora(c:CanvasRenderingContext2D,layer:Layer,p:Params,v:(key:FieldKey)=>number,m:ReturnType<typeof fieldMotion>){
  const steps=240
  const samples=Array.from({length:steps+1},(_,index)=>{
    const u=index/steps,taper=1.04-.72*u, theta=u*TAU*v('ribbonRolls')-1+m.y*.46
    const a=v('ribbonAmplitude')*.01
    const z=Math.cos(theta+.53)*taper*v('ribbonDepth')*.01
    return {u,z,x:.5+(u-.5+.25*a*taper*Math.sin(theta))*v('ribbonWidth')*.01,
      y:.651+.195*u-a*.285*taper*Math.sin(theta)+(.5-sample(layer.curves.center,u))*.75+z*v('ribbonPerspective')*.00085+m.x*.26,
      height:v('curtainHeight')*.01*(.51+.64*taper)}
  })
  const sorted=p.stops.toSorted((a,b)=>a.position-b.position)
  const strips=samples.slice(0,-1).map((point,i)=>[point,samples[i+1]] as const).sort(([a],[b])=>a.z-b.z)
  const dir=radians(v('curtainAngle'))
  for(const [a,b] of strips){
    const topA=[a.x+Math.sin(dir)*a.height,a.y-Math.cos(dir)*a.height]
    const topB=[b.x+Math.sin(dir)*b.height,b.y-Math.cos(dir)*b.height]
    const tone=(p.colorMode==='Solid'?p.bodyColor:sorted.find(stop=>stop.position>=a.u)?.color)??p.bodyColor
    const fade=(.77+.31*a.z)*(1+ m.z)
    const g=c.createLinearGradient(a.x,a.y,topA[0],topA[1])
    g.addColorStop(0,rgba(tone,fade));g.addColorStop(.055,rgba(tone,fade*.76))
    g.addColorStop(.24,rgba(tone,fade*.26));g.addColorStop(1,rgba(tone,0))
    c.fillStyle=g;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(topB[0],topB[1]);c.lineTo(topA[0],topA[1]);c.closePath();c.fill()
    c.strokeStyle=rgba(p.coreColor,fade*v('ribbonEdge')*.0030)
    c.lineWidth=.0015;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
  }
}

function glass(c:CanvasRenderingContext2D,p:Params,v:(key:FieldKey)=>number,m:ReturnType<typeof fieldMotion>){
  const count=v('gratingCount'), range=v('glassSpread')*.01
  const x=v('glassX')*.01+m.x, y=v('glassY')*.01+m.y*.25
  const width=(v('gratingWidth')*.01)*(1-v('gratingGap')*.01)/count
  c.save();c.translate(.5,.5);c.rotate(radians(v('gratingAngle')));c.translate(-.5,-.5)
  for(let index=-count;index<count*2;index++){
    const left=index/count
    c.save();c.beginPath();c.rect(left,-1,width,3);c.clip()
    const shift=Math.sin(index*.71)*v('refraction')*.00062+m.y*.011
    c.save();c.translate(x+shift,y);c.rotate(-.72);ellipse(c,0,0,range*1.15,.13+range*.12,p,.93);c.restore()
    ellipse(c,.19+shift,-.08,range,.25,p,.81,p.coreColor)
    ellipse(c,.47,1.09,range,.44,p,.32,p.edgeColor)
    const gloss=c.createLinearGradient(left,0,left+width,0)
    gloss.addColorStop(0,rgba(p.coreColor,v('gratingEdge')*.006*v('glassOpacity')*.01))
    gloss.addColorStop(.09,rgba(p.bodyColor,.18));gloss.addColorStop(.61,rgba(p.edgeColor,.12))
    gloss.addColorStop(1,rgba(p.edgeColor,v('gratingShadow')*.0024))
    c.fillStyle=gloss;c.fillRect(left,-1,width,3);c.restore()
  }
  c.restore()
}

function horizon(c:CanvasRenderingContext2D,layer:Layer,p:Params,v:(key:FieldKey)=>number,m:ReturnType<typeof fieldMotion>){
  const base=(x:number)=>v('horizonY')*.01+(sample(layer.curves.center,x)-.5)*.53+v('horizonCurve')*.0018*(4*(x-.5)**2-.49)
  const focus=v('horizonFocus')*.01+m.x
  c.globalCompositeOperation='lighter'
  if(v('showFog'))ellipse(c,focus,base(focus),.70,.09+v('horizonFog')*.0021,p,.34*v('horizonFog')*.01,p.haloColor)
  if(v('showBand')){
    c.beginPath()
    for(let n=0;n<=140;n++){
      const x=n/140
      if(n===0)c.moveTo(x,base(x))
      else c.lineTo(x,base(x))
    }
    c.lineWidth=v('horizonBand')/1080;c.strokeStyle=rgba(p.coreColor,v('horizonGlow')*.0075);c.stroke()
  }
  if(v('showColumns')){
    const count=v('columnCount')
    for(let i=0;i<count;i++){
      const r=hash(i,p.seed), x=(i+.5)/count
      const env=sample(layer.curves.amplitude,x), y=base(x)
      const minimum=Math.min(v('columnMin'),v('columnMax'))
      const length=(minimum+(v('columnMax')-minimum)*env*(1-v('columnHeightNoise')*.01*(1-r)))*.01
      const strength=(.26+.73*Math.exp(-(((x-focus)/.28)**2)))*(.63+(r-.5)*v('columnLightNoise')*.01)*(1+m.z)
      const draw=(sign:number)=>{
        const top=y+sign*length*.96*(1+m.y*.7)
        const g=c.createLinearGradient(x,y,x,top)
        g.addColorStop(0,rgba(p.coreColor,strength));g.addColorStop(.24,rgba(p.bodyColor,strength*.43));g.addColorStop(1,rgba(p.haloColor,0))
        c.strokeStyle=g;c.lineWidth=(.3+r*.8)/1080;c.beginPath();c.moveTo(x,y);c.lineTo(x,top);c.stroke()
      }
      if(v('columnDirection')!==1)draw(-1)
      if(v('columnDirection')!==0)draw(1)
    }
  }
  if(v('showParticles')){
    for(let i=0;i<v('horizonParticles');i++){
      const x=hash(i+5,p.seed),y=base(x)-hash(i+257,p.seed)**2*.60+m.y*.05
      c.fillStyle=rgba(p.coreColor,.16+hash(i+809,p.seed)*.30);c.fillRect(x,y,.001,.0017)
    }
  }
}

export function drawField2d(c:CanvasRenderingContext2D,layer:Layer,width:number,height:number,time:number,duration:number,music?:MusicPulse){
  const p=animatedParams(layer,time,duration)
  const f=p.field!
  const v=(key:FieldKey)=>fieldValue(f,key), motion=fieldMotionWithMusic(p,time,duration,layer.params.speed,music)
  c.save()
  c.translate(width*(.5+v('fieldX')*.01),height*(.5+v('fieldY')*.01))
  c.rotate(radians(p.rotation))
  c.scale(width*v('fieldScale')*.01*(v('flipX')?-1:1),height*v('fieldScale')*.01*(v('flipY')?-1:1))
  c.translate(-.5,-.5);c.globalAlpha=clamp(p.opacity*.01*2**p.exposure*motion.alpha)
  switch(f.mode){
    case 'SolarField': sunlight(c,layer,p,v,motion); break
    case 'AuroraRibbon': aurora(c,layer,p,v,motion); break
    case 'AmbientGlow':
      c.globalCompositeOperation='lighter'
      for(let i=0;i<v('lightCount');i++){
        const light=lightPlacement(f,i,p.seed)
        const rx=v('lightShape')===0?v('lightSpreadY')*height/width:v('lightSpreadX')*(v('lightShape')===2?1.55:1)
        const ry=v('lightSpreadY')*(v('lightShape')===2?.62:1)
        ellipse(c,(light.x+v('lightX'))*.01+motion.x*.4,(light.y+v('lightY'))*.01,rx*.018,ry*.017,p,
          light.weight*v('lightIntensity')*.007*(1+motion.z),light.color)
      }
      break
    case 'OpticalGrating': glass(c,p,v,motion); break
    case 'HorizonEnergy': horizon(c,layer,p,v,motion); break
  }
  c.restore()
}
