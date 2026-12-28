// A yaw frame carries the complete housing and five transparent Cycles passes.
// Commit all six together, including the light-path projection, even on slow links.
window.hudTurntable=function(machine,parts,change){
  const meta=window.HUDViews
  if(!meta?.length)return
  const count=meta.length,wrap=n=>(n%count+count)%count
  const delta=(a,b)=>wrap(a-b+count/2)-count/2
  const frame=machine.parentElement,tools=frame.querySelector('.hud-orbit')
  const reduce=matchMedia('(prefers-reduced-motion:reduce)')
  const compact=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)')
  const cache=new Map(),loading=new Set(),failed=new Set()
  let nearby=false,waitTimer=0
  const hint=tools.querySelector('span')
  function loadingHint(){
    if(current===wanted){
      clearTimeout(waitTimer);waitTimer=0
      hint.textContent='左右拖动模型'
    }else if(!waitTimer){
      waitTimer=setTimeout(()=>{hint.textContent='加载视角…'},280)
    }
  }
  const canvases=parts.concat(machine.querySelector('img.closed')).map((el,i)=>{
    const c=document.createElement('canvas')
    c.width=i===5?1280:856;c.height=i===5?944:632
    c.className=i===5?'closed hud-pass':'hud-pass'
    c.setAttribute('aria-hidden','true')
    if(i===5)machine.append(c)
    else el.prepend(c)
    return c
  })
  // Intersect the actual silhouette with the callout's horizontal leader.
  function align(n){
    if(n<0)return
    parts.forEach((p,k)=>{
      const poly=meta[n][k][5]
      const onLeft=compact.matches||k%2
      const y=p.querySelector('.callout').offsetTop*632/p.offsetHeight
      let edge=onLeft?856:0
      for(let i=0;i<poly.length;i++){
        const [x1,y1]=poly[i],[x2,y2]=poly[(i+1)%poly.length]
        if((y1<=y)===(y2<=y))continue
        const x=x1+(x2-x1)*(y-y1)/(y2-y1)
        edge=onLeft?Math.min(edge,x):Math.max(edge,x)
      }
      const distance=(onLeft?428-edge:edge-428)/856
      p.style.setProperty('--attach',Math.max(.115,distance-.024))
    })
  }
  let current=-1,wanted=0,direction=1,drawJob=0,drag=null,tween=0,engaged=false
  function display(n){
    const img=cache.get(n)
    if(!img||current===n)return
    meta[n].forEach(([x,y,w,h,top,hull],i)=>{
      const c=canvases[i],ctx=c.getContext('2d')
      ctx.clearRect(0,0,c.width,c.height)
      ctx.drawImage(img,0,top,w,h,x,y,w,h)
      if(i<5)c.style.clipPath='polygon('+hull.map(([u,v])=>(u/856*100)+'% '+(v/632*100)+'%').join(',')+')'
    })
    current=n
    loadingHint()
    machine.classList.add('turn-ready')
    machine.dataset.view=n
    tools.hidden=false
    tools.querySelector('output').value=String(wrap(-n)*360/count)+'°'
    change(-n*Math.PI*2/count)
    align(n)
  }
  function nearest(){
    drawJob=0
    let best=current,dist=current<0?Infinity:Math.abs(delta(wanted,current))
    if(cache.has(wanted))best=wanted
    else for(const n of cache.keys()){
      const d=Math.abs(delta(wanted,n))
      if(d<dist){dist=d;best=n}
    }
    if(best>=0)display(best)
  }
  function update(){
    if(!drawJob)drawJob=requestAnimationFrame(nearest)
  }
  // Keep only a short decoded arc in memory. Frame zero is retained for Home.
  function load(n,retry=false){
    loading.add(n)
    const image=new Image()
    image.decoding='async'
    const path='assets/hudturn/'+String(n).padStart(3,'0')+'.webp'
    image.src=typeof sources==='undefined'?path:sources[path]
    image.decode().then(()=>{
      cache.set(n,image)
      while(cache.size>10){
        let far=-1,r=-1
        for(const i of cache.keys()){
          if(!i||i===current||i===wanted)continue
          const d=Math.abs(delta(i,wanted))
          if(d>r){far=i;r=d}
        }
        if(far<0)break
        cache.delete(far)
      }
      update()
    }).catch(()=>{
      failed.add(n)
      if(!retry)setTimeout(()=>{
        failed.delete(n)
        if(!cache.has(n)&&!loading.has(n)&&!document.hidden&&(current<0||n===wanted))load(n,true)
      },600)
      else if(n===wanted)hint.textContent='请重新拖动'
    }).finally(()=>{
      loading.delete(n)
      pump()
    })
  }
  function pump(){
    if(document.hidden)return
    const order=engaged?[0,1,2,-1,3,4,-2,5]:[0,1,-1]
    for(const step of order){
      if(loading.size>=4)return
      const n=wrap(wanted+step*direction)
      if(!cache.has(n)&&!loading.has(n)&&!failed.has(n))load(n)
    }
  }
  function move(next){
    const n=wrap(Math.round(next))
    const d=delta(n,wanted)
    if(d)direction=Math.sign(d)
    wanted=n
    loadingHint()
    update();pump()
  }
  function rotate(step){
    cancelAnimationFrame(tween)
    engaged=true
    failed.clear()
    change(null,true)
    const from=current<0?0:current
    const to=step===0?0:wrap(wanted+step),diff=delta(to,from)
    if(reduce.matches||!diff){move(to);return}
    const start=performance.now(),duration=Math.min(780,Math.abs(diff)*19+160)
    function tick(now){
      const t=Math.min(1,(now-start)/duration)
      move(from+diff*t*t*(3-2*t))
      if(t<1)tween=requestAnimationFrame(tick)
    }
    tween=requestAnimationFrame(tick)
  }
  tools.querySelector('[data-turn="left"]').onclick=()=>rotate(10)
  tools.querySelector('[data-turn="right"]').onclick=()=>rotate(-10)
  tools.querySelector('[data-turn="home"]').onclick=()=>rotate(0)
  const hit=machine.querySelector('.hud-drag')
  hit.onkeydown=e=>{
    if(!['Home','ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    rotate(e.key==='Home'?0:e.key==='ArrowLeft'?5:-5)
  }
  machine.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag||current<0||e.target.closest('button'))return
    cancelAnimationFrame(tween)
    engaged=true
    failed.clear()
    change(null,true)
    move(current)
    drag={id:e.pointerId,x:e.clientX,from:current,w:Math.max(320,parts[0].offsetWidth*1.42),
      part:e.target.closest('.part'),moved:false}
    machine.setPointerCapture(e.pointerId)
    machine.classList.add('rotating')
  })
  machine.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x
    if(Math.abs(dx)<4&&!drag.moved)return
    drag.moved=true
    move(drag.from-dx*count/drag.w)
  })
  function stop(e){
    if(!drag||e.pointerId!==drag.id)return
    const tap=e.type==='pointerup'&&!drag.moved&&drag.part
    drag=null
    machine.classList.remove('rotating')
    if(tap&&machine.classList.contains('ready'))tap.click()
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])machine.addEventListener(type,stop)
  new ResizeObserver(()=>align(current)).observe(parts[0])
  compact.addEventListener('change',()=>align(current))
  function resume(){
    if(!nearby||document.hidden)return
    failed.clear()
    pump()
    update()
  }
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('pageshow',resume)
  window.addEventListener('online',resume)
  const near=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return
    near.disconnect()
    nearby=true
    resume()
  },{rootMargin:'650px'})
  near.observe(frame)
}
