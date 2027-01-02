'use strict';
// Feed independently decodable groups on one continuous clock.
// For browsers without MediaSource, retain the regular muted MP4 loop.
function continuousHero(video, sync) {
  const variants={"brandfilm4k": {"mime": "video/mp4; codecs=\"avc1.4d4034\"", "offsets": [0, 2859273, 4903875, 7236860, 9577737, 12013524, 14463200, 17645852, 20498561, 23315571, 26279965, 28051951, 30284541, 33460954, 36316006, 38582310, 40510289, 43403302, 46292813, 48446587, 50852382, 53328193, 56524020, 59368089, 62187419, 65037477, 67855160, 70673381, 73491255, 76281953, 78111153, 80649895, 83330380, 86428342], "init": 842}, "brandfilm": {"mime": "video/mp4; codecs=\"avc1.4d4033\"", "offsets": [0, 1546763, 2590531, 3637987, 4742114, 5871619, 7038107, 8805458, 10386797, 11942689, 13492505, 14187319, 15091982, 16866696, 18442663, 19567037, 20263195, 21667288, 22919427, 23907853, 25008509, 26156058, 27927663, 29487782, 31075856, 32618071, 33996404, 35436282, 36885952, 38279733, 39041448, 40112793, 41217683, 42552792], "init": 842}, "portrait30": {"mime": "video/mp4; codecs=\"avc1.4d4033\"", "offsets": [0, 797490, 1208245, 1758628, 2322647, 2946535, 3731819, 4549695, 5408591, 6136201, 6813907, 7558213, 8253641, 9059664, 9863825, 10326709, 10950312, 11425965, 11997566, 12930024, 13313211, 13920876, 14844158, 15694656, 16459282, 17083545, 17690962, 18331194, 19031975, 19529543, 19906558, 20480942, 21142545, 21986671], "init": 842}}
  const sources=[...video.querySelectorAll('source')]
  let release=()=>{}
  function select() {
    release()
    video.classList.remove('playing')
    const source=sources.find(s=>!s.media || matchMedia(s.media).matches)
    const id=source.dataset.film
    const spec=variants[id]
    const address=new URL(source.dataset.src,document.baseURI).href
    const saver=source.dataset.saver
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
    video.dataset.variant=id
    const loadNative=(url,mode)=>{
      video.classList.remove('playing')
      video.src=url
      video.loop=true
      video.preload='metadata'
      video.dataset.playback=mode
      video.load()
      sync()
    }
    const native=()=>{
      if(stopped)return
      stop()
      loadNative(address,'native')
    }
    if(navigator.connection?.saveData && saver && video.canPlayType('video/webm; codecs="av01.0.04M.08"')){
      video.addEventListener('error',native,{once:true,signal:fetcher.signal})
      return loadNative(saver,'av1')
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
  return {select,release:()=>release()}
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
    const inModels=e.target.closest('.models')
    if(!e.target.closest('.categories,.models') ||
       (!['ArrowLeft','ArrowRight'].includes(e.key)&&!(inModels&&['ArrowUp','ArrowDown'].includes(e.key))))return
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
  let paused=false,visible=false,configured=false
  const player=continuousHero(film,sync)
  for(const source of film.querySelectorAll('source[media]')){
    matchMedia(source.media).addEventListener('change',()=>{
      if(configured && !reduced.matches)player.select()
    })
  }
  film.addEventListener('playing',()=>film.classList.add('playing'))
  film.addEventListener('error',()=>film.classList.remove('playing'))
  function sync(){
    const playing=!paused&&!reduced.matches&&visible&&!document.hidden
    if(!playing){
      film.pause()
      if(!configured && window.hstOpening){
        window.hstOpening.controller.abort()
        delete window.hstOpening
      }
    }else if(!configured){
      configured=true
      player.select()
    }
    else if(film.paused && !film.hasAttribute('data-priming')){
      const address=film.src
      film.play().catch(e=>{
        if(e.name!=='AbortError'&&film.src===address){paused=true;sync()}
      })
    }
  }
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',()=>{
    if(reduced.matches && configured){
      player.release()
      film.classList.remove('playing')
      film.removeAttribute('src')
      film.load()
      configured=false
    }
    paused=false
    sync()
    update()
  })
  const title=$('.headline h1'),sub=$('.headline p'),canvas=$('#light')
  let light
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
  function update(snap=false){
    const rect=story.getBoundingClientRect(),h=stage.offsetHeight
    let p=clamp(-rect.top/(rect.height-h))
    const onScreen=rect.bottom>0&&rect.top<innerHeight
    const showingFilm=onScreen&&p<=.52
    if(visible!==showingFilm){visible=showingFilm;sync()}
    if(reduced.matches)p=+(p>.5)
    if(!light && !reduced.matches && onScreen && p>.01 && p<.76)
      light=window.createLight?.(canvas,screen,$('.hero-title'),renderPage)
    if(light){
      light(p,onScreen,snap||reduced.matches)
      if(reduced.matches)canvas.hidden=true
    }else{
      canvas.hidden=true
      renderPage(p,ease((p-.01)/.085),ease((p-.26)/.50))
    }
    if(!visible&&!configured&&window.hstOpening)sync()
  }
  function jump(c,instant=false){
    if(c!==undefined)select(c)
    $('#products').scrollIntoView({behavior:instant||reduced.matches?'instant':'smooth'})
  }
  function follow(initial=false){
    const m=location.hash.match(/^#products-([0-3])$/)
    if(m)jump(+m[1],initial)
    else if(initial && location.hash==='#products')jump(undefined,true)
  }
  $('.explore').addEventListener('click',e=>{
    if(e.detail!==0)return
    e.preventDefault()
    if(location.hash!=='#products')history.pushState(null,'','#products')
    $('#products').scrollIntoView({behavior:'instant'})
    update(true)
    $('.product-header h2').focus({preventScroll:true})
  })
  addEventListener('hashchange',()=>follow())
  all('[data-category]').forEach(a=>a.onclick=e=>{if(a.hash===location.hash){e.preventDefault();jump(+a.dataset.category)}})
  let frame=0
  const refresh=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;update()})}
  addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh)
  addEventListener('pageshow',refresh);select(0,0,false);follow(true);update()
  function bindDialog(opener,dialog){
    opener.onclick=()=>dialog.showModal()
    dialog.onclick=e=>{if(e.target===dialog||e.target.closest('button'))dialog.close()}
  }
  bindDialog($('#choose-truck'),$('#vehicle-dialog'))
  bindDialog($('#contact-open'),$('#contact-dialog'))
}
