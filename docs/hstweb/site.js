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
menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)})
if($('.story')) showroom()
else assembly()

function showroom(){
  const groups=[
    [['光波导 AR-HUD','223 英寸虚像　·　20 米虚像距离','view',1368,26],['AR-HUD','增强现实抬头显示仪　·　2K 高清显示','ar',144,26],['W-HUD','风挡型抬头显示仪','windshield',136,25]],
    [['光波导光场屏 2.0','55 英寸虚像　·　7.5 米远视距离','waveguide',1366,66],['光场屏 1.0','车内大屏观影体验','light',1350,66],['虚拟智驾伴侣','看得见、聊得来的座舱伙伴','companion',1351,66]],
    [['SUPERO400','座舱域控制器　·　高端座舱','prod10',1308,61],['SUPERO200','座舱域控制器','prod11',1309,61],['SICURO400','多媒体信息系统　·　全景环视','prod12',1258,64],['SICURO 300','多媒体信息系统','prod13',5,64]],
    [['VISTA200','商用车电子后视镜','truckmirror',1314,62],['VISTA100','乘用车电子后视镜','prod17',1315,62],['HRS007','流媒体后视镜　·　4K + 1K 前后双录','mirror7',146,28],['HRS006','流媒体后视镜　·　2K + 2K 前后双录','mirror6',1201,28]]
  ]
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
    category=c;index=(items.length+i)%items.length
    const [name,tag,file,id,lc]=items[index]
    $('#series-name').textContent=buttons[c].textContent
    $('#model-name').textContent=name
    $('#model-tag').textContent=tag
    $('#ordinal').textContent='0'+(index+1)+' / 0'+items.length
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===c))
    Array.from(models.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===index))
    image.src='assets/'+file+'.webp'
    image.alt=name+' 应用示意'
    screen.setAttribute('aria-label','查看'+name)
    screen.href=$('.to-product').href=id===1368?'product.html':'http://www.hardstonemobile.cn/TheListOfProducts/info.aspx?itemid='+id+'&lcid='+lc
    if(animate&&!reduced.matches){
      for(const el of [image,$('.product-caption')]){
        el.getAnimations().forEach(a=>a.cancel())
        el.animate([{opacity:.2,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'})
      }
    }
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
  let paused=reduced.matches,visible=true,lastInside
  function sync(){
    const playing=!paused&&visible&&!document.hidden
    if(!playing)film.pause()
    else if(film.paused)film.play().catch(e=>{if(e.name!=='AbortError'){paused=true;sync()}})
    film.setAttribute('aria-label',paused?'播放夜间行驶演示视频':'暂停夜间行驶演示视频')
  }
  function updateFilm(){
    let inside=film.currentTime>=Number(film.dataset.cabinStart)
    if(inside!==lastInside){film.classList.toggle('inside',inside);lastInside=inside}
  }
  film.onclick=()=>{paused=!paused;sync()}
  film.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();film.click()}}
  film.onseeked=updateFilm
  film.ontimeupdate=updateFilm
  if(film.requestVideoFrameCallback){function track(){updateFilm();film.requestVideoFrameCallback(track)}film.requestVideoFrameCallback(track)}
  film.onloadedmetadata=updateFilm
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync();update()})
  sync()
  const title=$('.headline h1'),sub=$('.headline p')
  const light=window.createLight($('#light'),screen,title,renderPage)
  let previous=-1
  function renderPage(p,reveal,sweep){
    if(p===previous)return
    previous=p
    title.style.opacity=1-reveal
    sub.style.opacity=1-ease(p/.108)
    intro.style.opacity=1-ease((p-.05)/.4)
    intro.inert=p>.23
    room.style.opacity=ease((p-.2)/.21)
    productHead.style.opacity=ease((p-.25)/.29)
    caption.style.opacity=ease((p-.36)/.31)
    picker.style.opacity=ease((p-.47)/.29)
    screen.style.opacity=ease((p-.38)/.24)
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
  let active=1,touched=false,anim=0
  function set(v){
    v=Math.round(v)
    range.value=v
    frame.style.setProperty('--amt',v/100)
    frame.style.setProperty('--percent',v+'%')
    $('#machine').classList.toggle('ready',v>=64)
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
    if(open){touched=true;if(range.value<95)slide(100)}
  }
  parts.forEach((el,i)=>el.onclick=()=>choose(i))
  $('.prev').onclick=()=>choose(active-1)
  $('.next').onclick=()=>choose(active+1)
  $('#close-machine').onclick=()=>{touched=true;slide(0)}
  $('#open-machine').onclick=()=>{touched=true;slide(100)}
  range.onpointerdown=()=>{touched=true;cancelAnimationFrame(anim)}
  range.oninput=()=>{touched=true;cancelAnimationFrame(anim);set(+range.value)}
  choose(1,false);set(0)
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

// Animate visible siblings together, without delaying later rows on narrow screens.
if (!reduced.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    const counts = new Map()
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      const group = target.parentElement
      const order = counts.get(group) || 0
      counts.set(group, order + 1)
      target.style.setProperty('--delay', Math.min(order, 3) * 95 + 'ms')
      target.classList.replace('awaiting-entry', 'entered')
    }
  })
  all([
    '#solutions > h2', '.tile', '.bio > :not(dl)', '.bio dl > div', '.partners h3',
    '.partners img', '.section-line', '.article', '.inquiry-copy > *', '.wordmark',
    '.footer-grid > *', '.assembly-title', '#view > *', '#spec .wrap > :is(h2,p,h3)',
    '#spec dl > div'
  ].join(',')).forEach(el => {
    el.classList.add('awaiting-entry')
    observer.observe(el)
  })
}
