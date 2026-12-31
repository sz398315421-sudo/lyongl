;(() => {
const root=document.querySelector('.world')
if(!root)return
const find=s=>root.querySelector(s)
// Domestic customers are grouped by automaker city, overseas by brand country.
const points=[
 ['深圳',114.06,22.55,0,'深圳市南山区打石一路深圳国际创新谷 6 栋 B 座 1009 号','深圳办公室'],
 ['武汉',114.16,30.49,0,'武汉经济技术开发区','武汉研发中心'],
 ['绍兴 · 新昌',120.9,29.5,0,'浙江省绍兴市新昌县','华东智造基地'],
 ['合肥',117.23,31.82,1,'江淮汽车 · 高端车型 HUD 项目量产交付。'],
 ['广州',113.26,23.13,1,'广汽、广汽丰田 · AR-HUD 项目及高端车型 HUD 量产交付。'],
 ['杭州',120.16,30.27,1,'吉利汽车 · 联合开发光波导 LCoS AR-HUD。'],
 ['芜湖',118.38,31.33,1,'奇瑞汽车 · 光场屏项目定点。'],
 ['长春',125.32,43.82,1,'中国一汽 · DAB 项目定点。'],
 ['徐州',117.28,34.2,1,'徐工汽车 · 轻卡域控项目定点。'],
 ['重庆',106.55,29.56,1,'长安汽车 · 海外车型项目。'],
 ['保定',115.46,38.87,1,'长城汽车 · 海外车型项目。'],
 ['俄罗斯',90,60,2,'AURUS、LADA（拉达）'],
 ['法国',2.35,46.6,2,'Renault（雷诺）、Ligier'],
 ['德国',10.45,51.16,2,'Volkswagen（大众）'],
 ['越南',108,15,2,'THACO Bus · 客车项目。'],
 ['日本',138,36,2,'三菱汽车、日野汽车'],
 ['韩国',127.8,36.4,2,'Hyundai（现代汽车）'],
 ['美国',-98,39,2,'Chevrolet（雪佛兰）']
]
const cv=find('canvas'),ctx=cv.getContext('2d'),groups=[...root.querySelectorAll('.geo-tabs button')]
const cities=find('.geo-list'),spin=find('.geo-spin'),reset=find('.geo-reset'),tip=find('.geo-tip')
const pi=Math.PI,rad=pi/180,{sin,cos}=Math
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const mix=(a,b,f)=>a+(b-a)*f
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const wrap=a=>((a%360)+540)%360-180
const tint=()=>group===0?'#62e2ff':'#ffac68'
const mini=()=>innerWidth<=900
let w,h,x0,y0,r,unit,group=0,idx=0,lon=107,lat=27,zoom=1,goal=null,drag=null,spots=[],cloud=[],sea,normal
let dirty=true,last=0,visible=false,playing=!reduced.matches,hover=-1,close=false
const centers=[[116,27,8.3],[116,33,4.75],[96,38,1]]
function tools(){
 spin.dataset.on=playing
 spin.setAttribute('aria-label',playing?'暂停自转':'开始自转')
 spin.hidden=close
 reset.hidden=!close
}
function hideTip(){
 hover=-1
 tip.hidden=true
 cv.style.cursor='grab'
 dirty=true
}
// Ease rotation first on approach and scale first on departure. Use log distance
// so the apparent zoom rate stays even, including a reversal mid-flight.
function travel(x,y,z){
 hideTip()
 close=z>1
 tools()
 const dx=wrap(x-lon)
 const duration=Math.min(2200,Math.max(550,Math.abs(dx)*9,Math.abs(Math.log(z/zoom))*690+360))
 goal={start:performance.now(),duration,a:lon,b:lat,dx,y,from:zoom,z}
 if(reduced.matches){lon+=dx;lat=y;zoom=z;goal=null}
 dirty=true
}
function focusPoint(i,move=true){
 idx=i
 const [name,x,y,t,text,role]=points[i]
 find('.geo-info h3').textContent=role||name
 find('.geo-info p').textContent=text
 for(const b of cities.children)b.setAttribute('aria-pressed',+b.dataset.id===i)
 if(move){
  playing=false
  travel(x-(t===2?9:0),y+(t===2?2:0),centers[t][2])
 }
 dirty=true
}
function choose(g,initial=false){
 group=g
 groups.forEach((b,k)=>b.setAttribute('aria-pressed',g===k))
 cities.replaceChildren()
 root.style.setProperty('--point',tint())
 points.forEach(([name,x,y,t],i)=>{
  if(t!==g)return
  const b=document.createElement('button')
  b.textContent=name;b.dataset.id=i;b.onclick=()=>focusPoint(i)
  cities.append(b)
 })
 focusPoint(points.findIndex(p=>p[3]===g),false)
 if(!initial)travel(...centers[g])
 tools()
}
groups.forEach((b,i)=>{
 b.querySelector('strong').textContent=String(points.filter(p=>p[3]===i).length).padStart(2,'0')
 b.onclick=()=>choose(i)
})
reset.onclick=()=>travel(107,27,1)
spin.onclick=()=>{playing=!playing;hideTip();tools()}
reduced.addEventListener('change',()=>{if(reduced.matches){playing=false;tools()}})
let labelFont,selectedFont,labelColor
function resize(){
 if(!cv.clientWidth||!cv.clientHeight)return
 const style=getComputedStyle(cv)
 labelFont=style.fontSize+' '+style.fontFamily
 selectedFont='600 '+getComputedStyle(document.documentElement).fontSize+' '+style.fontFamily
 labelColor=style.color
 w=cv.clientWidth;h=cv.clientHeight
 const dpr=Math.min(1.8,devicePixelRatio)
 cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)
 ctx.setTransform(dpr,0,0,dpr,0,0)
 unit=Math.min(w*.405,h*.425)
 x0=w*(mini()?.5:.544);y0=h*.5
 hideTip()
}
if(window.ResizeObserver)new ResizeObserver(resize).observe(cv)
else addEventListener('resize',resize)
if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting
 last=0
 if(visible)resize()
 else hideTip()
}).observe(cv)
else{visible=true;resize()}
function gradient(x,y,start,end,colors){
 let g=ctx.createRadialGradient(x,y,start,x,y,end)
 for(const [pos,col] of colors)g.addColorStop(pos,col)
 return g
}
function circle(x,y,rr,c){
 ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,rr,0,2*pi);ctx.fill()
}
function light(x,y,rr,col){
 circle(x,y,rr,gradient(x,y,0,rr,[[0,col],[1,'transparent']]))
}
function camera(){
 const ca=cos(lon*rad),sa=sin(lon*rad),cb=cos(lat*rad),sb=sin(lat*rad)
 return (x,y,z)=>{
  const p=x*sa+z*ca
  return [x*ca-z*sa,y*cb-p*sb,p*cb+y*sb]
 }
}
function vec(a,b){return [sin(a*rad)*cos(b*rad),sin(b*rad),cos(a*rad)*cos(b*rad)]}
function orb(){
 const angle=camera()
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 light(x0-r*.58,y0-r*.70,r*.66,'#2265d6aa')
 light(x0+r*.6,y0+r*.43,r*.7,'#044d9522')
 circle(x0,y0,r*1.23,gradient(x0,y0,r*.96,r*1.23,[[0,'#399cffbb'],[.2,'#186fff33'],[1,'transparent']]))
 ctx.restore()
 circle(x0,y0,r,gradient(x0-r*.57,y0-r*.72,0,2*r,[[0,'#4086cb'],[.17,'#195390'],[.38,'#0a2a54'],[.74,'#040e20'],[1,'#010815']]))
 const batches=Array.from({length:12},()=>new Path2D())
 for(const p of cloud){
   const [x,y,z]=angle(...p)
   if(z<=.032)continue
   const L=clamp(.27-x*.41+y*.63+z*.3,0,1)
   const v=clamp(Math.floor((L*.75+p[3]*.25)*Math.pow(z,.27)*13),0,11)
   const a=x0+r*x,b=y0-r*y,d=unit*(.0016+.002*z)*Math.sqrt(zoom)
   if(a<0||a>w||b<0||b>h)continue
   batches[v].moveTo(a+d,b);batches[v].arc(a,b,d,0,pi*2)
 }
 batches.forEach((path,k)=>{
  ctx.fillStyle='rgba('+(34+k*12)+','+(113+k*12)+',255,'+(.2+k*.067)+')'
  ctx.fill(path)
 })
 circle(x0,y0,r,gradient(x0,y0,r*.73,r,[[0,'#367eff00'],[.63,'#367eff12'],[.92,'#4094ff42'],[1,'#93eeffb9']]))
 const gl=ctx.createLinearGradient(x0-r,y0-r,x0+r*.6,y0+r*.7)
 gl.addColorStop(0,'white');gl.addColorStop(.32,'#b1faff');gl.addColorStop(.8,'#326be555');gl.addColorStop(1,'#1b417833')
 ctx.strokeStyle=gl;ctx.lineWidth=1.7;ctx.stroke()
 ctx.globalCompositeOperation='lighter'
 light(x0-r*.628,y0-r*.779,r*.13,'#d0faff')
 ctx.globalCompositeOperation='source-over'
 return (a,b)=>{let [x,y,z]=angle(...vec(a,b));return [x0+r*x,y0-r*y,z>.02]}
}
const terrain=document.createElement('canvas')
function makeTerrain(){
 terrain.width=2048;terrain.height=1024
 const g=terrain.getContext('2d'),a=g.createImageData(2048,1024)
 for(let k=0;k<sea.length;k+=4){
  const land=1-sea[k]/255,relief=(normal[k]-normal[k+1])*.17
  a.data[k]=5+land*(14+relief*.55)
  a.data[k+1]=19+land*(40+relief)
  a.data[k+2]=42+land*(72+relief*1.35)
  a.data[k+3]=255
 }
 g.putImageData(a,0,0)
 normal=null
}
function detailMap(){
 const sy=cos(lat*rad),px=r*rad
 const left=x0-(wrap(lon)+180)*px*sy,top=y0-(90-lat)*px
 const width=360*px*sy
 ctx.save()
 ctx.fillStyle='#05132a';ctx.fillRect(0,0,w,h)
 for(let offset=-1;offset<2;offset++)ctx.drawImage(terrain,left+offset*width,top,width,180*px)
 const proj=(a,b)=>{const x=x0+wrap(a-lon)*px*sy,y=y0+(lat-b)*px;return [x,y,x>12&&x<w-12&&y>12&&y<h-12]}
 ctx.fillStyle='#69c6ff55';ctx.beginPath()
 const step=mini()?4:5
 for(let j=0;j<h;j+=step){
  const b=lat+(y0-j)/px,row=Math.floor((90-b)*1024/180)*2048
  for(let i=0;i<w;i+=step){
   const lng=lon+(i-x0)/(px*sy)
   const pos=(row+(Math.floor((lng+180)*2048/360)&2047))*4
   if(sea[pos]<120){ctx.moveTo(i+.88,j);ctx.arc(i,j,.88,0,pi*2)}
  }
 }
 ctx.fill()
 ctx.strokeStyle='#9cd9ff19';ctx.lineWidth=1;ctx.beginPath()
 for(let k=-180;k<=180;k+=5){
  const [x,y]=proj(k,k)
  ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.moveTo(0,y);ctx.lineTo(w,y)
 }
 ctx.stroke()
 ctx.restore()
 return proj
}
function paint(){
 if(!unit||!cloud.length)return
 ctx.clearRect(0,0,w,h)
 r=unit*zoom
 const blend=smooth((zoom-1.3)/2.1)
 const sphere=blend<1?orb():null
 ctx.globalAlpha=blend
 const map=blend>0?detailMap():null
 ctx.globalAlpha=1
 spots=[]
 points.forEach(([name,a,b,t],i)=>{
  if(t!==group)return
  const p=sphere?sphere(a,b):map(a,b),q=map?map(a,b):p
  const x=mix(p[0],q[0],blend),y=mix(p[1],q[1],blend)
  if(!p[2]||x<10||x>w-10||y<10||y>h-10)return
  spots.push({x,y,name,i})
 })
 const c=tint(),labels=[]
 spots.sort((a,b)=>(b.i===idx)-(a.i===idx))
 for(const {x,y,i,name} of spots){
  const chosen=i===(hover<0?idx:hover)
  if(chosen)light(x,y,30,c+'aa')
  circle(x,y,chosen?6:3.8,c);circle(x,y,chosen?2.8:1.55,'white')
  if(hover===i)continue
  if(!chosen&&blend===0)continue
  ctx.globalAlpha=chosen?1:smooth((blend-.5)*2)
  const side={'徐州':-1,'合肥':-1,'芜湖':1,'杭州':1,'广州':-1,'长春':-1}
  let sign=side[name]|| (x>w*.64?-1:1)
  ctx.font=chosen?selectedFont:labelFont
  const length=ctx.measureText(name).width
  if(x+sign*(length+36)<8||x+sign*(length+36)>w-8)sign=-sign
  let ex=x+sign*mix(Math.min(76,w*.13),chosen?46:22,blend)
  let ey=y+mix(y<55?36:-38,({'合肥':7,'芜湖':-16,'杭州':12,'徐州':-9}[name]||0),blend)
  for(let k=0;k<5&&labels.some(l=>Math.abs(l.x-ex)<58&&Math.abs(l.y-ey)<24);k++)ey+=25
  ex=clamp(ex,sign===1?8:length+10,sign===1?w-length-10:w-8);ey=clamp(ey,16,h-16)
  labels.push({x:ex,y:ey})
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(ex-x)*.6,ey);ctx.lineTo(ex,ey)
  ctx.strokeStyle=chosen?c:'#a2c4ef';ctx.lineWidth=1;ctx.stroke()
  ctx.textBaseline='middle';ctx.textAlign=sign===1?'left':'right'
  ctx.fillStyle=labelColor;ctx.shadowColor='#001027';ctx.shadowBlur=6
  ctx.fillText(name,ex+sign*5,ey);ctx.shadowBlur=0
  ctx.globalAlpha=1
 }
}
function hit(e){
 const box=cv.getBoundingClientRect()
 let best=null,dist=e.pointerType==='touch'?20:12
 for(const s of spots){
  const d=Math.hypot(e.clientX-box.left-s.x,e.clientY-box.top-s.y)
  if(d<dist){dist=d;best=s}
 }
 return best
}
function preview(s){
 if(!s){if(hover>=0)hideTip();return}
 if(hover===s.i)return
 hover=s.i
 const [name,x,y,t,text,role]=points[hover]
 tip.querySelector('strong').textContent=role||name
 tip.querySelector('p').textContent=text
 tip.hidden=false
 tip.style.left=clamp(s.x+(s.x>w*.6?-tip.offsetWidth-20:20),8,w-tip.offsetWidth-8)+'px'
 tip.style.top=clamp(s.y-tip.offsetHeight/2,8,h-tip.offsetHeight-8)+'px'
 cv.style.cursor='pointer'
 dirty=true
}
cv.onpointerdown=e=>{
 if(drag)return
 drag={x:e.clientX,y:e.clientY,a:lon,b:lat,id:e.pointerId}
 cv.setPointerCapture(e.pointerId)
 hideTip()
}
cv.onpointermove=e=>{
 if(!drag){if(e.pointerType==='mouse'&&!goal)preview(hit(e));return}
 if(drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.moved&&Math.hypot(dx,dy)<5)return
 if(!drag.moved){
  drag.moved=true;drag.a=lon;drag.b=lat;goal=null
  close=zoom>1.5
  if(!close)playing=false
  tools()
 }
 cv.style.cursor='grabbing'
 lon=drag.a-dx/(r*rad*Math.max(.38,cos(drag.b*rad)))
 lat=clamp(drag.b+dy/(r*rad),-72,72)
 dirty=true
}
cv.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 const s=hit(e)
 if(!drag.moved&&s)focusPoint(s.i)
 else if(drag.moved&&zoom!==(close?centers[group][2]:1))travel(lon,lat,close?centers[group][2]:1)
 drag=null;hideTip()
}
cv.onpointerleave=hideTip
cv.onpointercancel=()=>{drag=null;hideTip()}
function tick(now){
 requestAnimationFrame(tick)
 if(!visible||!unit||now-last<16)return
 const dt=Math.min(.08,(now-last)/1000);last=now
 if(goal){
  const g=goal,t=reduced.matches?1:clamp((now-g.start)/g.duration,0,1)
  const approaching=g.z>g.from,departing=g.z<g.from
  const pan=smooth(approaching?t/.76:departing?(t-.26)/.74:t)
  const scale=smooth(approaching?(t-.26)/.74:departing?t/.76:t)
  lon=g.a+g.dx*pan;lat=mix(g.b,g.y,pan)
  zoom=g.from*Math.pow(g.z/g.from,scale)
  if(t>=1){zoom=g.z;goal=null}
  dirty=true
 }else if(playing&&!drag&&hover<0&&!close){lon-=dt*1.65;dirty=true}
 if(dirty){paint();dirty=false}
}
choose(0,true)
Promise.all(earthMaps.map(async src=>{
 const m=new Image();m.src=src;await m.decode()
 const c=document.createElement('canvas');c.width=2048;c.height=1024
 const g=c.getContext('2d');g.drawImage(m,0,0)
 return g.getImageData(0,0,2048,1024).data
})).then(maps=>{
 ;[sea,normal]=maps
 const N=63500
 for(let i=0;i<N;i++){
  const a=(i*137.50776405)%360-180,b=Math.asin(1-(2*i+1)/N)/rad
  const k=(Math.floor((90-b)*1024/180)*2048+Math.floor((a+180)*2048/360))*4
  if(sea[k]<140)cloud.push([...vec(a,b),((i*41)%79)/78])
 }
 makeTerrain();dirty=true;requestAnimationFrame(tick)
})
})()
