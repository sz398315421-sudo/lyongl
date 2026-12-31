'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const clamp=n=>Math.min(1,Math.max(0,n))
function ease(p){p=clamp(p);return p*p*(3-2*p)}
const menu=$('.menu')
const skip=$('.skip-link')
if(skip)skip.onclick=e=>{
  e.preventDefault()
  const main=$('#main-content')
  main.focus({preventScroll:true})
  main.scrollIntoView({behavior:'instant'})
}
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
  const control = el.matches('a,button,input,select,textarea,summary,[role="button"]')
  const distance = small ? 28 : Math.min(76,innerWidth * .125)
  // Keep the hit area in place between pointerdown and click on touch screens.
  const start = control ? {opacity:0} : photo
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
         <div class="fly-info"></div><a class="fly-photo" tabindex="-1"><img alt="" loading="lazy" decoding="async"><span></span></a>`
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
  menu.onclick=e=>{
    if(header.classList.contains('open'))close()
    else{
      toggleMenu(true)
      if(e.detail===0)nav.querySelector('a').focus({preventScroll:true})
    }
  }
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
            <img src="${photo(image)}" loading="lazy" decoding="async" alt="${name}${id===1314||id===1315?'摄像头':'外观'}示意">
            <img src="${photo(scene)}" loading="lazy" decoding="async" alt="">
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
  if(window.IntersectionObserver){
    const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
      if(e.isIntersecting&&!reduced.matches)e.target.animate([{opacity:0,translate:'0 26px'},{}],{duration:580,easing:'ease-out'})
    }))
    milestones.forEach(m=>reveal.observe(m))
  }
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
    let index=targets.length-1
    if(!atBottom)while(index>0 && targets[index].getBoundingClientRect().top>line)index--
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
if($('#site-search')){
  const form=$('#site-search'),query=$('#site-query'),count=$('#search-count'),results=$('#search-results')
  const entries=JSON.parse($('#page-search-index').textContent)
  form.onsubmit=e=>{
    e.preventDefault()
    const words=query.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const matches=words.length?entries.filter(([,name,description])=>{
      const text=(name+' '+description).toLowerCase()
      return words.every(word=>text.includes(word))
    }):[]
    const limit=8
    results.replaceChildren(...matches.slice(0,limit).map(([href,name])=>{
      const item=document.createElement('li'),link=document.createElement('a')
      link.href=href
      link.textContent=name
      item.append(link)
      return item
    }))
    results.hidden=!matches.length
    count.textContent=!words.length?'请输入关键词。':matches.length?
      `找到 ${matches.length} 个结果${matches.length>limit?'，显示前 '+limit+' 个':''}。`:'没有找到相关页面，可试试产品型号或新闻标题。'
  }
  form.querySelector('button[type="submit"]').disabled=false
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
