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
  const photo = el.matches('.tile,.news-photo,#about > img,.display img,.experience-photo')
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
  if (el.matches('.tile,.news-photo')) {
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
    [['VISTA200','商用车电子后视镜','truckmirror',1314,62],['VISTA100','乘用车电子后视镜','prod17',1315,62],['HRS007','流媒体后视镜　·　4K + 1K 前后双录','mirror7',146,28],['HRS006','流媒体后视镜　·　前后双录与无线互联','mirror6',1201,28]]
  ]
const categories=['抬头显示仪','智能光显','车载多媒体','后视镜']
const photo=file=>'assets/'+file+'.webp'
const modelURL=([,,,id])=>id===1368?'product.html':'model-'+id+'.html'
function navigation(){
  const header=$('#header'),nav=$('#main-nav'), mobile=matchMedia('(max-width:900px)')
  const company=[
    ['企业介绍','about.html'],['企业文化','about.html#culture'],['荣誉与资质','about.html#honors'],['发展历程','about.html#history'],
    ['全球布局','about.html#global'],['合作伙伴','about.html#partners']
  ]
  const solutions=[['乘用车','passenger.html'],['卡车 OEM','truck.html'],['大巴 OEM','bus.html']]
  const contact=[
    ['联系方式','contact.html'],['客户留言','message.html'],
    ['技术支持','support.html'],['人才招聘','careers.html']
  ]
  const sections=[
    ['首页','index.html'],['了解瀚思通','about.html',company],
    ['产品中心','products.html',categories],['解决方案','solutions.html',solutions],
    ['新闻中心','news.html'],['联系我们',contact[0][1],contact]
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
  const catalog=$('#catalog')
  if(catalog){
    const bar=$('.product-nav')
    const labels=['HEAD-UP DISPLAYS','OPTICAL DISPLAYS','IN-VEHICLE MULTIMEDIA','REARVIEW MIRRORS']
    bar.insertAdjacentHTML('beforeend',categories.map((name,i)=>`<a href="#family-${i}">${name}</a>`).join(''))
    catalog.innerHTML=groups.map((items,i)=>`<section class="wrap" id="family-${i}">
      <div class="content-heading"><span class="overline">${labels[i]}</span><h2>${categories[i]}</h2></div>
      <div class="catalog-grid">${items.map(m=>{
        const [name,summary,scene,id]=m
        const image=id===1368?'hud':'hero'+id
        return `<a href="${modelURL(m)}">
          <div class="catalog-photo">
            <img src="${photo(image)}" loading="lazy" alt="${id===1314||id===1315?'摄像头':'产品外观'}示意">
            <img src="${photo(scene)}" loading="lazy" alt="">
          </div>
          <h3>${name}</h3><p>${summary.split('　·　').map(text=>`<span>${text}</span>`).join('')}</p>
          <span>了解详情</span>
        </a>`
      }).join('')}</div>
    </section>`).join('')
  }
}
navigation()
if($('.story')) showroom()
else if($('#assembly')) assembly()
else if($('#choose-truck')){
  const dialog=$('dialog')
  $('#choose-truck').onclick=()=>dialog.showModal()
  dialog.onclick=e=>{if(e.target===dialog||e.target.closest('button'))dialog.close()}
}

// Feed independently decodable groups on one continuous clock.
// For browsers without MediaSource, retain the regular muted MP4 loop.
function continuousHero(video, sync) {
  const variants={"brandfilm4k": {"mime": "video/mp4; codecs=\"avc1.4d4034\"", "offsets": [0, 2859273, 5145053, 7431181, 9876961, 11434805, 13373119, 16559328, 19400096, 22257263, 25115060, 27043037, 29275627, 32452040, 35307092, 37573396, 39501375, 42394388, 45283899, 47437673, 49843468, 52319279, 55515106, 58359175, 61178505, 64028563, 66846246, 69664467, 72482341, 75273039, 77102239, 79640981, 82321466, 85419428], "init": 842}, "brandfilm": {"mime": "video/mp4; codecs=\"avc1.4d4033\"", "offsets": [0, 1546763, 2721899, 3797402, 4897154, 5602705, 6516877, 8293628, 9865843, 11416471, 12911123, 13661913, 14566576, 16341290, 17917257, 19041631, 19737789, 21141882, 22394021, 23382447, 24483103, 25630652, 27402257, 28962376, 30550450, 32092665, 33470998, 34910876, 36360546, 37754327, 38516042, 39587387, 40692277, 42027386], "init": 842}, "portrait30": {"mime": "video/mp4; codecs=\"avc1.4d4033\"", "offsets": [0, 802903, 1326286, 1913334, 2478190, 2912650, 3670613, 4470453, 5264128, 6006500, 6697903, 7442209, 8137637, 8943660, 9747821, 10210705, 10834308, 11309961, 11881562, 12814020, 13197207, 13804872, 14728154, 15578652, 16343278, 16967541, 17574958, 18215190, 18915971, 19413539, 19790554, 20364938, 21026541, 21870667], "init": 842}}
  const sources=[...video.querySelectorAll('source')]
  let release=()=>{}
  function select() {
    release()
    const source=sources.find(s=>!s.media || matchMedia(s.media).matches)
    const id=source.dataset.film
    const spec=variants[id]
    const address=source.src
    const opening=window.hstOpening
    delete window.hstOpening
    const warm=opening?.url===address && opening.end===spec?.offsets[1]?opening:null
    if(opening&&!warm)opening.controller.abort()
    const local=location.protocol==='file:' && address.startsWith('file:')
    let stopped=false, objectURL, timer, buffer, fetcher=new AbortController()
    const cache=[]
    let allBytes
    const stop=()=>{
      stopped=true
      delete video.dataset.priming
      clearTimeout(timer)
      fetcher.abort()
      warm?.controller.abort()
      cache.length=0
      if(objectURL)URL.revokeObjectURL(objectURL)
    }
    release=stop
    const native=()=>{
      if(stopped)return
      stop()
      video.src=address
      video.loop=true
      video.dataset.playback='native'
      video.load()
      sync()
    }
    if(!spec || !window.MediaSource || !MediaSource.isTypeSupported(spec.mime))return native()
    function diskGroup(index){
      // Browsers block fetch(file://). Local preview files have equivalent script chunks.
      return new Promise((resolve,reject)=>{
        const s=document.createElement('script')
        const event='film-'+id+'-'+index
        const cleanup=()=>{s.remove();window.removeEventListener(event,receive)}
        function receive(e){
          cleanup()
          try{
            if(Uint8Array.fromBase64)resolve(Uint8Array.fromBase64(e.detail))
            else{
              const binary=atob(e.detail), data=new Uint8Array(binary.length)
              for(let j=0;j<binary.length;j++)data[j]=binary.charCodeAt(j)
              resolve(data)
            }
          }catch(error){reject(error)}
        }
        s.onerror=()=>{cleanup();reject(new Error('Preview group unavailable'))}
        s.src='../work/film60/stream/'+id+'-'+index+'.js'
        window.addEventListener(event,receive)
        document.head.append(s)
      })
    }
    // Append the first packets as they arrive. Keep the complete original
    // fragment for future loops, including the packets already appended.
    let delivered=0
    async function openingBytes(res,length){
      const data=new Uint8Array(length), reader=res.body.getReader()
      let pos=0
      const start=performance.now()
      for(;;){
        const {done,value}=await reader.read()
        if(done)break
        if(stopped)throw new Error('Playback stopped')
        data.set(value,pos)
        pos+=value.length
        const fast=pos>=length*.30 && performance.now()-start<95
        const portion=delivered ? .18 : fast ? .30 : .60
        if(pos<length && pos-delivered>=length*portion){
          await new Promise((resolve,reject)=>{
            buffer.addEventListener('updateend',resolve,{once:true})
            buffer.appendBuffer(data.subarray(delivered,pos))
          })
          if(!delivered)request(1).catch(()=>{})
          delivered=pos
        }
      }
      if(pos!==length)throw new Error('Incomplete opening')
      return data
    }
    async function read(index){
      if(cache[index])return cache[index]
      if(local)return diskGroup(index)
      const a=spec.offsets[index], b=spec.offsets[index+1]
      if(allBytes)return allBytes.subarray(a,b)
      const early=index===0 && warm
      let res=early ? await warm.response : warm && index<3 && await warm.lookup(index)
      if(!res || !res.ok)res=await fetch(address,{
        headers:{Range:'bytes='+a+'-'+(b-1)},priority:index===0?'high':'auto',signal:fetcher.signal
      })
      if(!res.ok)throw new Error('Media request failed')
      if(res.status===200 && Number(res.headers.get('Content-Length'))!==b-a){
        allBytes=new Uint8Array(await res.arrayBuffer())
        return allBytes.subarray(a,b)
      }
      const bytes=early && res.status===206 && res.body
        ? await openingBytes(res,b) : new Uint8Array(await res.arrayBuffer())
      // Only the opening three seconds are retained across visits. Cache API
      // requires a complete response, so each fragment gets its own key.
      if(warm && index<3 && res.status===206 && bytes.length===b-a){
        warm.store.then(db=>db?.put(warm.key(index),new Response(bytes,{headers:{
          'Content-Type':'video/mp4','Content-Length':String(bytes.length)
        }}))).catch(()=>{})
      }
      return bytes
    }
    const groups=spec.offsets.length-1, span=33/groups
    const pending=new Map()
    function request(i){
      if(cache[i])return Promise.resolve(cache[i])
      if(!pending.has(i)){
        const transfer=read(i).then(data=>{
          if(data.byteLength!==spec.offsets[i+1]-spec.offsets[i])throw new Error('Incomplete media range')
          if(!stopped)cache[i]=data
          return data
        }).finally(()=>pending.delete(i))
        pending.set(i,transfer)
      }
      return pending.get(i)
    }
    const media=new MediaSource()
    let next=0, busy=false
    async function pump(){
      if(stopped || busy || (video.paused && !video.hasAttribute('data-priming')) || buffer.updating || media.readyState!=='open')return
      const now=video.currentTime
      if(buffer.buffered.length && buffer.buffered.start(0)<now-10){
        buffer.remove(0,Math.floor(now-6))
        return
      }
      if(next*span>now+10){
        timer=setTimeout(pump,350)
        return
      }
      busy=true
      try{
        const index=next%groups
        const current=request(index)
        if(next===0 && warm){
          // Start the next second early even when the first response has high latency.
          current.then(()=>!stopped && request(1)).catch(()=>{})
          setTimeout(()=>{if(!stopped && next===0)request(1).catch(()=>{})},Math.max(0,550-(performance.now()-warm.started)))
        }
        // Keep subsequent seconds in flight, especially on high latency hosts.
        if(!local && !allBytes && next<groups){
          const lead=next*span-now
          const ahead=lead<1.7?0:lead<3?1:3
          for(let k=1;k<=ahead && index+k<groups;k++)request(index+k).catch(()=>{})
        }
        const data=await current
        if(stopped)return
        cache[index]=data
        if(index===0 && next>0)buffer.timestampOffset=33*Math.floor(next/groups)
        buffer.appendBuffer(index===0?data.subarray(next===0?delivered:spec.init):data)
        next++
      }catch(error){native()}
      finally{busy=false}
    }
    media.addEventListener('sourceopen',()=>{
      if(stopped)return
      try{
        buffer=media.addSourceBuffer(spec.mime)
        buffer.addEventListener('error',native,{once:true})
        buffer.addEventListener('updateend',pump)
        video.addEventListener('play',()=>{clearTimeout(timer);pump()},{signal:fetcher.signal})
        pump()
      }catch(error){native()}
    },{once:true})
    video.addEventListener('error',native,{once:true,signal:fetcher.signal})
    video.dataset.playback='continuous'
    video.dataset.variant=id
    video.loop=false
    objectURL=URL.createObjectURL(media)
    if(warm){
      // Decode the first group before advancing the clock. Preserve the poster
      // and the visibility / reduced motion rules while the decoder warms up.
      video.dataset.priming=''
      let primed=false
      const begin=()=>{
        if(stopped || primed)return
        primed=true
        delete video.dataset.priming
        sync()
      }
      video.addEventListener('loadeddata',()=>{
        requestAnimationFrame(()=>requestAnimationFrame(begin))
      },{once:true,signal:fetcher.signal})
      // Some data-saving browsers defer loadeddata until play() is called.
      setTimeout(begin,2400)
    }
    video.src=objectURL
    if(warm)video.preload='auto'
    sync()
  }
  select()
  return select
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
        button.onclick=()=>choose(c,j)
        return button
      }))
    }
    if(animate && c!==category) sequence([...models.children])
    category=c;index=(items.length+i)%items.length
    const [name,tag,file,id,lc]=items[index]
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
  function choose(c,i=c===category?index:0){
    if(c!==category||i!==index)select(c,i)
    // Complete the sticky reveal so an early selection shows the whole product.
    if(previous<.76 && $('#products').getBoundingClientRect().top>0)jump()
  }
  buttons.forEach((b,i)=>b.onclick=()=>choose(i))
  room.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)&&!(e.target.closest('.models')&&['ArrowUp','ArrowDown'].includes(e.key)))return
    e.preventDefault()
    const direction=['ArrowRight','ArrowDown'].includes(e.key)?1:-1
    if(e.target.closest('.categories')){
      choose((category+buttons.length+direction)%buttons.length)
      buttons[category].focus({preventScroll:true})
    }else{
      choose(category,index+direction)
      if(e.target.closest('.models'))models.children[index].focus({preventScroll:true})
    }
  })
  let down
  const swipe=$('.feature')
  swipe.addEventListener('touchcancel',()=>{down=null})
  swipe.addEventListener('touchstart',e=>{down=e.touches[0]},{passive:true})
  swipe.addEventListener('touchend',e=>{if(!down)return
    let p=e.changedTouches[0],x=p.clientX-down.clientX,y=p.clientY-down.clientY
    if(Math.abs(x)>60&&Math.abs(y)<Math.abs(x)*.6)choose(category,index+Math.sign(-x))
    down=null
  })
  let paused=reduced.matches,visible=true
  const portraitSource=film.querySelector('source[data-poster]')
  if(portraitSource){
    const portrait=matchMedia(portraitSource.media),widePoster=film.poster
    const setPoster=()=>{film.poster=portrait.matches?portraitSource.dataset.poster:widePoster}
    setPoster()
    portrait.addEventListener('change',()=>{
      setPoster()
      selectFilm()
    })
  }
  function sync(){
    const playing=!paused&&visible&&!document.hidden
    if(!playing)film.pause()
    else if(film.paused && !film.hasAttribute('data-priming'))film.play().catch(e=>{if(e.name!=='AbortError'){paused=true;sync()}})
  }
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync();update()})
  const selectFilm=continuousHero(film,sync)
  const title=$('.headline h1'),sub=$('.headline p')
  const light=window.createLight($('#light'),screen,title,renderPage)
  let previous=-1
  function fade(el,opacity){
    el.style.opacity=opacity
    const hidden=opacity===0
    if(el.inert!==hidden)el.inert=hidden
  }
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
    fade(intro,1-ease((p-.05)/.4))
    fade(room,ease((p-.2)/.21))
    fade(productHead,ease((p-.25)/.29))
    fade(caption,ease((p-.36)/.31))
    fade(picker,ease((p-.47)/.29))
    fade(screen,ease((p-.29)/.23))
    if(swipe.inert!==screen.inert)swipe.inert=screen.inert
    const edge=sweep*128-14
    screen.style.maskImage=sweep===1?'none':'linear-gradient(90deg,#000 '+(edge-14)+'%,transparent '+(edge+14)+'%)'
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
  const hero=$('#overview'),glass=$('.glass-macro img')
  if(glass){
    // Start a fresh pass when the photograph enters view or switches orientation.
    let visible=false
    const play=()=>hero.classList.toggle('show-rays',visible && glass.complete && glass.naturalWidth>0)
    glass.addEventListener('load',play)
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      play()
    }).observe(hero)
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
  const observer=new IntersectionObserver(([e])=>{
    if(e.isIntersecting){observer.disconnect();setTimeout(()=>{if(!touched)slide(100)},window.hudTurntable&&!reduced.matches?1550:0)}
  },{threshold:.42})
  observer.observe(frame)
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
      if (el.closest('[inert]')) continue
      const group = el.closest('.news-grid,.vehicle-grid,.footer-grid,dl') || el.parentElement
      const index = groups.get(group) || 0
      groups.set(group,index+1)
      const direction = exits.get(el)
      exits.delete(el)
      enter(el,Math.min(index,5)*65,direction || 1,!!direction)
    }
  })
  all([
    '.page-enter','.page-lead > *','.scene-copy > *','.read-body > *','.service-list > *','.content-heading','.profile-body > *','.brand','#main-nav .branch > a','.company-hero .wrap > *','#catalog section a','.tools > *','dialog:not(#viewer) > *',
    '.product-header h2','.categories button','.product-caption > *','.display img','.model-intro > *',
    '.home #solutions > h2','.tile','.tile h3','.tile p','.tile .round',
    '#about > img','.bio > :not(dl)','dt','dd','.partners h3','.logo-window',
    '.section-line:not(.content-heading) :is(.overline,h2,a)','.news-photo','.article time','.article h3',
    '.inquiry-copy > *','.wordmark','.footer-grid > div > *','.copyright span','.copyright a',
    '#overview .wrap > *','.product-nav > *','.assembly-title > *',
    '.part img','.closed','.callout','.readout div > *','.readout button','.slider > *','.disclaimer',
    '.experience-photo','#spec .wrap > :is(h2,p,h3)'
  ].join(',')).forEach(el=>{if(!el.closest('.story-copy,.story-data,.story-visual'))observer.observe(el)})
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

if($('.about .company-nav')){
  const nav=$('.company-nav'),tabs=all('.company-nav a')
  const panels=tabs.map(a=>$(a.hash))
  const rail=$('.year-rail'),years=all('.year-rail button').reverse()
  const records=all('.event-list ul').reverse()
  const slides=all('.years article').reverse()
  rail.replaceChildren(...years)
  const milestones=slides.map((slide,i)=>{
    const part=document.createElement('section')
    part.className='milestone'
    slide.hidden=records[i].hidden=false
    part.append(slide,records[i])
    return part
  })
  $('.era').replaceChildren(...milestones)
  $('.era').classList.add('years','event-list')
  let index=-1
  function trackYear(){
    if($('#history').hidden)return
    const threshold=nav.getBoundingClientRect().bottom+(innerWidth<=900?90:36)+innerHeight*.15
    // On tall screens the last year may never reach the tracking line.
    const atBottom=scrollY+innerHeight>=document.documentElement.scrollHeight-2
    const active=atBottom?milestones.length-1:Math.max(0,milestones.findLastIndex(m=>m.getBoundingClientRect().top<=threshold))
    if(index===active)return
    index=active
    years.forEach((b,k)=>b.setAttribute('aria-pressed',k===index))
    const btn=years[index]
    if(rail.scrollWidth>rail.clientWidth)rail.scrollBy({left:btn.getBoundingClientRect().left-rail.getBoundingClientRect().left+(btn.offsetWidth-rail.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'})
  }
  function jumpYear(k){
    milestones[(k+years.length)%years.length].scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
  }
  years.forEach((b,k)=>b.onclick=()=>jumpYear(k))
  all('.year-controls button').forEach((b,k)=>b.onclick=()=>jumpYear(index+(k?1:-1)))
  rail.onkeydown=e=>{
    const k=years.indexOf(e.target)
    const n={ArrowUp:k-1,ArrowLeft:k-1,ArrowDown:k+1,ArrowRight:k+1,Home:0,End:years.length-1}[e.key]
    if(n===undefined)return
    e.preventDefault()
    years[(n+years.length)%years.length].focus({preventScroll:true})
    jumpYear(n)
  }
  function showPanel(top=0){
    const selected=tabs.find(a=>a.hash===location.hash)||tabs[0]
    panels.forEach((panel,i)=>{
      panel.hidden=tabs[i]!==selected
      if(panel.hidden)tabs[i].removeAttribute('aria-current')
      else tabs[i].setAttribute('aria-current','page')
    })
    nav.scrollLeft+=selected.getBoundingClientRect().left+(selected.offsetWidth-nav.clientWidth)/2
    window.scrollTo({top,behavior:'instant'})
    index=-1
    trackYear()
    document.title=selected.textContent+' | 了解瀚思通 HARDSTONE'
  }
  tabs.forEach(a=>a.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
    e.preventDefault()
    if(location.hash!==a.hash)history.pushState(null,'',a.hash)
    // Keep the tab bar in place, even when it is already sticky.
    showPanel(Math.min(scrollY,$('.company-hero').offsetHeight))
  })
  addEventListener('hashchange',()=>showPanel())
  addEventListener('scroll',trackYear,{passive:true})
  addEventListener('resize',trackYear)
  showPanel()
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.isIntersecting&&!reduced.matches)e.target.animate([{opacity:0,translate:'0 26px'},{}],{duration:580,easing:'ease-out'})
  }))
  milestones.forEach(m=>reveal.observe(m))
}
if($('#honors')){
  const viewer=$('#viewer'),zoom=viewer.querySelector('.zoom'),pic=zoom.querySelector('img')
  const filters=all('.award-filters button'),sections=all('.award-group')
  let current=0,visible=[]
  filters.forEach((button,i)=>button.onclick=()=>{
    filters.forEach((tab,k)=>tab.setAttribute('aria-pressed',i===k))
    sections.forEach((section,k)=>section.hidden=k!==i)
  })
  filters.forEach((tab,i)=>{
    const count=document.createElement('small')
    count.textContent=String(sections[i].querySelectorAll('button').length).padStart(2,'0')
    tab.append(count)
  })
  filters[0].click()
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

/* 站内详情与支持 */
if($('.product-nav')){
  const links=all('.product-nav a[href^="#"]')
  const targets=links.map(a=>$(a.hash))
  function markSection(){
    const line=$('.product-nav').offsetHeight+$('#header').offsetHeight+40
    const atBottom=scrollY+innerHeight>=document.documentElement.scrollHeight-2
    const index=atBottom?targets.length-1:Math.max(0,targets.findLastIndex(t=>t.getBoundingClientRect().top<=line))
    links.forEach((a,i)=>{
      a.classList.toggle('selected',i===index)
      if(i===index)a.setAttribute('aria-current','location')
      else a.removeAttribute('aria-current')
    })
  }
  addEventListener('scroll',markSection,{passive:true})
  addEventListener('resize',markSection)
  markSection()
}
if($('#news-year')){
  const year=$('#news-year'),cards=all('.press-grid .article'),pager=$('.paging')
  const size=9
  function displayNews(){
    const [filter,requested]=location.hash.slice(1).split('-')
    year.value=[...year.options].some(o=>o.value===filter)?filter:'all'
    const results=cards.filter(c=>year.value==='all'||c.dataset.year===year.value)
    const pages=Math.ceil(results.length/size)
    const current=Math.min(pages,Math.max(1,parseInt(requested,10)||1))
    const visible=new Set(results.slice((current-1)*size,current*size))
    cards.forEach(c=>c.hidden=!visible.has(c))
    $('#result-count').textContent=results.length+' 篇新闻'
    pager.replaceChildren()
    if(pages>1)for(let i=1;i<=pages;i++){
      const a=document.createElement('a')
      a.textContent=i
      a.href='#'+year.value+'-'+i
      a.setAttribute('aria-label','第 '+i+' 页')
      if(i===current)a.setAttribute('aria-current','page')
      pager.append(a)
    }
  }
  year.onchange=()=>location.hash=year.value+'-1'
  addEventListener('hashchange',()=>{
    displayNews()
    window.scrollTo({top:0,behavior:'instant'})
    if(!year.matches(':focus'))$('.press-grid .article:not([hidden])')?.focus({preventScroll:true})
  })
  displayNews()
}
if($('#inquiry-form')){
  const form=$('#inquiry-form'),fields=form.elements,interest=fields.interest
  const status=form.querySelector('output'),draft=$('#draft')
  function preselect(){
    const topic=location.hash.slice(1)
    if([...interest.options].some(o=>o.value===topic))interest.value=topic
  }
  preselect()
  addEventListener('hashchange',preselect)
  function clear(){
    draft.hidden=true
    draft.value=status.textContent=''
    fields.note.setCustomValidity('')
  }
  form.oninput=clear
  function prepare(){
    fields.note.setCustomValidity(fields.note.value.trim()?'':'请填写留言内容')
    if(!form.reportValidity())return
    const subject=interest.selectedOptions[0].text+' · '+fields.person.value.trim()
    const body=[fields.note.value.trim(),'',fields.person.value.trim(),fields.email.value].join('\r\n')
    return {subject,body}
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const message=prepare()
    if(!message)return
    status.textContent='请在邮件应用中确认发送。如未打开，请复制留言并发送至 sales@hardstonemobile.com。'
    location.href='mailto:sales@hardstonemobile.com?subject='+encodeURIComponent(message.subject)+'&body='+encodeURIComponent(message.body)
  }
  $('#copy-note').onclick=async()=>{
    const message=prepare()
    if(!message)return
    const text=message.subject+'\r\n\r\n'+message.body
    try{
      await navigator.clipboard.writeText(text)
      status.textContent='留言已复制，请发送至 sales@hardstonemobile.com。'
    }catch{
      draft.value=text
      draft.hidden=false
      draft.select()
      status.textContent='请手动复制下方留言。'
    }
  }
}

// Motion is local to the solution pages. Position the art from page scroll,
// leaving wheel, touch, keyboard, and fragment navigation to the browser.
const storyRoot=$('.story-main')
if(storyRoot) setupStory(storyRoot)
function setupStory(root){
  const hero=root.querySelector('.story-hero')
  const nav=root.querySelector('.company-nav')
  const header=$('#header')
  const scenes=Array.from(root.querySelectorAll('.journey'),section=>{
    const visual=section.querySelector('.story-visual')
    const copy=section.querySelector('.story-copy')
    const pinned=section.classList.contains('cinematic')
    const data=section.querySelector('.story-data')
    if(pinned){
      const track=document.createElement('div')
      track.className='story-track'
      section.prepend(track)
      track.append(copy,visual)
    }
    // Trace the existing camera zones in the coordinate space of each image.
    const bus=section.classList.contains('surround-story')
    if(bus||section.classList.contains('side-story')){
      const path=bus?'M345 78H588A71 71 0 0 1 659 149V198A71 71 0 0 1 588 269H102A71 71 0 0 1 31 198V149A71 71 0 0 1 102 78Z':
        'M1485 516L1438 515L244 620M1485 516Q1420 573 1260 635L750 863'
      const box=bus?'0 0 690 345':'0 0 1817 866'
      visual.insertAdjacentHTML('beforeend','<svg class="camera-trace" viewBox="'+box+'" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path pathLength="1" d="'+path+'"/></svg>')
    }
    return {section,copy,visual,data,pinned,track:pinned?copy.parentElement:null}
  })
  let frame=0,previousY=scrollY,previousTime=0,blend=1
  function request(){if(!frame&&!reduced.matches)frame=requestAnimationFrame(draw)}
  const set=(el,key,value)=>{
    const last=parseFloat(el.style.getPropertyValue(key))
    if(blend<1 && Math.abs(last-value)>.001){
      value=last+(value-last)*blend
      request()
    }
    const s=value.toFixed(4)
    if(el.style.getPropertyValue(key)!==s)el.style.setProperty(key,s)
  }
  function draw(time=0){
    frame=0
    const vh=innerHeight,bar=nav.offsetHeight+header.offsetHeight
    const cover=hero.getBoundingClientRect()
    const distance=Math.min(285,vh*.34)
    // Read fixed layout boxes before writing progress to their children.
    const active=[]
    for(const scene of scenes){
      const bounds=scene.section.getBoundingClientRect()
      if(bounds.top>vh+32||bounds.bottom<bar-32)continue
      active.push({
        ...scene,headline:scene.copy.getBoundingClientRect(),
        photo:{top:bounds.top+scene.visual.offsetTop,height:scene.visual.offsetHeight},spec:scene.data?.getBoundingClientRect(),
        rail:scene.track?.getBoundingClientRect()
      })
    }
    // Ease coarse wheel steps without interpolating large anchor or history jumps.
    const dt=Math.min(48,Math.max(5,time-previousTime))
    blend=previousTime && time && Math.abs(previousY-scrollY)<vh*.52 ? 1-Math.exp(-dt/52) : 1
    previousY=scrollY
    previousTime=time
    const covered=clamp((bar-nav.offsetHeight-cover.top)/cover.height)
    set(hero,'--drive',covered)
    for(const {copy,visual,data,headline,photo,spec,rail} of active){
      set(copy,'--lift',clamp((vh-headline.top)/distance))
      if(data)set(data,'--rise',clamp((vh-spec.top)/Math.min(vh*.23,195)))
      if(!rail){
        const approach=clamp((vh-photo.top)/Math.min(vh*.57,photo.height*.84+90))
        const crossing=clamp((vh-photo.top)/(vh-bar+photo.height))
        set(visual,'--unfold',ease(approach))
        set(visual,'--travel',crossing)
      }else{
        const progress=clamp((bar-rail.top)/Math.max(1,rail.height-photo.height))
        const clear=ease((bar-headline.bottom+165)/240)
        set(visual,'--push',ease(progress))
        set(visual,'--light',clear)
      }
    }
  }
  function mode(){
    cancelAnimationFrame(frame)
    frame=0
    root.classList.toggle('story-motion',!reduced.matches)
    if(!reduced.matches)draw()
  }
  addEventListener('scroll',request,{passive:true})
  addEventListener('resize',request)
  addEventListener('pageshow',request)
  if(window.ResizeObserver)new ResizeObserver(request).observe(root)
  reduced.addEventListener('change',mode)
  mode()
}
