'use strict';
function assembly(){
  const hero=$('#overview'),glass=$('.glass-macro img')
  if(glass){
    // Start a fresh pass when the photograph enters view or switches orientation.
    let visible=!window.IntersectionObserver
    const play=()=>hero.classList.toggle('show-rays',visible && glass.complete && glass.naturalWidth>0)
    glass.addEventListener('load',play)
    if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      play()
    }).observe(hero)
    else play()
    matchMedia('(max-aspect-ratio: 9/10)').addEventListener('change',()=>{
      hero.classList.remove('show-rays')
      requestAnimationFrame(play)
    })
  }
  const frame=$('#assembly'),range=$('#spread'),parts=all('.part')
  const flow = opticalFlow(frame,parts,i=>choose(i,false))
  let active=1,touched=false,anim=0
  window.hudTurntable?.($('#machine'),parts,(radians,user)=>{
    if(user){touched=true;cancelAnimationFrame(anim);return}
    flow.orient?.(radians)
  })
  function set(v){
    v=Math.round(v)
    range.value=v
    frame.style.setProperty('--amt',v/100)
    frame.style.setProperty('--percent',v+'%')
    $('#machine').classList.toggle('ready',v>=64)
    flow.update(v)
    range.setAttribute('aria-valuetext',v+'% 展开')
  }
  function slide(v){
    cancelAnimationFrame(anim)
    let from=Number(range.value),t=performance.now(),duration=Math.abs(v-from)*12+180
    if(reduced.matches)return set(v)
    function tick(now){const progress=(now-t)/duration;set(from+(v-from)*ease(progress));if(progress<1)anim=requestAnimationFrame(tick)}
    anim=requestAnimationFrame(tick)
  }
  function choose(i,open=true){
    active=(i+5)%5
    parts.forEach((el,j)=>{
      el.classList.toggle('active',j===active)
      el.querySelector('button').setAttribute('aria-pressed',j===active)
    })
    $('.readout [aria-live] b').textContent='0'+(active+1)+'　'+parts[active].querySelector('b').textContent
    $('.readout [aria-live] p').textContent=parts[active].querySelector('small').textContent
    if(open) flow.seek(active)
    if(open){touched=true;if(range.value<95)slide(100)}
  }
  parts.forEach((el,i)=>el.onclick=()=>choose(i))
  $('.prev').onclick=()=>choose(active-1)
  $('.next').onclick=()=>choose(active+1)
  $('#close-machine').onclick=()=>{touched=true;slide(0)}
  $('#open-machine').onclick=()=>{touched=true;slide(100)}
  range.onpointerdown=()=>{touched=true;cancelAnimationFrame(anim)}
  range.oninput=()=>{touched=true;cancelAnimationFrame(anim);set(+range.value)}
  choose(3,false);set(0)
  if(window.IntersectionObserver){
    const observer=new IntersectionObserver(([e])=>{
      if(e.isIntersecting){observer.disconnect();setTimeout(()=>{if(!touched)slide(100)},window.hudTurntable&&!reduced.matches?1550:0)}
    },{threshold:.42})
    observer.observe(frame)
  }
}

/* Coordinates from the illustrative Blender assembly. The animation explains
   the functions of the layers, not measured ray paths or device timings. */
function opticalFlow(frame,parts,highlight) {
  const canvas=$('#beam'), g=canvas.getContext('2d')
  if(!g) return {update(){},seek(){}}
  const order=[3,2,1,0,4], duration=2900
  let index=0, elapsed=0, last=0, visible=false, open=false, raf=0, dirty=true
  let width,height,centres,unit
  function layout(){
    width=parts[2].offsetWidth
    const top=parts[0].offsetTop-width*.36
    centres=parts.map(el=>el.offsetTop-top)
    height=Math.ceil(centres[4]+width*.34)
    unit=Math.max(.72,Math.min(1.55,width/400))
    const ratio=Math.min(2,devicePixelRatio)
    canvas.width=Math.ceil(width*ratio)
    canvas.height=Math.ceil(height*ratio)
    Object.assign(canvas.style,{width:width+'px',height:height+'px',
      left:parts[2].offsetLeft-width/2+'px',top:top+'px'})
    g.setTransform(ratio,0,0,ratio,0,0)
    dirty=false
  }
  // Orthographic camera at (8.7,-10,4.72), scale 7.6. Each layer has its own
  // screen-space offset because the user controls the exploded spacing.
  let cosYaw=1,sinYaw=0
  function project(layer,u,v,z){
    const x=u*cosYaw-v*sinYaw,y=u*sinYaw+v*cosYaw
    return [width*(.5+(.7545*x+.6564*y)/7.6),
      centres[layer]+width*(.2202*x-.2531*y-.942*z)/7.6]
  }
  function spot([x,y],color,r,alpha){
    r*=unit
    const light=g.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,'white')
    light.addColorStop(.16,color)
    light.addColorStop(1,color+'00')
    g.globalAlpha=alpha
    g.fillStyle=light
    g.fillRect(x-r,y-r,r*2,r*2)
  }
  function trail(points,color,phase,count=5,strength=1){
    g.strokeStyle=color
    g.globalAlpha=strength*.5
    g.lineWidth=unit
    g.beginPath()
    for(const [x,y] of points)g.lineTo(x,y)
    g.stroke()
    for(let j=0;j<count;j++){
      const u=((phase+j/count)%1)*(points.length-1)
      const k=Math.floor(u), a=points[k], b=points[k+1]
      const x=a[0]+(b[0]-a[0])*(u-k),y=a[1]+(b[1]-a[1])*(u-k)
      spot([x,y],color,4.6,strength)
    }
  }
  const red='#ff5228',gold='#ffac51',blue='#32caff'
  function draw(layer,t){
    g.clearRect(0,0,width,height)
    g.globalCompositeOperation='lighter'
    const pulse=.78+.2*Math.cos(t*4*Math.PI)
    const lens=project(2,-.354,.646,.36), input=project(1,-.92,.64,.495)
    if(layer===3){
      // Signal activity at the four rows of chips.
      for(const y of [-1.24,-.4,.4,1.24]){
        const chips=[-1.75,-.86,0,.86,1.75].map(x=>project(3,x,y,.02))
        trail(chips,blue,t*1.7+y+2,3)
        spot(chips[Math.floor((t*5+y+2)%5)],blue,12,pulse)
      }
    }else if(layer===2){
      // Show the three source channels locally; the internal relay is not documented.
      ;[red,'#4bff90','#4097ff'].forEach((color,j)=>{
        const y=-.95+j*.684
        const led=project(2,-1.776,y,.25)
        spot(led,color,11,pulse)
        trail([led,project(2,-1.16,y,.256)],color,3*t,2)
      })
      spot(lens,red,20,pulse)
      trail([lens,input],red,1.8*t,7)
      spot(input,gold,10,pulse)
    }else if(layer===1 || layer===0){
      const rays=[.46,.64,.82]
      if(layer===1){
        spot(input,gold,13,pulse)
        rays.forEach((y,j)=>{
          const ray=[input]
          for(let k=0;k<=16;k++)
            ray.push(project(1,-.92+.16*k,y,k%2?.356:.482))
          trail(ray,red,t*1.65+j*.05,7,.77)
        })
      }
      // Six partially reflecting strips and the curved clear aperture.
      for(let k=0;k<6;k++){
        const x=-.08+.358*k,y=.64
        const facet=project(1,x,y,.421)
        const windowZ=.526+.905*((y+2)/4)**1.86
        const glass=project(0,x,y,windowZ)
        if(layer===1){
          spot(facet,red,9,pulse)
          trail([facet,glass],gold,t*1.4+k*.12,3,.43)
        }else{
          trail([facet,glass],red,t*1.7+k*.07,5,.84)
          spot(glass,gold,12,pulse)
          const out=project(0,x,y,windowZ+.65)
          trail([glass,out],gold,t*2.2+k*.07,2,.55)
        }
      }
    }else{
      // Distributed warmth on the base and along the grille, not optical emission.
      for(let j=0;j<18;j++){
        const x=-1.65+j*.2
        const heat=.5+.45*Math.cos(6.28*(t*2-j/18))
        spot(project(4,x,-2.112,-.63),gold,9,heat)
        for(let row=0;row<3;row++)
          spot(project(4,x,-1.35+row*1.2,-.16),red,21,heat*.19)
      }
    }
    g.globalAlpha=1
  }
  function tick(now){
    raf=0
    if(dirty)layout()
    if(last && !reduced.matches)elapsed+=Math.min(100,now-last)
    last=now
    if(elapsed>=duration){
      elapsed-=duration
      index=(index+1)%order.length
      highlight(order[index])
    }
    draw(order[index],elapsed/duration)
    if(!reduced.matches)raf=requestAnimationFrame(tick)
  }
  function sync(){
    cancelAnimationFrame(raf)
    last=0
    canvas.hidden=!open
    if(open && visible && !document.hidden)raf=requestAnimationFrame(tick)
  }
  if(window.IntersectionObserver)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(frame)
  else visible=true
  const resize=()=>{dirty=true;sync()}
  if(window.ResizeObserver)new ResizeObserver(resize).observe(frame)
  else addEventListener('resize',resize)
  reduced.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  return {
    update(value){
      dirty=true
      open=value>=64
      sync()
    },
    orient(angle){
      cosYaw=Math.cos(angle);sinYaw=Math.sin(angle)
      if(open&&visible&&reduced.matches)sync()
    },
    seek(layer){
      index=order.indexOf(layer)
      elapsed=0
      sync()
    }
  }
}
