export const presets = {
  classic: {name:'经典 HUD', caption:'聚焦驾驶，信息一目了然。', layers:{speed:true,navigation:true,lanes:true,limit:true,assist:true,media:false}, positions:{speed:[960,720],navigation:[960,340],lanes:[960,520],limit:[650,735],assist:[1270,735],media:[960,940]}},
  ar: {name:'AR 导航', caption:'将方向与道路连接。', layers:{speed:true,navigation:true,lanes:true,limit:true,assist:true,media:false}, positions:{speed:[600,790],navigation:[1280,420],lanes:[960,600],limit:[400,810],assist:[1410,800],media:[960,960]}},
  minimal: {name:'极简驾驶', caption:'只保留此刻需要的信息。', layers:{speed:true,navigation:true,lanes:false,limit:true,assist:false,media:false}, positions:{speed:[960,640],navigation:[960,370],lanes:[960,500],limit:[1210,670],assist:[1440,780],media:[960,900]}},
  sport: {name:'运动仪表', caption:'速度与能量，清晰呈现。', layers:{speed:true,navigation:true,lanes:false,limit:true,assist:true,media:true}, positions:{speed:[960,640],navigation:[960,300],lanes:[960,480],limit:[560,700],assist:[1360,700],media:[960,950]}}
};
const legacyPositions=Object.fromEntries(Object.entries(presets).map(([key,p])=>[key,structuredClone(p.positions)]));
Object.assign(presets.classic.positions,{speed:[790,820],navigation:[1080,690],lanes:[960,600],limit:[1010,810],assist:[1240,830],media:[960,960],target:[960,500]});
Object.assign(presets.ar.positions,{speed:[670,835],navigation:[1310,785],lanes:[960,600],limit:[820,825],assist:[1050,855],media:[960,965],target:[960,500]});
Object.assign(presets.minimal.positions,{speed:[880,825],navigation:[1220,825],lanes:[960,600],limit:[700,820],assist:[1450,830],media:[960,960],target:[960,500]});
Object.assign(presets.sport.positions,{speed:[960,800],navigation:[960,570],lanes:[960,600],limit:[650,820],assist:[1270,840],media:[960,990],target:[960,500]});
for(const p of Object.values(presets))p.layers.target=p!==presets.minimal;
export const layerNames={speed:'车速',navigation:'转向导航',lanes:'AR 路面引导',target:'前车识别框',limit:'限速标识',assist:'辅助驾驶',media:'音乐信息'};
export const sizes={'1920x1080':[1920,1080],'2560x1080':[2560,1080],'1920x720':[1920,720]};
export const palette={cyan:'#80eeff',white:'#f3f8ff',green:'#9dffc7'};
export const projectionStyles={
  carpet:{name:'量产光毯',label:'连续渐变光毯 · 居中车速 · 稳定信息带',reference:'xpeng'},
  dots:{name:'点阵光轨',label:'透视点状路标 · 轻量目标框 · 低遮挡布局',reference:'wayray'},
  floating:{name:'空间悬浮',label:'悬浮转向箭头 · 空间锚点 · 近远信息分层',reference:'spatial'},
  blender:{name:'Blender 箭头',label:'青蓝折面箭头 · 实体厚度与亮边 · 完整转向动画',reference:'blender'}
};
const styleLayouts={carpet:{speed:[960,840],limit:[790,842],assist:[1200,845],navigation:[1280,660]},dots:{speed:[670,835],limit:[820,825],assist:[1050,855],navigation:[1310,785]},floating:{speed:[960,840],limit:[770,835],assist:[1200,850],navigation:[1310,760]}};
styleLayouts.blender={speed:[670,870],limit:[820,855],assist:[1050,880],navigation:[1320,840]};
export function applyProjectionStyle(project,style){if(!Object.hasOwn(projectionStyles,style))return project;return {...project,projectionStyle:style,positions:{...clone(project.positions),...clone(styleLayouts[style])},scale:100,offset:0};}
export const clone=value=>structuredClone(value);
export function createProject(preset='ar'){
  const known=Object.hasOwn(presets,preset),p=known?presets[preset]:presets.ar;
  const project={version:1,layoutVersion:2,projectionStyle:'carpet',arrowDepth:100,preset:known?preset:'ar',size:'1920x1080',background:'road',scene:'city',buildings:true,trees:true,traffic:true,time:'night',color:'cyan',speed:86,limit:100,distance:350,road:'世纪大道',direction:'right',alert:'none',cruise:90,scale:100,brightness:90,offset:0,layers:clone(p.layers),positions:clone(p.positions)};
  Object.assign(project,{blenderFrame:212,blenderRate:1,blenderClip:'all'});
  return project.preset==='ar'?applyProjectionStyle(project,'carpet'):project;
}
export function applyPreset(project,preset){if(!Object.hasOwn(presets,preset))return project;const p=presets[preset];return {...project,preset,layers:clone(p.layers),positions:clone(p.positions),scale:100,offset:0};}
const enums={preset:Object.keys(presets),size:Object.keys(sizes),background:['road','black','transparent'],time:['day','night'],color:Object.keys(palette),direction:['left','straight','right','uturn'],alert:['none','collision','lane','speed']};
const ranges={speed:[0,260],limit:[20,160],distance:[0,9999],cruise:[0,160],scale:[60,140],brightness:[30,100],offset:[-200,200]};
export function validateProject(input){
  if(!input||typeof input!=='object'||input.version!==1)throw Error('请选择有效的 HUD 项目文件（版本 1）。');
  const p=createProject(input.preset);
  for(const [key,values]of Object.entries(enums)){if(!values.includes(input[key]))throw Error('项目中的选项无效：'+key);p[key]=input[key];}
  if(input.projectionStyle!==undefined){if(!Object.hasOwn(projectionStyles,input.projectionStyle))throw Error('投影方案无效。');p.projectionStyle=input.projectionStyle;}
  if(input.arrowDepth!==undefined){if(typeof input.arrowDepth!=='number'||!Number.isFinite(input.arrowDepth)||input.arrowDepth<40||input.arrowDepth>180)throw Error('箭头厚度无效。');p.arrowDepth=input.arrowDepth;}
  if(input.blenderFrame!==undefined){if(!Number.isInteger(input.blenderFrame)||input.blenderFrame<0||input.blenderFrame>445)throw Error('箭头动画帧无效。');p.blenderFrame=input.blenderFrame;}
  if(input.blenderRate!==undefined){if(![.5,1,1.5,2].includes(input.blenderRate))throw Error('箭头播放速度无效。');p.blenderRate=input.blenderRate;}
  if(input.blenderClip!==undefined){if(!['all','straight','uturn','return'].includes(input.blenderClip))throw Error('箭头动画片段无效。');p.blenderClip=input.blenderClip;}
  if(input.scene!==undefined){if(!['city','highway'].includes(input.scene))throw Error('道路场景无效。');p.scene=input.scene;}
  for(const key of ['buildings','trees','traffic'])if(input[key]!==undefined){if(typeof input[key]!=='boolean')throw Error('场景开关无效。');p[key]=input[key];}
  for(const [key,[min,max]]of Object.entries(ranges)){if(typeof input[key]!=='number'||!Number.isFinite(input[key])||input[key]<min||input[key]>max)throw Error('项目中的数值无效：'+key);p[key]=input[key];}
  if(typeof input.road!=='string'||input.road.length>40)throw Error('道路名称最多 40 字。');p.road=input.road;
  for(const key of Object.keys(layerNames)){
    if(key==='target'&&input.layers?.target===undefined)continue;
    if(typeof input.layers?.[key]!=='boolean')throw Error('项目缺少组件设置。');p.layers[key]=input.layers[key];
    const pos=input.positions?.[key];if(!Array.isArray(pos)||pos.length!==2||pos.some(n=>typeof n!=='number'||!Number.isFinite(n)||n<0||n>1920))throw Error('组件位置无效。');p.positions[key]=[Math.min(1820,Math.max(100,pos[0])),Math.min(990,Math.max(100,pos[1]))];
  }
  if(!input.layoutVersion&&Object.entries(legacyPositions[p.preset]).every(([key,value])=>JSON.stringify(input.positions[key])===JSON.stringify(value)))p.positions=clone(presets[p.preset].positions);
  if(input.projectionStyle===undefined&&p.preset==='ar'&&Object.entries(presets.ar.positions).every(([key,value])=>JSON.stringify(p.positions[key])===JSON.stringify(value)))p.positions={...p.positions,...clone(styleLayouts.carpet)};
  return p;
}
export function escapeXML(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));}
export function boardGeometry(p){const [width,height]=sizes[p.size];const scale=Math.min(width/1920,height/1080);return {width,height,scale,x:(width-1920*scale)/2,y:(height-1080*scale)/2};}
