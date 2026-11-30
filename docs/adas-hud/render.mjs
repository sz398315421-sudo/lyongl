import {palette,boardGeometry,escapeXML,layerNames,presets} from './model.mjs';
import {roadProjection,pointsPath} from './projection.mjs';
import {arrowVolume} from './arrow-volume.mjs';
import {hudIcon} from './icons.mjs';
const text=(x,y,value,size=26,fill='#f3f8ff',extra='')=>`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" ${extra}>${escapeXML(value)}</text>`;
const path=(d,color,width=3,extra='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
function arrow(direction,color){return hudIcon(({left:'turnLeft',right:'turnRight',straight:'straight',uturn:'uturn'})[direction],0,0,62,color);}
function faceColor(color,light,role){const base=color.slice(1).match(/.{2}/g).map(v=>parseInt(v,16)),factor=role==='side'?.16+light*.55:.48+light*.65;return '#'+base.map(v=>Math.round(Math.min(255,v*factor+(role==='bevel'?Math.max(0,light-.65)*100:0))).toString(16).padStart(2,'0')).join('');}
function volumeSVG(volume,color,{road=false}={}){
  return `<g data-arrow-geometry="beveled-extrusion" data-depth="${volume.depth.toFixed(3)}" data-face-count="${volume.faces.length}"><path d="${pointsPath(volume.shadow)}Z" fill="#03131b" opacity="${road?.3:.14}" filter="url(#arrow-ground-soft)"/>${volume.faces.map(face=>`<path data-arrow-face="${face.role}" d="${pointsPath(face.points)}Z" fill="${face.role==='front'?`url(#${road?'arrow-road-front':'arrow-solid-front'})`:faceColor(color,face.light,face.role)}" stroke="${face.role==='front'?'#e0fffa':faceColor(color,face.light,face.role)}" stroke-opacity="${face.role==='front'?.7:.9}" stroke-width="${face.role==='front'?.65:.45}" stroke-linejoin="round"/>`).join('')}</g>`;
}
function cornerBox({x,y,width:w,height:h},c){const n=Math.min(16,w/4);return path(`M${x} ${y+n}V${y}H${x+n}M${x+w-n} ${y}H${x+w}V${y+n}M${x+w} ${y+h-n}V${y+h}H${x+w-n}M${x+n} ${y+h}H${x}V${y+h-n}`,c,2.5);}
function routeArtwork(p,c,projection){
  const style=p.projectionStyle||'carpet',polygon=pointsPath([...projection.left,...[...projection.right].reverse()]);
  if(style==='blender')return `<g data-projection-design="blender">${p.blenderImage?`<image x="0" y="180" width="1920" height="720" href="${p.blenderImage}"/>`:''}</g>`;
  if(style==='carpet')return `<g data-projection-design="carpet"><path d="${polygon}Z" fill="url(#lane-fill)"/>${path(pointsPath(projection.left),c,1.6,'opacity=".55"')}${path(pointsPath(projection.right),c,1.6,'opacity=".55"')}${projection.bands.map((points,i)=>`<path d="${pointsPath(points)}Z" fill="${c}" opacity="${.12+i*.012}"/>`).join('')}${volumeSVG(arrowVolume(p,{kind:'road',direction:'straight',z:-8.2}),c,{road:true})}</g>`;
  if(style==='dots')return `<g data-projection-design="dots">${path(pointsPath(projection.left),c,1,'opacity=".12"')}${path(pointsPath(projection.right),c,1,'opacity=".12"')}${projection.dots.map(dot=>`<circle cx="${dot.x}" cy="${dot.y}" r="${dot.radius}" fill="${c}" opacity="${dot.opacity}"/>`).join('')}${[-12,-17].map(z=>volumeSVG(arrowVolume(p,{kind:'road',direction:'chevron',z}),c)).join('')}</g>`;
  const volume=arrowVolume(p),{ground,ring,bounds}=volume,labelX=(bounds.left+bounds.right)/2,labelY=bounds.bottom+28;
  return `<g data-projection-design="floating">${path(pointsPath(projection.left),c,1,'opacity=".2"')}${path(pointsPath(projection.right),c,1,'opacity=".2"')}${path(pointsPath(ring)+'Z',c,1.6,'opacity=".6"')}${path(`M${ground[0]} ${ground[1]-4}L${labelX} ${labelY+25}`,c,1,'opacity=".25" stroke-dasharray="3 5"')}${volumeSVG(volume,c)}${text(labelX,labelY,p.distance>=1000?`${(p.distance/1000).toFixed(1)} km`:`${Math.round(p.distance)} m`,25,'#f4fbff','text-anchor="middle" font-weight="500"')}${text(labelX,labelY+22,{left:'前方左转',right:'前方右转',straight:'继续直行',uturn:'前方掉头'}[p.direction],13,c,'text-anchor="middle"')}</g>`;
}
function artwork(key,p,c,projection){
  const white='#f5fbff';
  if(key==='speed'){
    const sport=p.preset==='sport',size=sport?126:p.preset==='minimal'?90:p.projectionStyle==='carpet'?106:94;
    let gauge='';if(sport){const progress=Math.min(p.speed/260,1),x=-195*Math.cos(progress*Math.PI),y=-195*Math.sin(progress*Math.PI);gauge=`<path d="M-195 0A195 195 0 0 1 195 0" fill="none" stroke="${c}" stroke-opacity=".16" stroke-width="5"/><path d="M-195 0A195 195 0 0 1 ${x} ${y}" fill="none" stroke="${c}" stroke-width="5"/>`+Array.from({length:11},(_,i)=>{const a=(180+i*18)*Math.PI/180;return path(`M${Math.cos(a)*182} ${Math.sin(a)*182}L${Math.cos(a)*170} ${Math.sin(a)*170}`,white,1.5,'opacity=".5"');}).join('');}
    return gauge+text(0,25,Math.round(p.speed),size,white,`text-anchor="middle" font-weight="${p.projectionStyle==='carpet'?'500':'300'}" letter-spacing="-4"`)+text(0,60,'km/h',17,white,'text-anchor="middle" opacity=".65"')+(sport?text(0,93,'SPORT  ·  D',15,c,'text-anchor="middle" letter-spacing="4"'):text(-74,16,'D',16,c,'text-anchor="middle"'))+(p.projectionStyle==='dots'?path('M-88 78H88',c,1.3,'opacity=".3"'):'');
  }
  if(key==='navigation')return p.projectionStyle==='floating'&&p.layers.lanes?hudIcon('route',-90,-9,25,c)+text(0,0,p.road,23,white,'text-anchor="middle"')+text(0,29,'导航进行中',13,c,'text-anchor="middle" opacity=".7"'):`<g transform="translate(-65 -10)">${arrow(p.direction,c)}</g>`+text(-15,-8,p.distance>=1000?`${(p.distance/1000).toFixed(1)} km`:`${Math.round(p.distance)} m`,34,white,'font-weight="500"')+text(-15,25,p.road,19,white,'opacity=".75"')+text(-15,53,{right:'前方右转',left:'前方左转',straight:'沿当前道路直行',uturn:'前方掉头'}[p.direction],14,c,'opacity=".8"');
  if(key==='limit')return `<circle cy="-5" r="25" fill="#f4f8fa" stroke="${p.speed>p.limit?'#ff986f':'#ec7776'}" stroke-width="3"/>`+text(0,3,p.limit,23,'#24323d','text-anchor="middle" font-weight="600"')+text(0,46,'限速',14,white,'text-anchor="middle" opacity=".6"');
  if(key==='assist')return hudIcon('assist',-65,-8,43,c)+text(-18,-14,'ACC',15,c,'letter-spacing="2"')+text(-18,17,`${p.cruise}`,30,white)+text(35,17,'km/h',14,white,'opacity=".6"');
  if(key==='media')return hudIcon('music',-143,-4,28,c)+text(-112,3,'Night Drive',20,white);
  if(key==='lanes'){
    const [bx,by]=presets[p.preset].positions.lanes;
    return `<g transform="translate(${-bx} ${-by})">${routeArtwork(p,c,projection)}</g>`;
  }
  if(key==='target'){
    const [bx,by]=presets[p.preset].positions.target,color=p.alert==='collision'?'#ffaf76':c,box=projection.box;
    const label=text(box.x+box.width/2,box.y-14,`${Math.round(Math.abs(projection.leadZ||-28))} m`,14,color,'text-anchor="middle" letter-spacing="1"');
    const marker=p.projectionStyle==='carpet'?path(`M${box.x+5} ${box.y+box.height-12}V${box.y+box.height+3}H${box.x+box.width-5}V${box.y+box.height-12}`,color,2.5)+path(`M${box.x+box.width*.2} ${box.y+box.height+9}H${box.x+box.width*.8}`,color,4,'opacity=".22"'):cornerBox(box,color);
    return `<g transform="translate(${-bx} ${-by})">${marker}${label}</g>`;
  }
  return '';
}
export function renderSVG(p,{transparent=false,editing=false,selected=null,demoSpeed=null,projection=roadProjection(p),sceneImage=null,blenderImage=null}={}){
  const g=boardGeometry(p),c=palette[p.color],draw={...p,speed:demoSpeed??p.speed,blenderImage};
  // ADAS World draws modeled roads below this transparent SVG.
  const bg=transparent?'':sceneImage?`<image width="100%" height="100%" href="${sceneImage}"/>`:p.background==='black'?'<rect width="100%" height="100%" fill="#060c14"/>':'';
  const bounds={speed:[-210,-220,420,320],navigation:[-110,-65,430,145],lanes:[-320,-120,640,400],target:[-90,-60,180,140],limit:[-42,-42,84,110],assist:[-110,-55,220,125],media:[-160,-35,330,80]};
  if(p.projectionStyle==='floating')bounds.lanes=[-350,-300,700,700];
  const layers=['lanes','target','speed','limit','assist','navigation','media'].filter(key=>p.layers[key]&&(key!=='target'||p.traffic)).map(key=>{
    const [x,y]=p.positions[key],b=bounds[key];return `<g data-layer="${key}" aria-label="${layerNames[key]}" transform="translate(${x} ${y+p.offset}) scale(${p.scale/100})">${editing?`<rect class="layer-hit${selected===key?' is-selected':''}" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="10" fill="transparent" stroke="${selected===key?c:'none'}" stroke-width="2" stroke-dasharray="7 7"/>`:''}<g pointer-events="none">${artwork(key,draw,c,projection)}</g></g>`;
  }).join('');
  const alert=p.alert==='none'?'':`<g transform="translate(960 700)">${hudIcon('warning',-130,-10,27,'#ffb98b')}${text(-101,-2,{collision:'注意前方车辆',lane:'请保持在车道内',speed:'您已超过设定限速'}[p.alert],22,'#ffb98b')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${g.width}" height="${g.height}" viewBox="0 0 ${g.width} ${g.height}" role="img" aria-label="汽车 HUD 投影" style="font-family:'Segoe UI','Microsoft YaHei',sans-serif"><defs><linearGradient id="lane-fill" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".34"/><stop offset=".65" stop-color="${c}" stop-opacity=".12"/><stop offset="1" stop-color="${c}" stop-opacity=".015"/></linearGradient><linearGradient id="arrow-solid-front" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#f2fffb"/><stop offset=".35" stop-color="${c}"/><stop offset="1" stop-color="${faceColor(c,.9,'side')}"/></linearGradient><linearGradient id="arrow-road-front" x2=".7" y2="1"><stop stop-color="#f3fffc"/><stop offset="1" stop-color="#a1e9e9"/></linearGradient><filter id="arrow-ground-soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3"/></filter><linearGradient id="arrow-fill" x2="0" y2="1"><stop stop-color="#d6fff4"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".5"/></linearGradient><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${bg}<g transform="translate(${g.x} ${g.y}) scale(${g.scale})"><g opacity="${p.brightness/100}" fill="${c}" filter="url(#glow)">${layers}${alert}</g></g></svg>`;
}
