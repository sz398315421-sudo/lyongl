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
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    const dpr=Math.min(2,devicePixelRatio)
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    g.globalCompositeOperation='lighter'
    sampleTitle();wake()
  }
  new ResizeObserver(resize).observe(canvas)
  new ResizeObserver(()=>{sampleTitle();wake()}).observe(title)
  document.fonts.ready.then(resize)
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
    // The image and the leading edge of the stream share the same scroll coordinate.
    const sweep=ease((p-.378)/.438)
    renderPage(p,reveal,sweep)
    g.clearRect(0,0,w,h)
    if(p===0&&target===0||reduced.matches)return
    if(p===target&&p>=.83)return
    const t=now*.001,mobile=w<761||w/h<.8
    const b=ease((p-.27)/.43)
    const alpha=reveal*(1-ease((p-.47)/.36))
    const viewport=canvas.getBoundingClientRect(),dest=product.getBoundingClientRect()
    const center=mix(h*.5,dest.top-viewport.top+dest.height/2,ease((p-.18)/.42))
    const wave=ease((p-.19)/.26)*(1-ease((p-.41)/.26))*.7,scale=Math.min(1.32,Math.max(.7,w/1390))
    if(wave>0){
      const cols=Math.min(390,Math.floor(w/3.55)),rows=mobile?26:49
      for(let j=0;j<rows;j++){
        const d=j/rows
        g.fillStyle=j%8===0?'#85baff':'#337fff'
        for(let k=0;k<cols;k++){
          const s=k/cols,q=s*w,middle=Math.abs(s-.5)*2
          let z=center+Math.min(h*.18,w*.21)*(.54*Math.cos(s*8+d*3+t*.78)+.36*Math.sin(s*12-d+t*.6)+.66*(d-.5))
          z+=(1-Math.min(1,Math.abs(q-px)/150))*Math.cos(q*.028+t*4)*19
          g.globalAlpha=wave*(.12+.62*Math.sin(s*5+t*.6+d)**6)*(.22+.82*middle)
          g.fillRect(q,z,1.55*scale,1.38*scale)
        }
      }
    }
    if(alpha>.001&&density){
      const box=title.getBoundingClientRect(),ox=box.left-viewport.left,oy=box.top-viewport.top
      const limit=mobile?11500:count,core=Math.min(limit,Math.ceil(density*1.75))
      const spread=Math.min(h*.175,w*.245)
      for(let i=0;i<limit;i++){
        const m=u[i],n=v[i],f=flow[i]
        const a=ease((p-.075-.064*f-.048*m)/.225)
        if(i>=core&&a===0)continue
        const lock=ease(b*1.35-.35*n)
        const lane=.63*f+.37*m
        const wx=(lane*1.24-.12)*w
        const wy=center+spread*(.72*Math.sin(lane*8-t*.92+1.7*n)+.36*Math.cos(lane*13+t*.83-n)+.65*(m-.5))
        const drift=a*(1-a)*spread
        let xx=mix(mix(ox+fromX[i],wx,a)+drift*Math.sin(7*f+t*.6+m*2),dest.left-viewport.left+dest.width*(sweep*1.28-.14+(m-.52)*.18+.025*Math.sin(n*6+t)),lock)
        let yy=mix(mix(oy+fromY[i],wy,a)+drift*(n-.5)*1.5,center+dest.height*(n-.5)*(.94+.12*m),lock)
        const dx=xx-px,dy=yy-py,dist=dx*dx+dy*dy
        if(dist<19600){const push=(1-dist/19600)**3*a*(1-lock);xx+=dx*push;yy+=dy*push}
        const size=mix(1.01+.33*n,(.85+m*.86)*scale,a)
        g.fillStyle=a<.05?'#e1edff':palette[Math.max(Math.floor(r[i]*3.26),Math.floor((1-a)*3.85))]
        g.globalAlpha=alpha*(i<core?1:ease(a*2))*(.36+.62*n)*(1-.61*a)*(1-.28*lock)
        g.fillRect(xx-size/2,yy-size/2,size,size)
      }
    }
    wake()
  }
  function wake(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(paint)}
  document.addEventListener('visibilitychange',wake)
  return (progress,on)=>{
    if(!visible)p=progress
    target=progress;visible=on;wake()
  }
}

