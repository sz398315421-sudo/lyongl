'use strict';
window.createLight=function(canvas,product,title,renderPage){
  const count=22500
  const r=new Float32Array(count),u=new Float32Array(count),v=new Float32Array(count),
        fromX=new Float32Array(count),fromY=new Float32Array(count),flow=new Float32Array(count)
  let seed=734321
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<count;i++){
    r[i]=random();u[i]=random();v[i]=random()
  }
  let w=0,h=0,target=0,p=0,visible=false,raf=0,last=0,px=-500,py=-500
  const g=canvas.getContext('2d'),palette=['#174fb9','#317eff','#83b6ff','#d5e8ff']
  const mix=(a,b,t)=>a+(b-a)*t
  const mask=document.createElement('canvas'),ink=mask.getContext('2d',{willReadFrequently:true})
  let density=0
  function sampleTitle(){
    const style=getComputedStyle(title),box=title.getBoundingClientRect()
    // Measure individual glyphs and the actual baseline, including the CSS tracking and indent.
    const marker=document.createElement('span')
    marker.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline'
    title.append(marker)
    const baseline=marker.getBoundingClientRect().top-box.top
    marker.remove()
    const range=document.createRange(),node=title.firstChild
    mask.width=Math.ceil(box.width*2);mask.height=Math.ceil(box.height*2)
    ink.scale(2,2)
    ink.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
    ink.textBaseline='alphabetic'
    for(let i=0;i<node.length;i++){
      range.setStart(node,i);range.setEnd(node,i+1)
      ink.fillText(node.data[i],range.getBoundingClientRect().left-box.left,baseline)
    }
    const pixels=ink.getImageData(0,0,mask.width,mask.height).data,strokes=[]
    let left=mask.width,right=0
    for(let j=0;j<pixels.length;j+=4){
      if(pixels[j+3]<110)continue
      const sx=(j/4)%mask.width
      left=Math.min(left,sx);right=Math.max(right,sx)
      strokes.push(j/4)
    }
    density=strokes.length/4
    for(let i=0;i<count;i++){
      const k=strokes[Math.floor(r[i]*strokes.length)]||0,sx=k%mask.width
      fromX[i]=(sx+.5)*.5;fromY[i]=(Math.floor(k/mask.width)+.5)*.5
      flow[i]=(sx-left)/Math.max(1,right-left)
    }
  }
  // Leave the full-screen canvas unallocated until a scroll needs particles.
  let dirty=true
  function invalidate(){dirty=true;wake()}
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    const dpr=Math.min(2,devicePixelRatio)
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    g.globalCompositeOperation='lighter'
    sampleTitle()
    dirty=false
  }
  if(window.ResizeObserver){
    const sizeObserver=new ResizeObserver(invalidate)
    sizeObserver.observe(canvas)
    sizeObserver.observe(title)
  }else addEventListener('resize',invalidate)
  document.fonts.ready.then(invalidate)
  canvas.parentElement.addEventListener('pointermove',e=>{
    if(!visible||e.pointerType!=='mouse')return
    const box=canvas.getBoundingClientRect()
    px=e.clientX-box.left;py=e.clientY-box.top
  })
  canvas.parentElement.addEventListener('pointerleave',()=>px=-500)
  function paint(now){
    raf=0
    if(!visible||document.hidden)return
    const dt=now-last
    if(dt<29&&p===target){wake();return}
    last=now
    if(Math.abs(target-p)<.0005||reduced.matches)p=target
    else p+=(target-p)*(1-Math.exp(-Math.min(dt,38)/57))
    const reveal=ease((p-.01)/.085)
    const sweep=ease((p-.26)/.50)
    renderPage(p,reveal,sweep)
    const active=(p>0&&p<.76||p!==target)&&!reduced.matches
    if(canvas.hidden===active)canvas.hidden=!active
    if(!active)return
    if(dirty)resize()
    if(w&&h)g.clearRect(0,0,w,h)
    if(!w||!h)return
    const mobile=w<761||w/h<.8
    const scale=Math.min(1.32,Math.max(.7,w/1390))
    const viewport=canvas.getBoundingClientRect(),dest=product.getBoundingClientRect()
    const tx=dest.left-viewport.left,ty=dest.top-viewport.top
    if(reveal>0&&density){
      const box=title.getBoundingClientRect(),ox=box.left-viewport.left,oy=box.top-viewport.top
      const limit=mobile?11500:count,core=Math.min(limit,Math.ceil(density*1.75))
      for(let i=0;i<limit;i++){
        const m=u[i],n=v[i],f=flow[i]
        // Keep nearby strokes together while distributing points across the photo.
        const x=.68*f+.32*m
        const a=ease((p-.075-.05*f-.075*(r[i]*97%1))/(.25+.12*x))
        if(i>=core&&a===0)continue
        const alpha=reveal*(1-ease((sweep*1.28-x+.06)/.32))
        if(alpha<.001)continue
        let xx=mix(ox+fromX[i],tx+dest.width*x,a)
        let yy=mix(oy+fromY[i],ty+dest.height*n,a)
        const dx=xx-px,dy=yy-py,dist=dx*dx+dy*dy
        if(dist<19600){const push=(1-dist/19600)**3*a*(1-a);xx+=dx*push;yy+=dy*push}
        const size=mix(1.01+.33*n,(.85+m*.86)*scale,a)
        g.fillStyle=a<.05?'#e1edff':palette[Math.max(Math.floor(r[i]*3.26),Math.floor((1-a)*3.85))]
        g.globalAlpha=alpha*(i<core?1:ease(a*2))*(.36+.62*n)*(1-.61*a)
        g.fillRect(xx-size/2,yy-size/2,size,size)
      }
    }
    wake()
  }
  function wake(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(paint)}
  document.addEventListener('visibilitychange',wake)
  return (progress,on,snap)=>{
    if(!visible||snap)p=progress
    if(snap)renderPage(p,ease((p-.01)/.085),ease((p-.26)/.50))
    target=progress;visible=on;wake()
  }
}

