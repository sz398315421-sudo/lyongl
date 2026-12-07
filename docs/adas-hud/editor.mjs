import {presets,layerNames,sizes,projectionStyles,createProject,applyPreset,applyProjectionStyle,validateProject,clone,boardGeometry,escapeXML} from './model.mjs';
import {renderSVG} from './render.mjs';
import {references,researchSources,projectionReferences} from './references.mjs';
import {roadProjection} from './projection.mjs';
import {uiIcon} from './icons.mjs';
import {bindHudRangeNumber} from './hud-range.mjs?v=4';
const $=id=>document.getElementById(id),storageKey='hmi-hud.project.v1';
let project=applyProjectionStyle(createProject(),'blender'),editing=false,selected=null,undo=[],redo=[],drag=null,fieldBefore=null,playing=false,frame=0,demoSpeed=null,lastFrame=0,demoStart=0,toastTimer;
let stage=null,stagePromise=null,sceneKey='',sceneQueue=Promise.resolve(),scenePreparation=Promise.resolve(),animationTime=0;
let blender=null,blenderPromise=null,blenderTime=0;
const blenderClips={all:[0,445],straight:[0,149],uturn:[175,324],return:[325,445]};
const blenderTimeline=$('blender-timeline'),blenderTimeDisplay=$('blender-time');
const syncBlenderNumber=bindHudRangeNumber(blenderTimeline,{
  output:blenderTimeDisplay,scale:1/25,unit:'',keepOutput:true,
  fallback:()=>blenderClips[project.blenderClip??'all'][0]
});
const sliderNumbers=[...document.querySelectorAll('.slider-field input[type="range"]')].map(input=>{
  const key=input.dataset.field;
  input.id=`studio-${key}`;
  input.setAttribute('aria-label',input.closest('label').firstElementChild.firstChild.textContent);
  return bindHudRangeNumber(input,{unit:key==='offset'?'':'%'});
});
try{const saved=localStorage.getItem(storageKey);if(saved)project=validateProject(JSON.parse(saved));}catch{ /* Invalid or unavailable storage leaves a usable default project. */ }
const queryPreset=new URLSearchParams(location.search).get('preset');if(Object.hasOwn(presets,queryPreset))project=applyPreset(project,queryPreset);
const queryProjection=new URLSearchParams(location.search).get('projection');if(Object.hasOwn(projectionStyles,queryProjection))project=applyProjectionStyle(project,queryProjection);
for(const action of ['undo','redo'])document.querySelector(`[data-action="${action}"]`).innerHTML=uiIcon(action);
document.querySelector('[data-action="edit"]').innerHTML=uiIcon('edit',15)+'<span>编辑布局</span>';
document.querySelector('[data-action="preview"]').innerHTML=uiIcon('expand');
document.querySelector('#viewport .download').innerHTML=uiIcon('download');
document.querySelector('.export-button').innerHTML='<span>导出 HUD</span>'+uiIcon('download',17);
function playButton(active=false){const button=document.querySelector('[data-action=play]');button.setAttribute('aria-pressed',String(active));button.innerHTML=uiIcon(active?'pause':'play',15)+`<span>${active?'暂停演示':'动态演示'}</span>`;}
playButton();
$('layer-switches').innerHTML=Object.entries(layerNames).map(([id,name])=>`<label class="toggle"><span class="setting-title">${name}</span><input type="checkbox" data-layer-toggle="${id}" role="switch" aria-label="${name}"><span class="track" aria-hidden="true"></span></label>`).join('');
function showReferences(items=references,title='视觉与功能参考'){$('reference-title').textContent=title;$('reference-list').innerHTML=items.map(r=>`<a class="reference-card" href="${r.url}" target="_blank" rel="noopener noreferrer">${r.image?`<img src="${r.image}" alt="${escapeXML(r.title)} 设计参考" loading="lazy">`:''}<div>${r.kind?`<span class="reference-kind">${r.kind}</span>`:''}<strong>${escapeXML(r.title)} ↗</strong><p>${escapeXML(r.details)}</p></div></a>`).join('');}
showReferences();
function toast(message){$('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600);}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(project));$('save-status').textContent='已保存至本地';}catch{$('save-status').textContent='当前浏览器无法保存，请导出项目';}}
function remember(before){if(JSON.stringify(before)===JSON.stringify(project))return;undo.push(before);if(undo.length>60)undo.shift();redo=[];save();historyControls();}
function historyControls(){document.querySelector('[data-action=undo]').disabled=!undo.length;document.querySelector('[data-action=redo]').disabled=!redo.length;}
function projection(){return roadProjection(project,{leadZ:stage?.leadZ??-28,phase:(stage?.distance??0)/4.2});}
function blenderControls(){
  const active=project.projectionStyle==='blender';$('blender-animation').hidden=!active;$('blender-canvas').hidden=!active;
  if(!active)return;
  const n=project.blenderFrame??212;blenderTimeline.value=n;blenderTimeDisplay.textContent='/ 17.84 秒';syncBlenderNumber();
  $('blender-frame').textContent=`第 ${n+1} 帧 · 446 帧`;
  for(const b of document.querySelectorAll('[data-blender-clip]'))b.setAttribute('aria-pressed',String(b.dataset.blenderClip===(project.blenderClip??'all')));
  $('blender-rate').value=project.blenderRate??1;
}
function prepareBlender(){
  if(project.projectionStyle!=='blender')return Promise.resolve();
  if(blender)return Promise.resolve(blender);
  if(!blenderPromise){
    $('blender-status').textContent='正在载入立体箭头…';$('retry-blender').hidden=true;
    blenderPromise=import('./blender-arrow.bundle.mjs?v=1').then(m=>m.createBlenderArrow($('blender-canvas'))).then(value=>{
      blender=value;$('blender-status').textContent='三维箭头已就绪';draw();return value;
    }).catch(error=>{blenderPromise=null;$('blender-status').textContent='箭头加载失败，请重试。';$('retry-blender').hidden=false;throw error;});
  }
  return blenderPromise;
}
function draw(){
  const isBlender=project.projectionStyle==='blender';
  if(isBlender&&blender)blender.render(project);
  blenderControls();$('viewport').dataset.background=project.background;
  $('artboard').innerHTML=renderSVG(project,{transparent:isBlender,editing,selected,demoSpeed,projection:projection()});
  $('viewport').classList.toggle('checker',project.background==='transparent');
  $('viewport').classList.toggle('editing',editing);
  if($('preview-dialog').open){
    $('large-preview').innerHTML='<canvas class="large-scene"></canvas>'+(isBlender?'<canvas class="large-blender"></canvas>':'')+renderSVG(project,{transparent:isBlender,demoSpeed,projection:projection()});
    const largeCanvas=$('large-preview').querySelector('canvas');largeCanvas.hidden=project.background!=='road';if(!largeCanvas.hidden){largeCanvas.width=$('scene-canvas').width;largeCanvas.height=$('scene-canvas').height;largeCanvas.getContext('2d').drawImage($('scene-canvas'),0,0);}
    $('large-preview').classList.toggle('checker',project.background==='transparent');
    $('large-preview').dataset.background=project.background;
    if(isBlender&&blender){const c=$('large-preview').querySelector('.large-blender');c.width=$('blender-canvas').width;c.height=$('blender-canvas').height;c.getContext('2d').drawImage($('blender-canvas'),0,0);}
  }
}
function refreshScene(){
  const road=project.background==='road';$('scene-canvas').hidden=!road;$('scene-settings').hidden=!road;
  if(!road){$('scene-status').hidden=true;return Promise.resolve();}
  const snapshot=clone(project),key=JSON.stringify([project.scene,project.time,project.buildings,project.trees,project.traffic,project.size]);
  if(key===sceneKey)return scenePreparation;
  sceneKey=key;$('scene-status').hidden=false;$('scene-status-copy').textContent='正在准备 3D 道路场景…';$('retry-scene').hidden=true;$('scene-canvas').dataset.ready='false';
  if(!stagePromise)stagePromise=import('./scene-stage.bundle.mjs?v=3').then(module=>module.createHUDStage($('scene-canvas'))).then(value=>(stage=value)).catch(error=>{stagePromise=null;throw error;});
  scenePreparation=sceneQueue.catch(()=>{}).then(async()=>{const active=await stagePromise;await active.configure(snapshot);if(key!==sceneKey)return;active.render();$('scene-status').hidden=true;draw();});
  sceneQueue=scenePreparation;scenePreparation.catch(()=>{if(key!==sceneKey)return;sceneKey='';$('scene-status-copy').textContent='3D 场景加载失败，请重试。';$('retry-scene').hidden=false;});
  return scenePreparation;
}
function sync(){
  const [w,h]=sizes[project.size];document.documentElement.style.setProperty('--screen-aspect',w/h);
  $('dimensions').textContent=`${w} × ${h}`;$('preset-name').textContent=presets[project.preset].name;$('preset-caption').textContent=presets[project.preset].caption;
  $('scene-label').textContent=`${project.preset==='ar'?'AR HUD':'HEAD-UP DISPLAY'} / ${project.time==='night'?'NIGHT':'DAY'} DRIVE`;
  for(const key of ['preset','size','background','time','color','scene'])for(const b of document.querySelectorAll(`[data-${key}]`))b.setAttribute(key==='preset'?'aria-current':'aria-pressed',String(b.dataset[key]===project[key]));
  for(const b of document.querySelectorAll('[data-projection-style]'))b.setAttribute('aria-pressed',String(b.dataset.projectionStyle===project.projectionStyle));
  $('projection-description').textContent=projectionStyles[project.projectionStyle].label;$('projection-study-link').href=project.projectionStyle==='blender'?'./assets/blender/README.md':`./research.html#${projectionStyles[project.projectionStyle].reference}`;
  $('projection-study-link').textContent=project.projectionStyle==='blender'?'素材说明 ↗':'设计研究 ↗';
  for(const input of document.querySelectorAll('[data-field]'))if(document.activeElement!==input)input.value=project[input.dataset.field];
  for(const input of document.querySelectorAll('[data-layer-toggle]'))input.checked=project.layers[input.dataset.layerToggle];
  for(const input of document.querySelectorAll('[data-environment]'))input.checked=project[input.dataset.environment];
  sliderNumbers.forEach(sync=>sync());
  document.querySelector('[data-action=edit]').setAttribute('aria-pressed',String(editing));$('editing-hint').hidden=!editing;
  const lightDisabled=project.background!=='road';for(const b of document.querySelectorAll('[data-time]'))b.disabled=lightDisabled;
  historyControls();draw();refreshScene();prepareBlender().catch(()=>{});
}
function update(mutator){stopDemo();const before=clone(project);mutator();remember(before);sync();}
function stopDemo(){if(!playing)return;playing=false;cancelAnimationFrame(frame);demoSpeed=null;playButton();save();draw();}
function animate(now){if(!playing)return;if(now-lastFrame>=40){const dt=Math.min(.2,(now-animationTime)/1000);animationTime=now;lastFrame=now;demoSpeed=Math.max(0,Math.min(260,project.speed+Math.sin((now-demoStart)/1600)*3));if(project.background==='road'&&stage?.ready)stage.render(dt,demoSpeed);if(project.projectionStyle==='blender'){const [start,end]=blenderClips[project.blenderClip??'all'];blenderTime+=dt*25*(project.blenderRate??1);blenderTime=start+((blenderTime-start)%(end-start+1));project.blenderFrame=Math.floor(blenderTime);}draw();}frame=requestAnimationFrame(animate);}
async function play(){if(playing){stopDemo();return;}if(project.projectionStyle==='blender'){try{await prepareBlender();}catch{return;}const [start,end]=blenderClips[project.blenderClip??'all'];blenderTime=project.blenderFrame??212;if(blenderTime<start||blenderTime>end)blenderTime=start;}playing=true;demoStart=animationTime=lastFrame=performance.now();playButton(true);frame=requestAnimationFrame(animate);}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
function projectDownload(){download(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),`HUD-${project.preset}-${project.projectionStyle}.json`);toast('项目已导出');}
async function exportImage(format){
  let backgroundCanvas=null;if(format==='png'&&project.background==='road'){await refreshScene();if(!stage?.ready)throw Error('3D 场景还未准备好，请重试。');backgroundCanvas=await stage.capture(...sizes[project.size]);}
  const arrow=project.projectionStyle==='blender'&&project.layers.lanes?await prepareBlender():null;
  const source=renderSVG(project,{transparent:format!=='png',projection:projection(),blenderImage:arrow?.rawImage(project)}),[w,h]=sizes[project.size],filename=`HUD-${project.preset}-${project.projectionStyle}-${w}x${h}`;
  if(format==='svg'){download(new Blob([source],{type:'image/svg+xml;charset=utf-8'}),filename+'.svg');return;}
  const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml;charset=utf-8'}));
  try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)throw Error('当前浏览器无法生成 PNG。');if(backgroundCanvas)ctx.drawImage(backgroundCanvas,0,0);ctx.drawImage(image,0,0);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG 生成失败，请重试。');download(blob,filename+(format==='transparent'?'-transparent':'')+'.png');}finally{URL.revokeObjectURL(url);}
}
const actions={
 undo(){stopDemo();if(!undo.length)return;redo.push(clone(project));project=undo.pop();selected=null;save();sync();},
 redo(){stopDemo();if(!redo.length)return;undo.push(clone(project));project=redo.pop();selected=null;save();sync();},
 edit(){stopDemo();editing=!editing;selected=null;sync();if(editing)$('viewport').focus({preventScroll:true});},
 'reset-layout'(){update(()=>{project.positions=clone(presets[project.preset].positions);project.scale=100;project.offset=0;});toast('布局已复位');},
 reset(){update(()=>{project=applyPreset(project,project.preset);});toast('已恢复当前预设的组件与布局');},
 play,
 references(){showReferences();$('references-dialog').showModal();},
 'style-references'(){if(project.projectionStyle==='blender'){showReferences([{title:'青蓝折面箭头 · Blender 原工程',url:'./assets/blender/README.md',details:'来自本地「Cycles 统一朝向」工程。保留原始折面网格、倒角、亮边及五个箭头的完整动画；网页采用实时三维渲染。'}],'Blender 箭头 · 素材来源');}else{const ids=projectionReferences[project.projectionStyle];showReferences(researchSources.filter(r=>ids.includes(r.id)),projectionStyles[project.projectionStyle].name+' · 设计依据');}$('references-dialog').showModal();},
 preview(){selected=null;$('preview-dialog').showModal();draw();},
 export(){stopDemo();$('export-size').textContent=`${sizes[project.size].join(' × ')} px · ${presets[project.preset].name}`;$('export-status').textContent='';$('export-dialog').showModal();},
 json:projectDownload,
 import(){$('import-file').click();},
 'retry-scene'(){sceneKey='';refreshScene();},
 'retry-blender'(){prepareBlender().catch(()=>{});},
 'blender-restart'(){stopDemo();project.blenderFrame=blenderClips[project.blenderClip??'all'][0];save();draw();}
};
document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-close')){button.closest('dialog').close();return;}
  if(button.dataset.action){actions[button.dataset.action]?.();return;}
  if(button.dataset.blenderClip){update(()=>{project.blenderClip=button.dataset.blenderClip;project.blenderFrame=blenderClips[project.blenderClip][0];});return;}
  if(button.dataset.projectionStyle){update(()=>{project=applyProjectionStyle(project,button.dataset.projectionStyle);});return;}
  for(const key of ['preset','size','background','time','color','scene'])if(button.dataset[key]){update(()=>{if(key==='preset'){project=applyPreset(project,button.dataset[key]);selected=null;}else project[key]=button.dataset[key];});return;}
});
document.addEventListener('focusin',event=>{if(event.target.matches('[data-field]'))fieldBefore=clone(project);});
document.addEventListener('input',event=>{
  const input=event.target;if(!input.matches('[data-field]'))return;stopDemo();
  if(!fieldBefore)fieldBefore=clone(project);const key=input.dataset.field;
  if(input.type==='number'||input.type==='range'){if(input.value===''||!input.validity.valid)return;project[key]=Number(input.value);}else project[key]=input.value;
  sync();
});
function commitField(input){if(!input?.matches?.('[data-field]'))return;if(fieldBefore){remember(fieldBefore);fieldBefore=null;}if(!input.validity.valid||input.value==='')input.value=project[input.dataset.field];sync();}
document.addEventListener('change',event=>{const input=event.target;if(input.matches('[data-layer-toggle]')){update(()=>{project.layers[input.dataset.layerToggle]=input.checked;});return;}if(input.matches('[data-environment]')){update(()=>{project[input.dataset.environment]=input.checked;});return;}commitField(input);});
document.addEventListener('focusout',event=>commitField(event.target));
$('blender-timeline').addEventListener('input',event=>{stopDemo();project.blenderFrame=Number(event.target.value);draw();});
$('blender-timeline').addEventListener('change',save);
$('blender-rate').addEventListener('change',event=>{project.blenderRate=Number(event.target.value);save();});
$('theme-toggle').addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('sr-theme',next);}catch{}syncTheme();});
function syncTheme(){const dark=document.documentElement.dataset.theme==='dark';$('theme-toggle').setAttribute('aria-label',dark?'切换为浅色主题':'切换为深色主题');$('theme-toggle').title=dark?'切换为浅色主题':'切换为深色主题';$('theme-toggle').setAttribute('aria-pressed',String(dark));}
$('export-form').addEventListener('submit',async event=>{event.preventDefault();const button=event.submitter;button.disabled=true;$('export-status').textContent='正在生成文件…';try{await exportImage(new FormData(event.target).get('format'));$('export-dialog').close();toast('HUD 已导出');}catch(error){$('export-status').textContent=error.message||'导出失败，请重试。';}finally{button.disabled=false;}});
$('import-file').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>256*1024)throw Error('项目文件不能超过 256 KB。');const next=validateProject(JSON.parse(await file.text()));update(()=>{project=next;selected=null;});toast('项目已导入');}catch(error){toast(error instanceof SyntaxError?'JSON 格式不正确，请选择 HUD 项目。':error.message);}finally{event.target.value='';}});
function point(event){const rect=$('viewport').getBoundingClientRect(),g=boardGeometry(project);return {x:((event.clientX-rect.left)/rect.width*g.width-g.x)/g.scale,y:((event.clientY-rect.top)/rect.height*g.height-g.y)/g.scale};}
$('viewport').addEventListener('pointerdown',event=>{
  if(!editing||event.target.closest('button')||event.button!==0)return;const layer=event.target.closest('[data-layer]');if(!layer){selected=null;draw();return;}
  event.preventDefault();stopDemo();selected=layer.dataset.layer;drag={id:event.pointerId,start:point(event),pos:[...project.positions[selected]],before:clone(project)};$('viewport').setPointerCapture(event.pointerId);$('viewport').classList.add('dragging');$('viewport').focus({preventScroll:true});draw();
});
$('viewport').addEventListener('pointermove',event=>{if(!drag||event.pointerId!==drag.id)return;const p=point(event);project.positions[selected]=[Math.max(100,Math.min(1820,Math.round(drag.pos[0]+p.x-drag.start.x))),Math.max(100,Math.min(990,Math.round(drag.pos[1]+p.y-drag.start.y)))];draw();});
function endDrag(event){if(!drag||event.pointerId!==drag.id)return;remember(drag.before);drag=null;$('viewport').classList.remove('dragging');}
$('viewport').addEventListener('pointerup',endDrag);$('viewport').addEventListener('pointercancel',event=>{if(drag){project=drag.before;drag=null;draw();}$('viewport').classList.remove('dragging');});
document.addEventListener('keydown',event=>{
  if(event.target.matches('input,select,textarea')||document.querySelector('dialog[open]'))return;
  const modifier=event.ctrlKey||event.metaKey;
  if(modifier&&event.key.toLowerCase()==='z'){event.preventDefault();event.shiftKey?actions.redo():actions.undo();return;}
  if(modifier&&event.key.toLowerCase()==='s'){event.preventDefault();save();toast('项目已保存');return;}
  if(editing&&selected&&event.key.startsWith('Arrow')){event.preventDefault();const step=event.shiftKey?10:1;update(()=>{const pos=project.positions[selected];if(event.key==='ArrowLeft')pos[0]=Math.max(100,pos[0]-step);if(event.key==='ArrowRight')pos[0]=Math.min(1820,pos[0]+step);if(event.key==='ArrowUp')pos[1]=Math.max(100,pos[1]-step);if(event.key==='ArrowDown')pos[1]=Math.min(990,pos[1]+step);});}
  if(event.key==='Escape'&&editing){editing=false;selected=null;sync();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDemo();});
window.addEventListener('pagehide',()=>{stopDemo();save();});
syncTheme();sync();
