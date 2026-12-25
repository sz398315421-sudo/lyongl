'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=n=>Math.min(1,Math.max(0,n))
function ease(p){p=clamp(p);return p*p*(3-2*p)}
const menu=$('.menu')
function toggleMenu(open){
  $('#header').classList.toggle('open',open)
  menu.setAttribute('aria-expanded',open)
}
const entrances = new WeakMap()
function enter(el, delay=0, direction=1, restart=false) {
  if (reduced.matches || !el.animate || el.matches(':focus-visible')) return
  const current = entrances.get(el)
  // A translated element can briefly cross the observer boundary during its own entrance.
  if (current?.playState === 'running' && !restart) return
  current?.cancel()
  const photo = el.matches('.tile,.news-photo,#about > img,.optic,.display img,#view')
  const small = el.matches('footer *,header *,button,dt,.more,.slider *,dialog *')
  const distance = small ? 28 : Math.min(76,innerWidth * .125)
  const start = photo
    ? { opacity:0, clipPath:direction > 0 ? 'inset(18% 5% 0)' : 'inset(0 5% 18%)', scale:'.94' }
    : { opacity:0, translate:'0 '+direction*distance+'px', scale:small ? '.94' : '.97' }
  const animation = el.animate([start,{}], {
    duration:photo ? 1120 : small ? 680 : 900,
    delay, easing:'cubic-bezier(.19,.76,.22,1)', fill:'backwards'
  })
  entrances.set(el,animation)
  if (el.matches('.tile,.news-photo,.optic')) {
    const img = el.querySelector('img')
    entrances.get(img)?.cancel()
    entrances.set(img,img.animate([{scale:'1.18'},{}], {
      duration:1350,delay,easing:'cubic-bezier(.2,.7,.22,1)',fill:'backwards'
    }))
  }
}
function sequence(items,direction=1) {
  items.forEach((el,i)=>enter(el,Math.min(i,5)*90,direction,true))
}
document.addEventListener('focusin',e=>entrances.get(e.target)?.cancel())
reduced.addEventListener('change',()=>{
  if(reduced.matches) all('*').forEach(el=>entrances.get(el)?.cancel())
})
  const groups=[
    [['光波导 AR-HUD','223 英寸虚像　·　20 米虚像距离','view',1368,26],['AR-HUD','增强现实抬头显示仪　·　2K 高清显示','ar',144,26],['W-HUD','风挡型抬头显示仪','windshield',136,25]],
    [['光波导光场屏 2.0','55 英寸虚像　·　7.5 米远视距离','waveguide',1366,66],['光场屏 1.0','车内大屏观影体验','light',1350,66],['虚拟智驾伴侣','看得见、聊得来的座舱伙伴','companion',1351,66]],
    [['SUPERO400','座舱域控制器　·　高端座舱','prod10',1308,61],['SUPERO200','座舱域控制器','prod11',1309,61],['SICURO400','多媒体信息系统　·　全景环视','prod12',1258,64],['SICURO 300','多媒体信息系统','prod13',5,64]],
    [['VISTA200','商用车电子后视镜','truckmirror',1314,62],['VISTA100','乘用车电子后视镜','prod17',1315,62],['HRS007','流媒体后视镜　·　4K + 1K 前后双录','mirror7',146,28],['HRS006','流媒体后视镜　·　2K + 2K 前后双录','mirror6',1201,28]]
  ]
const categories=['抬头显示仪','智能光显','车载多媒体','后视镜']
const legacy='http://www.hardstonemobile.cn/'
const photo=file=>'assets/'+file+'.webp'
const modelURL=([,,,id,lc])=>id===1368?'product.html':legacy+'TheListOfProducts/info.aspx?itemid='+id+'&lcid='+lc
function navigation(){
  const header=$('#header'),nav=$('#main-nav'), mobile=matchMedia('(max-width:900px)')
  const company=[
    ['企业介绍','about.html'],['企业文化','about.html#culture'],['荣誉与资质','about.html#honors'],['发展历程','about.html#history'],
    ['全球布局','about.html#global'],['合作伙伴','about.html#partners']
  ]
  const solutions=[['乘用车',87,10],['卡车 OEM',88,9],['大巴 OEM',1161,9]]
    .map(([label,id,lc])=>[label,legacy+'Solution/info.aspx?itemid='+id+'&lcid='+lc])
  const contact=[
    ['联系方式',legacy+'Contact/index.aspx'],['客户留言',legacy+'CustomerMessage/index.aspx'],
    ['技术支持',legacy+'TechnicalSupport/index.aspx'],['人才招聘',legacy+'TalentRecruitment/index.aspx']
  ]
  const sections=[
    ['首页','index.html'],['了解瀚思通','about.html',company],
    ['产品中心','products.html',categories],['解决方案','solutions.html',solutions],
    ['新闻中心',legacy+'IndustryNews/list.aspx'],['联系我们',contact[0][1],contact]
  ]
  const active=Number(document.body.dataset.section)
  nav.innerHTML=sections.map(([title,url,items],i)=>{
    const current=active===i?'class="current" aria-current="page"':''
    const link=`<a href="${url}" ${current}>${title}</a>`
    if(!items)return `<div class="branch b${i}">${link}</div>`
    const products=items===categories
    const content=products
      ? `<div class="fly-tabs families">${items.map(name=>`<button>${name}</button>`).join('')}</div>
         <div class="fly-info"></div><a class="fly-photo" tabindex="-1"><img alt=""><span></span></a>`
      : items.map(([name,href])=>`<a href="${href}">${name}</a>`).join('')
    return `<div class="branch b${i}">${link}
      <button class="expand" aria-label="展开${title}菜单" aria-controls="panel${i}" aria-expanded="false"></button>
      <div id="panel${i}" class="fly ${products?'catalog-menu':'quick-links'}" hidden>${content}</div></div>`
  }).join('')
  function activate(el,fn){
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!mobile.matches)fn()})
    el.addEventListener('focus',fn)
  }
  function showPhoto(panel,name,url,img){
    const card=panel.querySelector('.fly-photo')
    card.href=url
    card.firstChild.src=photo(img)
    card.lastChild.textContent=name
  }
  const panel=$('.catalog-menu'),info=panel.querySelector('.fly-info')
  const tabs=all('.families button')
  function select(k){
    tabs.forEach((tab,j)=>{
      tab.classList.toggle('chosen',k===j)
      tab.setAttribute('aria-pressed',k===j)
    })
    info.innerHTML=groups[k].map(m=>`<a href="${modelURL(m)}">${m[0]}</a>`).join('')
    const preview=m=>showPhoto(panel,m[0],modelURL(m),m[2])
    Array.from(info.children).forEach((a,j)=>activate(a,()=>preview(groups[k][j])))
    preview(groups[k][0])
  }
  tabs.forEach((tab,k)=>{
    activate(tab,()=>select(k))
    tab.onclick=()=>select(k)
  })
  select(0)
  let timer,opened
  function open(branch){
    clearTimeout(timer)
    opened=branch
    header.classList.toggle('expanded',!!branch)
    all('.expand').forEach(btn=>{
      const on=btn.parentElement===branch
      btn.setAttribute('aria-expanded',on)
      btn.nextElementSibling.hidden=!on
    })
  }
  function close(){open(null);toggleMenu(false)}
  all('.branch').forEach(branch=>{
    const btn=branch.querySelector('button')
    branch.onpointerenter=e=>{
      if(!mobile.matches&&e.pointerType==='mouse')open(btn?branch:null)
    }
    if(!btn)return
    btn.onclick=e=>open(opened===branch&&(mobile.matches||e.pointerType!=='mouse')?null:branch)
    branch.onkeydown=e=>{
      if(e.key==='ArrowDown'&&e.target.parentElement===branch){
        e.preventDefault();open(branch);branch.querySelector('.fly :is(a,button)').focus()
      }
    }
  })
  nav.onpointerleave=()=>{if(!mobile.matches)timer=setTimeout(()=>open(null),230)}
  nav.onpointerenter=()=>clearTimeout(timer)
  menu.onclick=()=>header.classList.contains('open')?close():toggleMenu(true)
  document.addEventListener('click',e=>{if(!header.contains(e.target)||e.target.closest('a'))close()})
  document.addEventListener('focusin',e=>{
    if(!header.contains(e.target))close()
    else if(opened&&!opened.contains(e.target)&&!e.target.closest('.branch'))open(null)
  })
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(opened){opened.querySelector('.expand').focus();open(null)}
    else if(header.classList.contains('open')){close();menu.focus()}
  })
  mobile.addEventListener('change',close)
  addEventListener('pagehide',close)
  function scroll(){header.classList.toggle('scrolled',scrollY>24)}
  addEventListener('scroll',scroll,{passive:true});scroll()
  if($('#catalog'))$('#catalog').innerHTML=groups.map((group,i)=>`<section><h2>${categories[i]}</h2><div>${group.map(m=>`<a href="${modelURL(m)}"><img src="${photo(m[2])}" alt=""><span class="more">${m[0]}</span></a>`).join('')}</div></section>`).join('')
}
navigation()
if($('.story')) showroom()
else if($('#assembly')) assembly()
else if($('#choose-truck')){
  const dialog=$('dialog')
  $('#choose-truck').onclick=()=>dialog.showModal()
  dialog.onclick=e=>{if(e.target===dialog||e.target.closest('button'))dialog.close()}
}

function showroom(){
  const buttons=all('.categories button'),screen=$('.display'),image=$('.display img'),room=$('.showroom'),film=$('video'),intro=$('.intro'),stage=$('.stage'),story=$('.story')
  const models=$('.models'),productHead=$('.product-header'),caption=$('.product-caption'),picker=$('.model-picker')
  let category=0,index=0
  function select(c,i=0,animate=true){
    const items=groups[c]
    if(category!==c||!models.childElementCount){
      models.replaceChildren(...items.map(([name],j)=>{
        const button=document.createElement('button')
        button.textContent=name
        button.onclick=()=>{if(index!==j)select(c,j)}
        return button
      }))
    }
    if(animate && c!==category) sequence([...models.children])
    category=c;index=(items.length+i)%items.length
    const [name,tag,file,id,lc]=items[index]
    $('#series-name').textContent=buttons[c].textContent
    $('#model-name').textContent=name
    $('#model-tag').textContent=tag
    $('#ordinal').textContent='0'+(index+1)+' / 0'+items.length
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===c))
    Array.from(models.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===index))
    image.src=photo(file)
    image.alt=name+' 应用示意'
    screen.setAttribute('aria-label','查看'+name)
    screen.href=$('.to-product').href=modelURL(items[index])
    if(animate) sequence([image,...caption.children])
  }
  buttons.forEach((b,i)=>b.onclick=()=>{if(i!==category)select(i)})
  room.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)&&!(e.target.closest('.models')&&['ArrowUp','ArrowDown'].includes(e.key)))return
    e.preventDefault()
    const direction=['ArrowRight','ArrowDown'].includes(e.key)?1:-1
    if(e.target.closest('.categories')){
      select((category+buttons.length+direction)%buttons.length)
      buttons[category].focus({preventScroll:true})
    }else{
      select(category,index+direction)
      if(e.target.closest('.models'))models.children[index].focus({preventScroll:true})
    }
  })
  let down
  const swipe=$('.feature')
  swipe.addEventListener('touchcancel',()=>{down=null})
  swipe.addEventListener('touchstart',e=>{down=e.touches[0]},{passive:true})
  swipe.addEventListener('touchend',e=>{if(!down)return
    let p=e.changedTouches[0],x=p.clientX-down.clientX,y=p.clientY-down.clientY
    if(Math.abs(x)>60&&Math.abs(y)<Math.abs(x)*.6)select(category,index+Math.sign(-x))
    down=null
  })
  let paused=reduced.matches,visible=true
  function sync(){
    const playing=!paused&&visible&&!document.hidden
    if(!playing)film.pause()
    else if(film.paused)film.play().catch(e=>{if(e.name!=='AbortError'){paused=true;sync()}})
  }
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync();update()})
  sync()
  const title=$('.headline h1'),sub=$('.headline p')
  const light=window.createLight($('#light'),screen,title,renderPage)
  let previous=-1
  function renderPage(p,reveal,sweep){
    if(p===previous)return
    // The hero and product panel share a sticky viewport. Their visibility changes
    // with scroll progress even when their rectangles do not move.
    if((previous<0 || previous>=.1) && p<.1)
      sequence([title,sub,$('.explore')],previous<0?1:-1)
    if(previous<.25 && p>=.25) sequence([$('.product-header h2'),...buttons])
    if(previous<.36 && p>=.36) sequence([...caption.children])
    if(previous<.47 && p>=.47) sequence([...$('.model-intro').children,...models.children])
    previous=p
    title.style.opacity=1-reveal
    sub.style.opacity=1-ease(p/.108)
    intro.style.opacity=1-ease((p-.05)/.4)
    intro.inert=p>.23
    room.style.opacity=ease((p-.2)/.21)
    productHead.style.opacity=ease((p-.25)/.29)
    caption.style.opacity=ease((p-.36)/.31)
    picker.style.opacity=ease((p-.47)/.29)
    screen.style.opacity=ease((p-.29)/.23)
    const edge=sweep*128-14
    screen.style.maskImage=sweep===1?'none':'linear-gradient(90deg,#000 '+(edge-14)+'%,transparent '+(edge+14)+'%)'
    room.inert=p<.8
  }
  function update(){
    const rect=story.getBoundingClientRect(),h=stage.offsetHeight
    let p=clamp(-rect.top/(rect.height-h))
    const soon=p>.52
    if(visible!==!soon){visible=!soon;sync()}
    if(reduced.matches)p=+(p>.5)
    light(p,rect.bottom>0&&rect.top<innerHeight)
  }
  function jump(c){
    if(c!==undefined)select(c)
    $('#products').scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
  }
  function follow(){
    const m=location.hash.match(/^#products-([0-3])$/)
    if(m)jump(+m[1])
  }
  addEventListener('hashchange',follow)
  all('[data-category]').forEach(a=>a.onclick=e=>{if(a.hash===location.hash){e.preventDefault();jump(+a.dataset.category)}})
  let frame=0
  const refresh=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;update()})}
  addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh)
  addEventListener('pageshow',refresh);select(0,0,false);follow();update()
  function bindDialog(opener,dialog){
    opener.onclick=()=>dialog.showModal()
    dialog.onclick=e=>{if(e.target===dialog||e.target.closest('button'))dialog.close()}
  }
  bindDialog($('#choose-truck'),$('dialog[aria-label="选择商用车方案"]'))
  bindDialog($('#contact-open'),$('#contact-dialog'))
}
function assembly(){
  const frame=$('#assembly'),range=$('#spread'),parts=all('.part'),links=all('.product-nav a')
  const flow = opticalFlow(frame,parts,i=>choose(i,false))
  let active=1,touched=false,anim=0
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
  const observer=new IntersectionObserver(([e])=>{
    if(e.isIntersecting){observer.disconnect();if(!touched)slide(100)}
  },{threshold:.42})
  observer.observe(frame)
  function mark(){
    let k=0
    ;[frame,$('#view'),$('#spec'),$('#contact')].forEach((s,i)=>{if(s.getBoundingClientRect().top<=Math.max(innerHeight*.33,100))k=i+1})
    links.forEach((a,i)=>{a.classList.toggle('selected',k===i);if(k===i)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
  }
  addEventListener('scroll',mark,{passive:true});mark()
}


const strip = $('.partner-strip')
if (strip) {
  const row = $('.logo-row')
  const copy = row.cloneNode(true)
  copy.setAttribute('aria-hidden','true')
  row.after(copy)
  strip.classList.add('scrolling')
}

// Observe each visible item again on every pass, including dynamically built model buttons.
if ('IntersectionObserver' in window) {
  const exits = new WeakMap()
  const observer = new IntersectionObserver(entries => {
    const groups = new Map()
    for (const entry of entries) {
      const el = entry.target
      if (!entry.isIntersecting) {
        // Ignore exits caused solely by the entrance translation itself.
        const box = entry.boundingClientRect
        const offset = parseFloat(getComputedStyle(el).translate.split(' ')[1]) || 0
        if (box.bottom - offset <= 0) exits.set(el,-1)
        else if (box.top - offset >= innerHeight) exits.set(el,1)
        continue
      }
      if (reduced.matches) continue
      if (el.closest('.showroom') && $('.showroom').inert) continue
      const group = el.closest('.news-grid,.vehicle-grid,.footer-grid,dl') || el.parentElement
      const index = groups.get(group) || 0
      groups.set(group,index+1)
      const direction = exits.get(el)
      exits.delete(el)
      enter(el,Math.min(index,5)*65,direction || 1,!!direction)
    }
  })
  all([
    '.brand','#main-nav .branch > a','.company-hero .wrap > *','.chapter > div:first-child','#profile > div + div','#catalog section','.tools > *','dialog:not(#viewer) > *',
    '.product-header h2','.categories button','.product-caption > *','.display img','.model-intro > *',
    '#solutions > h2','.tile','.tile h3','.tile p','.tile .round',
    '#about > img','.bio > :not(dl)','dt','dd','.partners h3','.logo-window',
    '.section-line :is(.overline,h2,a)','.news-photo','.article time','.article h3',
    '.inquiry-copy > *','.wordmark','.footer-grid > div > *','.copyright span','.copyright a',
    '.optic','#overview .wrap > *','.product-nav > *','.assembly-title > *',
    '.part img','.closed','.callout','.readout div > *','.readout button','.slider > *','.disclaimer',
    '#view','#view > *','#spec .wrap > :is(h2,p,h3)'
  ].join(',')).forEach(el=>observer.observe(el))
  const models = $('.models')
  if(models) {
    const watchModels = () => [...models.children].forEach(el=>observer.observe(el))
    watchModels()
    new MutationObserver(watchModels).observe(models,{childList:true})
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
  function project(layer,x,y,z){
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
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(frame)
  new ResizeObserver(()=>{dirty=true;sync()}).observe(frame)
  reduced.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  return {
    update(value){
      dirty=true
      open=value>=64
      sync()
    },
    seek(layer){
      index=order.indexOf(layer)
      elapsed=0
      sync()
    }
  }
}

if($('.company-nav')){
  const tabs=all('.company-nav a')
  function syncCompany(){
    const edge=$('.company-nav').getBoundingClientRect().bottom+16
    let active=tabs.filter(a=>$(a.hash).getBoundingClientRect().top<=edge).pop()||tabs[0]
    if(innerHeight+scrollY>=document.documentElement.scrollHeight-2)active=tabs.at(-1)
    if(!active.hasAttribute('aria-current')){
      const nav=active.parentElement
      if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=active.getBoundingClientRect().left+(active.offsetWidth-nav.clientWidth)/2
    }
    tabs.forEach(a=>a===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
  }
  addEventListener('scroll',syncCompany,{passive:true})
  addEventListener('resize',syncCompany)
  new ResizeObserver(syncCompany).observe($('main'))
  syncCompany()
}

if($('#history')){
  const events=all('.event-list ul'),slides=all('.years article'),rail=$('.year-rail'),buttons=all('.year-rail button')
  let index=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
  function positionYear(){
    if(rail.scrollWidth<=rail.clientWidth)return
    const b=buttons[index]
    const offset=b.getBoundingClientRect().left-rail.getBoundingClientRect().left
    rail.scrollBy({left:offset+(b.offsetWidth-rail.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'})
  }
  function chooseYear(n){
    const next=(n+slides.length)%slides.length
    if(next===index)return
    slides[index].hidden=events[index].hidden=true
    buttons[index].setAttribute('aria-pressed','false')
    index=next
    const slide=slides[index]
    slide.hidden=events[index].hidden=false
    buttons[index].setAttribute('aria-pressed','true')
    positionYear()
    if(!reduced.matches){
      slide.querySelector('img').animate([{opacity:.3,scale:1.04},{}],{duration:620,easing:'ease-out'})
      for(const item of slide.querySelectorAll('h3,div'))item.animate([{opacity:0,translate:'0 12px'},{}],{duration:380,easing:'ease-out'})
    }
  }
  buttons.forEach((b,k)=>b.onclick=()=>chooseYear(k))
  all('.year-controls button').forEach((b,k)=>b.onclick=()=>chooseYear(index+(k?1:-1)))
  rail.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    chooseYear({ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:slides.length-1}[e.key])
    buttons[index].focus({preventScroll:true})
  }
  let touch
  $('.years').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true})
  $('.years').addEventListener('touchend',e=>{
    if(!touch)return
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)chooseYear(index+(dx<0?1:-1))
    touch=null
  })
  rail.scrollLeft=rail.scrollWidth
  addEventListener('resize',positionYear)
}

if($('#honors')){
  const viewer=$('#viewer'),zoom=viewer.querySelector('.zoom'),pic=zoom.querySelector('img')
  const filters=all('.award-filters button'),sections=all('.award-group')
  let current=0,visible=[]
  filters.forEach((button,i)=>button.onclick=()=>{
    filters.forEach((tab,k)=>tab.setAttribute('aria-pressed',i===k))
    sections.forEach((section,k)=>section.hidden=i!==0&&k!==i-1)
  })
  function displayAward(n){
    current=(n+visible.length)%visible.length
    const target=visible[current]
    $('#award-title').textContent=pic.alt=target.textContent
    pic.src=target.querySelector('img').src
    zoom.setAttribute('aria-pressed','false')
    viewer.querySelector('output').textContent=(current+1)+' / '+visible.length
  }
  all('.certificate').forEach(card=>card.onclick=()=>{
    visible=all('.award-group:not([hidden]) .certificate')
    displayAward(visible.indexOf(card))
    viewer.showModal()
  })
  zoom.onclick=()=>{
    const large=zoom.getAttribute('aria-pressed')!=='true'
    zoom.setAttribute('aria-pressed',large)
    zoom.scrollLeft=(zoom.scrollWidth-zoom.clientWidth)/2
    zoom.scrollTop=0
  }
  viewer.querySelector('button').onclick=()=>viewer.close()
  viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
  const [prev,next]=viewer.querySelectorAll('div:last-child button')
  prev.onclick=()=>displayAward(current-1)
  next.onclick=()=>displayAward(current+1)
  viewer.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      displayAward(current+(e.key==='ArrowLeft'?-1:1))
    }
  }
}
