;(() => {
const root=document.querySelector('.world')
if(!root)return
const find=s=>root.querySelector(s)
// Domestic customers are grouped by automaker city, overseas by brand country.
const data=[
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
const globe=find('.earth'),canvas=find('canvas'),ctx=canvas.getContext('2d'),orbit=find('.orbit'),tip=find('.location-tip'),line=find('path'),spin=find('.spin')
const layers=[...root.querySelectorAll('.layers button')],enabled=[true,true],pins=[],links=[]
const rad=Math.PI/180,limit=(v,l,h)=>Math.min(h,Math.max(l,v))
let lon=100,lat=24,active=-1,locked=false,drag=null,target=null,playing=!reduced.matches,visible=true,last=0
let size,frame,base,shade,texture,dirty=true,projection=true
function updateSpin(){
 spin.dataset.playing=playing
 spin.setAttribute('aria-label',playing?'暂停自动旋转':'开始自动旋转')
}
function clear(){
 active=-1;locked=false;target=null;tip.hidden=true;line.removeAttribute('d')
 links.forEach(b=>b.removeAttribute('aria-current'))
 pins.forEach(b=>b.classList.remove('picked'))
}
function select(i,focus=false,pin=false){
 clear()
 active=i;locked=pin
 const [name,x,y,type,desc,role]=data[i]
 if(focus)target={x:lon+((x-lon)%360+540)%360-180,y}
 links[i].setAttribute('aria-current','location')
 pins[i].classList.add('picked')
 tip.dataset.type=+!!type
 tip.querySelector('small').textContent=['公司网点','国内客户 · 车企所在城市','海外客户 · 品牌所属国家'][type]
 tip.querySelector('h2').textContent=name
 tip.querySelector('p').textContent=role?role+'\n'+desc:desc
 dirty=true
}
const headings=['公司网点','国内客户','海外客户']
headings.forEach((title,type)=>{
 const layer=+!!type
 const group=document.createElement('div')
 group.dataset.type=layer
 group.innerHTML='<h2>'+title+'</h2>'
 find('.locations').append(group)

 data.forEach(([name,x,y,t],i)=>{
  if(type!==t)return
  const link=document.createElement('button'),mark=document.createElement('button')
  links[i]=link;pins[i]=mark
  link.textContent=name;mark.dataset.type=layer;mark.setAttribute('aria-label',name);mark.tabIndex=-1
  group.append(link);find('.pins').append(mark)
  link.onclick=()=>{
    select(i,true,true)
    if(innerWidth<=900)orbit.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'})
  }
  mark.onpointerenter=e=>{if(e.pointerType==='mouse'&&!drag&&!target&&!locked)select(i)}
  mark.onpointerleave=()=>{if(!locked&&active===i)clear()}
  mark.onclick=()=>select(i,false,true)
 })
})
layers.forEach((button,type)=>{
 button.querySelector('strong').textContent=data.filter(p=>+!!p[3]===type).length
 button.onclick=()=>{
  clear()
  enabled[type]=!enabled[type]
  if(!enabled.includes(true))enabled.fill(true)
  layers.forEach((b,k)=>{
   b.setAttribute('aria-pressed',enabled[k])
   for(const g of find('.locations').children)g.hidden=!enabled[g.dataset.type]
  })
  dirty=true

 }
})
spin.onclick=()=>{clear();playing=!playing;updateSpin()}
updateSpin()
document.addEventListener('keydown',e=>{if(e.key==='Escape')clear()})
document.addEventListener('pointerdown',e=>{if(!root.contains(e.target)||e.target===orbit)clear()})
globe.onpointerdown=e=>{
 if(e.target.closest('button'))return
 clear();globe.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,lon,lat}
}
globe.onpointermove=e=>{
 if(!drag)return
 lon=drag.lon-(e.clientX-drag.x)*135/globe.clientWidth
 lat=limit(drag.lat+(e.clientY-drag.y)*125/globe.clientWidth,-75,75)
 projection=dirty=true
}
globe.onlostpointercapture=()=>{drag=null;last=0}
function position(){
 const w=orbit.clientWidth,h=orbit.clientHeight,r=globe.clientWidth/2
 const c=Math.cos(lat*rad),s=Math.sin(lat*rad)
 const points=[]
 data.forEach(([name,x,y,t],i)=>{
  const a=(x-lon)*rad,b=y*rad,z=Math.cos(a)*Math.cos(b)
  const px=w/2+r*Math.sin(a)*Math.cos(b),py=h/2-r*(c*Math.sin(b)-s*z)
  const p=pins[i]
  p.hidden=!enabled[+!!t]||c*z+s*Math.sin(b)<.055
  if(!p.hidden)points.push({px,py,i,t,p})
 })
 // Separate nearby cities in screen space while keeping their geographic anchors.
 const gap=Math.max(17,Math.min(26,w*.034))
 for(let pass=0;pass<16;pass++){
  for(let j=0;j<points.length;j++)for(let k=0;k<j;k++){
   const a=points[j],b=points[k],dx=a.px-b.px,dy=a.py-b.py
   const dist=Math.hypot(dx,dy)||.01
   if(dist>=gap)continue
   const f=(gap-dist)*.5/dist
   a.px+=dx*f;a.py+=dy*f;b.px-=dx*f;b.py-=dy*f
  }
 }
 if(active>=0&&pins[active].hidden){tip.hidden=true;line.removeAttribute('d')}
 points.forEach(({px,py,i,t,p})=>{
  p.style.left=(px-w/2+r)+'px';p.style.top=(py-h/2+r)+'px'
  if(active!==i)return
  if(p.hidden){tip.hidden=true;line.removeAttribute('d');return}
  tip.hidden=false
  const tw=tip.offsetWidth,th=tip.offsetHeight,right=px<w/2
  const tx=right?w-tw-10:10
  const ty=limit(py<h/2?py+38:py-38-th,4,h-th-5)
  tip.style.left=tx+'px';tip.style.top=ty+'px'
  const end=right?tx:tx+tw,ey=ty+th/2
  line.setAttribute('stroke',t?'#ff995d':'#58caff')
  line.setAttribute('d','M'+px+' '+py+' L'+(px+(end-px)*.55)+' '+ey+' H'+end)
 })
}
// Orthographic sphere: cache latitude and longitude for each pixel until tilt changes.
function project(){
 const s=Math.sin(lat*rad),c=Math.cos(lat*rad)
 for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k++){
  const x=(i+.5)*2/size-1,y=1-(j+.5)*2/size,z2=1-x*x-y*y
  if(z2<0){base[k]=-1;continue}
  const z=Math.sqrt(z2)
  const v=limit(Math.floor(512-Math.asin(limit(y*c+z*s,-1,1))*1024/Math.PI),0,1023)
  base[k]=v*2048+((1024+Math.atan2(x,z*c-y*s)*1024/Math.PI)&2047)
  shade[k]=Math.round(16*(1-z)-9*y-5*x-72*(1-z)**9)
 }
 projection=false
}
function render(){
 if(!texture||!size)return
 if(projection)project()
 const shift=Math.round(lon*2048/360),out=frame.data
 for(let k=0;k<base.length;k++){
  const v=base[k];if(v<0)continue
  const idx=((v&~2047)|((v+shift)&2047))*3,p=k*4,d=shade[k]
  out[p]=texture[idx]-d;out[p+1]=texture[idx+1]-d;out[p+2]=texture[idx+2]-d*1.25;out[p+3]=255
 }
 ctx.putImageData(frame,0,0)
}
function resize(){
 size=canvas.width=canvas.height=Math.min(960,Math.round(globe.clientWidth*devicePixelRatio))
 frame=ctx.createImageData(size,size);base=new Int32Array(size*size);shade=new Int8Array(size*size)
 projection=dirty=true
}
new ResizeObserver(resize).observe(globe)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0}).observe(orbit)
Promise.all(window.earthMaps.map(src=>{const img=new Image();img.src=src;return img.decode().then(()=>img)})).then(images=>{
 const a=document.createElement('canvas');a.width=2048;a.height=1024
 const g=a.getContext('2d',{willReadFrequently:true})
 const [water,normal]=images.map(img=>{g.drawImage(img,0,0);return g.getImageData(0,0,2048,1024).data})
 texture=new Uint8ClampedArray(2048*1024*3)
 for(let k=0,j=0;k<water.length;k+=4,j+=3){
  const sea=water[k]/255,d=(normal[k]-normal[k+1])*.39*(1-sea)
  texture[j]=39-29*sea+d*.5;texture[j+1]=99-62*sea+d*.8;texture[j+2]=166-93*sea+d
 }
 dirty=true
})
function tick(now){
 requestAnimationFrame(tick)
 if(!visible||now-last<32)return
 const dt=Math.min(.08,(now-last)/1000);last=now
 if(target){
  const f=reduced.matches?1:1-Math.exp(-6*dt)
  lon+=(target.x-lon)*f;lat+=(target.y-lat)*f
  if(Math.abs(target.x-lon)+Math.abs(target.y-lat)<.15)target=null
  dirty=projection=true
 }else if(playing&&!drag&&active<0){lon-=dt*4;dirty=true}
 if(dirty){render();position();dirty=false}
}
requestAnimationFrame(tick)
})()
