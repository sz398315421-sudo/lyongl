import {createRequire} from 'node:module';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const require = createRequire(process.env.HMI_BUILD_PACKAGE || import.meta.url);
const {build} = require('esbuild');
const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const adas = path.join(docs, 'adas');
const hud = path.join(docs, process.env.HMI_HUD_DIRECTORY || 'adas-hud');
const hasEditor = await readFile(path.join(hud, 'studio.html')).then(() => true, () => false);
const siteTitle = 'AR-HUD编辑器';
const siteVersion = '<span class="site-version" aria-label="版本 0.392">v0.392</span>';

function replace(source, original, replacement) {
  const found = typeof original === 'string' ? source.includes(original) : original.test(source);
  if (!found) throw Error(`ADAS source is missing ${original}`);
  return source.replaceAll(original, replacement);
}

// Keep resource URLs relative to the HUD page so history links stay on the HUD path.
let html = (await readFile(path.join(adas, 'index.html'), 'utf8')).replaceAll('\r\n', '\n');
html = replace(html, '<title>自动驾驶道路场景</title>', `<title>${siteTitle}</title>`);
html = replace(html, '<body>', '<body class="hud-workspace">');
html = replace(html, 'href="./">自动驾驶道路场景</a>', `href="./">${siteTitle}</a>`);
html = replace(html, /<span class="site-version"[^>]*>[^<]+<\/span>/g, siteVersion);
html = replace(html, /<div class="control-group appearance-control"><a class="studio-tool-link" href="\.\.\/adas-hud\/">[^<]+<\/a>/g, `<div class="control-group appearance-control"><a class="studio-tool-link" href="../adas/">ADAS 道路场景</a>`);
html = html.replace('<link rel="stylesheet" href="tool-links.css">', '');
html = replace(html, /<link rel="stylesheet" href="studio-workbench\.css[^"]*">/g, '');
const [standardStyles] = html.match(/<link rel="stylesheet" href="workbench-standard\.css[^"]*">/g) ?? [];
html = replace(html, standardStyles, '');
html = html.replace(/href="((?!https?:|data:|#|\.\/|\.\.\/)[^"]+)"/g, 'href="../adas/$1"');
html = replace(html, 'let poster=`assets/', 'let poster=`../adas/assets/');
html = replace(html, 'preloadAsset("./', 'preloadAsset("../adas/');
html = replace(html, 'localStorage.getItem("sr-theme")', 'localStorage.getItem("hud:sr-theme")');
html = replace(html, "localStorage.getItem('sr-screen-format')", "localStorage.getItem('hud:sr-screen-format')");
html = replace(html, /sessionStorage\.getItem\('drivescene-preview-v\d+'\)/g, "sessionStorage.getItem('hud:drivescene-preview-v10')");
html = replace(html, '||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")', '||"dark"');
const editorRedirect = hasEditor ? "const hudQuery=new URLSearchParams(location.search);if(hudQuery.has('projection')||hudQuery.has('preset'))location.replace('./studio.html'+location.search+location.hash);" : '';
const restoreScript = (await build({
  stdin: {contents: "import {restoreHudStartup} from './hud-storage.mjs';restoreHudStartup();", resolveDir: hud},
  bundle: true, minify: true, format: 'iife', write: false
})).outputFiles[0].text;
html = replace(html, 'let saved;try', `${editorRedirect}
${restoreScript}
let saved;try`);
html = replace(html, '["2","4","6"].includes(q.get("lanes"))', '["2","3","4","6"].includes(q.get("lanes"))');
html = replace(html, 'known=["01","02","03","05","06","07","08","09","10","12","13","14","16","17","18","19"],scene=aliases[raw]||(known.includes(raw)?raw:"02")', 'known=["01","02","03","05","09","12"],mapped=aliases[raw]||raw,scene=known.includes(mapped)?mapped:"02"');
html = replace(html, 'scene==="09"?"2":"6"', 'scene==="09"?"2":"3"');
html = replace(html, "road:'普通道路',elevated:'高架道路',junction:'交叉路口'", "road:'车道变道',elevated:'直行与变道',junction:q.get('carpet')==='1'?'十字路口右转':q.get('signal')==='1'?'路口等红绿灯':'十字路口'");
html = replace(html, 'view=junction?(q.get("position")==="approaching"?"low":q.get("position")==="near"?"high":q.get("view")==="low"?"low":"high"):', 'view=junction?"low":');
html = replace(html, "layouts=junction?[['05','十字路口'],['08','丁字路口']]:ramp?", "layouts=ramp?");
html = replace(html, "show('junction-position-control',junction);show('junction-lane-control',junction);", "show('junction-position-control',false);show('junction-lane-control',false);");
html = replace(html, "show('camera-control',!road);document.querySelector('.toolbar').hidden=road;", "show('camera-control',!road&&!junction);document.querySelector('.toolbar').hidden=road||junction;");
html = replace(html, /const available=\{[^\n]+\nconst defaultOn=\{[^\n]+\nconst mask=[^\n]+/g, "const posterMask=q.get('model')&&q.get('model')!=='x6'?0:8;");
html = replace(html, '${posterScene}-${lanes}-${view}', '${junction||road?"02":posterScene}-${junction?"6":road?(lanes==="2"?"4":"6"):lanes}-${view}');
html = replace(html, 'if(snapshotSearch(cached?.search)===snapshotSearch(location.search)', 'if(!junction&&snapshotSearch(cached?.search)===snapshotSearch(location.search)');
html = replace(html, '<button type="button" data-road="laneCount" data-value="4"', '<button type="button" data-road="laneCount" data-value="3" aria-label="3 车道" aria-pressed="false">3</button><button type="button" data-road="laneCount" data-value="4"');
html = replace(html, /车道数/g, '单向车道数');
html = replace(html, '</head>', '<link rel="stylesheet" href="./arrival-icon.css?v=18"><link rel="stylesheet" href="./hud.css"><link rel="stylesheet" href="./hud-workbench.css?v=6">'+standardStyles.replace('href="', 'href="../adas/')+'</head>');
const laneNavigation = '<section class="scene-group" id="hud-lane-navigation"><h2 class="structure-heading">车道线</h2><div class="structure-items"><a class="scene" href="./lane-departure.html">压线提醒</a><a class="scene" href="./lane-departure.html?scene=curve">弯道模拟</a></div></section>';
const arrowNavigation = '<section class="scene-group"><h2 class="structure-heading">AR箭头</h2><div class="structure-items"><a class="scene" href="./ar-arrow.html">路口右转</a><a class="scene" href="./ar-arrow.html?scene=left">路口左转</a><a class="scene" href="./ar-arrow.html?scene=u-turn">左侧掉头</a></div></section>';
html = replace(html, '<nav aria-label="场景列表" id="scenes"></nav>', `<nav aria-label="场景列表" id="scenes">${laneNavigation}${arrowNavigation}</nav>`);
html = replace(html, '</aside>', '<div id="hud-vehicle-dock" hidden></div></aside>');
const controls = await readFile(path.join(hud, 'hud-controls.html'), 'utf8');
html = replace(html, /<div class="environment-control" aria-label="场景元素">.*?<\/label><\/div><\/div>(?=<\/div><p id="status")/g, `\n${controls}`);
html = replace(html, /^ const enabled=\{parkedCars:parking,.*\n/gm, '');
html = replace(html, /^ document\.querySelector\('\.environment-control'\)\.hidden=.*\n for\(const \[id,available\]of Object\.entries\(enabled\)\).*\n/gm, '');
html = replace(html, '</button></div></div><div class="preview-settings">', `</button></div>
  <div class="scene-motion-buttons hud-preview-actions">
    <button type="button" id="hud-immersive" aria-haspopup="dialog" aria-controls="hud-immersive-dialog" disabled>沉浸预览</button>
  </div>
</div><div class="preview-settings">`);
const sceneHeading = /<h1 id="scene-title" hidden>[^<]+<\/h1>/g;
const [heading] = html.match(sceneHeading) ?? [];
html = replace(html, sceneHeading, '');
html = replace(html, '<div class="preview-settings">', `<div class="preview-settings" role="region" aria-label="HUD 场景设置" tabindex="0">${heading.replace(' hidden', ' class="hud-inspector-title"')}`);
html = replace(html, '<p id="status" role="status"></p>', '');
html = replace(html, '</div><div class="preview-settings" role=', '<p id="status" role="status"></p></div><div class="preview-settings" role=');
html = replace(html, /<script src="startup\.js[^"]*"><\/script>(?:<script type="module">[^<]*<\/script>)?<\/body>/g, `<dialog id="hud-immersive-dialog" aria-label="HUD 沉浸预览，按 Esc 或点击画面退出"></dialog>
<script type="module" src="./hud.mjs?v=7"></script><script src="./hud-startup.js"></script></body>`);

const startup = (await readFile(path.join(adas, 'startup.js'), 'utf8')).replaceAll('\r\n', '\n');

await build({
  entryPoints: [path.join(adas, 'app.js')],
  outfile: path.join(hud, 'hud-scene.bundle.mjs'),
  bundle: true,
  minify: true,
  format: 'esm',
  target: ['chrome110', 'safari17', 'firefox115'],
  nodePaths: [path.resolve(path.dirname(require.resolve('three')), '../..')],
  plugins: [{name: 'hud-adas-entry', setup(builder) {
    builder.onResolve({filter: /^\.\/(world|export-scene)\.js$/}, args => {
      if (args.importer !== path.join(adas, 'app.js')) return;
      return {path: path.join(hud, args.path === './world.js' ? 'hud-world.mjs' : 'hud-export.mjs')};
    });
    builder.onLoad({filter: /\.js(?:\?.*)?$/}, async args => {
      if (!args.path.startsWith(adas + path.sep)) return;
      const relative = path.relative(hud, args.path).replaceAll(path.sep, '/');
      let contents = await readFile(args.path, 'utf8');
      contents = contents.replaceAll('import.meta.url', `new URL(${JSON.stringify(relative)},import.meta.url).href`);
      if (args.path === path.join(adas, 'app.js')) {
        // The HUD mounts its own inspector, vehicle control and export dialog.
        contents = replace(contents, /^const workbench=mountWorkbench\(\{[\s\S]*?^\}\);\r?\n/gm, '');
        contents = replace(contents, /^const studioExport=mountStudioExport\([\s\S]*?^\}\);\r?\n/gm, '');
        contents = replace(contents, /^const sceneWeather=initSceneWeather\([\s\S]*?^\$\('buildings'\).*sceneWeather\.block\);\r?\n/gm, '');
        contents = replace(contents, /^const signalSound=mountTurnSignal\([\s\S]*?^\}\);\r?\n/gm, '');
        contents = replace(contents, /^ *(?:workbench\.|sceneWeather\.|signalSound\.sync\()[^\r\n]+\r?\n/gm, '');
        contents = replace(contents, 'signalSound.unlock();', '');
        contents = replace(contents, 'studioExport.refresh();', '');
        contents = replace(contents, 'let studioLoop=true', 'let studioLoop=false');
        contents = replace(contents, /^ world\.roadGuidance\.enabled=roadGuidanceEnabled&&[^\r\n]+\r?\n/gm, '');
        contents = replace(contents, "let weather=normalizeWeather(query.get('weather')??savedWeather);", "const weather='clear';");
        contents = `import {hudPreferences as localStorage, hudSnapshots as sessionStorage, readHudModuleSettings, saveHudLastSettings} from '../hud/hud-storage.mjs';\nimport {transparentVideoFormat} from '../hud/hud-video.mjs';\nimport {renderPngSequence} from '../hud/hud-png-sequence.mjs';\n${contents}`;
        contents = replace(contents, 'readTrafficSettings(query,trafficStorage)', 'readTrafficSettings(query)');
        contents = replace(contents, 'let vehicleSettings=readVehicleSettings(query);', 'let vehicleSettings=readVehicleSettings(query),lastHudQuery;');
        contents = replace(contents, 'function updateURL(){', 'function updateURL(saveHud=false){');
        contents = replace(contents, "if(roadGuidanceColor!==defaultGuidanceColor)q.set('guideColor',", "q.set('guideColor',");
        contents = replace(contents, 'writeTrafficQuery(q,trafficFlow.settings);', `writeTrafficQuery(q,trafficFlow.settings);
 if(scenePlayback.presetAnimation==='right-turn')q.set('animation','right-turn');
 if(hudNavigationKey()==='signal')q.set('signal','1');
 if(hudNavigationKey()==='carpet-junction')q.set('carpet','1');
 if(hudNavigationKey()==='junction'&&hudJunctionMovement==='right')q.set('turn','right');
 const hudQuery=q.toString();
 if(saveHud||hudQuery!==lastHudQuery)saveHudLastSettings(hudQuery,world.hudSettings);
 lastHudQuery=hudQuery;`);
        contents = replace(contents, 'createScenePlayback(world,{onChange:snapshot=>{', "createScenePlayback(world,{initialPresetAnimation:query.get('animation'),onChange:snapshot=>{");
        contents = replace(contents, 'cameraMetadata,perspectiveSvg,renderDepth,exportSize,exportReadmeForSize', 'cameraMetadata,perspectiveSvg,renderDepth,exportSize,exportReadmeForSize,captureTransparent,withTransparentOutput');
        contents = replace(contents, "['paint','material','lighting','intensity'].some", "['paint','paintOpacity','material','lighting','intensity'].some");
        contents = replace(contents, `||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')`, `||'dark'`);
        contents = replace(contents, '`assets/', '`../adas/assets/');
        contents = replace(contents, "['2','4','6'].includes(query.get('lanes'))", "['2','3','4','6'].includes(query.get('lanes'))");
        contents = replace(contents, 'const first=structures.find(s=>s.layouts.some(([id])=>id===initial))||structures[0];', `const hudPresets={road:{key:'blueRoad',name:'车道变道'},elevated:{key:'carpet',name:'直行与变道'},junction:{key:'blueRoad',name:'十字路口'}};
const hudSceneGroups=[['open','ADAS场景'],['carpet','HUD光毯']];
const hudScenes=structures.filter(s=>Object.hasOwn(hudPresets,s.key)).map(s=>({
 ...s,entry:s.key,preset:hudPresets[s.key].key,name:hudPresets[s.key].name,
 group:s.key==='elevated'?'carpet':s.group,layouts:s.key==='junction'?s.layouts.slice(0,1):s.layouts
}));
const crossroads=hudScenes.find(scene=>scene.key==='junction');
const hudEntries=[...hudScenes,
 {...crossroads,entry:'signal',name:'路口等红绿灯'},
 {...crossroads,entry:'carpet-junction',name:'十字路口右转',group:'carpet',preset:'carpet'}];
const first=hudScenes.find(s=>s.layouts.some(([id])=>id===initial))||hudScenes[0];
let hudJunctionEntry=first.key==='junction'&&query.get('carpet')==='1'?'carpet-junction':
 first.key==='junction'&&query.get('signal')==='1'?'signal':'junction';
let hudJunctionMovement=query.get('turn')==='right'?'right':'straight';
const hudNavigationKey=()=>selected==='junction'?hudJunctionEntry:selected;
function selectHudEntry(entry,reset=false){
 const scene=hudEntries.find(scene=>scene.entry===entry);
 if(!scene||(!reset&&hudNavigationKey()===entry)||exporting)return;
 if(!reset)updateURL(true);
 const saved=reset?{}:readHudModuleSettings(entry);
 const params=new URLSearchParams(saved.query);
 selected=scene.key;
 if(selected==='junction')hudJunctionEntry=entry;
 hudJunctionMovement=params.get('turn')==='right'?'right':'straight';
 const preference=preferences.get(selected);
 preference.cameraView=selected!=='junction'&&params.get('view')==='high'?'high':'low';
 if(selected==='road')preference.laneCount=[2,3,4,6].includes(Number(params.get('lanes')))?Number(params.get('lanes')):3;
 const color=world.hudRestoreModule(scene.preset,saved.controls);
 roadGuidanceEnabled=world.roadGuidance.enabled=params.get('guidance')!=='0';
 roadGuidanceColor=world.roadGuidance.setColor(normalizeGuidanceColor(params.get('guideColor'),color));
 roadAssistControls.setGuideAppearance(roadGuidanceEnabled,roadGuidanceColor);
 trafficFlow.restoreSettings(readTrafficSettings(params));
 scenePlayback.restoreModuleAnimation(params.get('animation'));
 requestRender();
 updateURL(true);
}
function syncHudJunctionScene(){
 const carpet=hudNavigationKey()==='carpet-junction';
 if(Boolean(world.hudCarpetJunction)!==carpet)world.vehicleNeedsFraming=true;
 world.hudCarpetJunction=carpet;
 world.hudSignalJunction=hudNavigationKey()==='signal';
}`);
        contents = replace(contents, 'function active(){return structures.find(s=>s.key===selected);}', 'function active(){return hudEntries.find(scene=>scene.entry===hudNavigationKey());}');
        contents = replace(contents, "preferences.get('junction').junctionPosition=query.get('position')==='approaching'||(first.key==='junction'&&query.get('view')==='low'&&!query.has('position'))?'approaching':'near';", "preferences.get('junction').junctionPosition='approaching';");
        contents = replace(contents, "if(first.key==='junction')preferences.get('junction').junctionLanes[initial]=normalizeJunctionLane(initial,query.get('lane'));", '');
        contents = replace(contents, "if(selected==='junction')st.junctionLane=normalizeJunctionLane(st.id,st.junctionLanes[st.id]);", "if(selected==='junction')st.junctionLane=hudJunctionEntry==='carpet-junction'||(hudJunctionEntry==='junction'&&hudJunctionMovement==='right')?'right':'middle';");
        contents = replace(contents, "$('junction-position-control').hidden=!junction;", "$('junction-position-control').hidden=true;");
        contents = replace(contents, "$('junction-lane-control').hidden=!junction;", "$('junction-lane-control').hidden=true;");
        contents = replace(contents, "laneCount:initial==='09'?2:6", "laneCount:initial==='09'?2:3");
        contents = replace(contents, "{id:'02',laneCount:6,cameraView:'low'}", "{id:'02',laneCount:3,cameraView:'low'}");
        contents = replace(contents, '&lanes=6&view=low', '&lanes=3&view=low');
        contents = replace(contents, "[['open',first.group==='open'?selected:'road'],['closed',first.group==='closed'?selected:'parking']]", "[['open','road'],['carpet','elevated']]");
        contents = replace(contents, "String(first.group===key)", "String(active().group===key)");
        contents = replace(contents, "selected=groupSelection.get(key);requestRender();", "selectHudEntry(groupSelection.get(key));");
        contents = replace(contents, "groupSelection.set(active().group,selected);", "groupSelection.set(active().group,hudNavigationKey());");
        contents = replace(contents, "[['open','行驶'],['closed','泊车']]", "hudSceneGroups");
        contents = replace(contents, "[['open','行驶场景'],['closed','泊车场景']]", "hudSceneGroups");
        contents = replace(contents, 'structures.filter(scene=>scene.group===key)', 'hudEntries.filter(scene=>scene.group===key)');
        contents = replace(contents, 'button.dataset.structure=scene.key;', 'button.dataset.structure=scene.entry;');
        contents = replace(contents,
          "if(selected===scene.key)return;selected=scene.key;requestRender();});items.append(button);sceneButtons.set(scene.key,button);",
          "selectHudEntry(scene.entry);});items.append(button);sceneButtons.set(scene.entry,button);");
        contents = replace(contents, "button.setAttribute('aria-current',String(key===selected));", "button.setAttribute('aria-current',String(key===hudNavigationKey()));");
        contents = replace(contents, "b.setAttribute('aria-current',key===selected);", "b.setAttribute('aria-current',key===hudNavigationKey());");
        contents = replace(contents, 'sceneButtons.get(selected),nav=', 'sceneButtons.get(hudNavigationKey()),nav=');
        contents = replace(contents, "event.preventDefault();selected='road';window.scrollTo({top:0,behavior:'instant'});requestRender();", "event.preventDefault();window.scrollTo({top:0,behavior:'instant'});selectHudEntry('road');");
        contents = replace(contents, 'world.initializingScene=true;', "world.initializingScene=true;syncHudJunctionScene();");
        contents = replace(contents, "function requestRender(motion='scene'){", `function requestRender(motion='scene'){
 syncHudJunctionScene();`);
        contents = replace(contents, "$('scenes').append(section);", "$('scenes').insertBefore(section,$('hud-lane-navigation'));");
        contents = replace(contents, "const environmentIds=optionIds.filter(key=>key!=='vehicle');", "const environmentIds=optionIds.filter(key=>key!=='vehicle');\nfor(const preference of preferences.values())for(const key of environmentIds)preference[key]=false;");
        contents = replace(contents, /^ for\(const key of environmentIds\)\{const available=.*\r?\n.*\$\('buildings'\)\.closest\('\.environment-control'\).*\r?\n/gm, '');
        contents = replace(contents, /^for\(const key of environmentIds\)\$\(key\)\.addEventListener\('change'.*\r?\n/gm, '');
        contents = replace(contents, 'world.roadGuidance.setColor(roadGuidanceColor);', `const presetColor=world.hudApplyPreset(active().preset);
roadGuidanceColor=world.roadGuidance.setColor(query.has('guideColor')?roadGuidanceColor:presetColor??normalizeGuidanceColor(savedGuidanceColor,'#01cff3'));`);
        contents = replace(contents, "const posterMask=selectedVehicle==='x6'", "const posterJunction=selected==='junction',posterRoad=selected==='road',posterLanes=posterJunction?6:posterRoad?(lanes===2?4:6):lanes;const posterMask=selectedVehicle==='x6'");
        contents = replace(contents, 'states/${st.id}-${lanes}-${view}', 'states/${posterJunction||posterRoad?"02":st.id}-${posterLanes}-${view}');
        contents = replace(contents, "'鸣谢与授权 · 自动驾驶道路场景':'自动驾驶道路场景'", `'鸣谢与授权 · ${siteTitle}':'${siteTitle}'`);
        contents = replace(contents, 'const sceneMotionControls=initScenePlaybackControls', `world.hudPlayback=scenePlayback;
world.hudSaveScene=()=>updateURL(true);
world.hudRefreshPlayback=()=>syncScenePlayback();
world.hudSetSceneView=view=>{
 const preference=preferences.get(selected);
 if(preference.cameraView===view)return;
 preference.cameraView=view;
 requestRender('camera');
};
const resetHudButton=$('hud-reset-settings');
resetHudButton.disabled=false;
resetHudButton.addEventListener('click',()=>{
 if(!window.confirm('确定恢复当前场景的默认设置吗？当前场景的自定义设置将被覆盖。'))return;
 selectHudEntry(hudNavigationKey(),true);
});
world.hudRefreshStart=()=>{
 if(selected==='junction')preferences.get(selected).junctionPosition='approaching';
 render(false);rememberPreview();
};
$('hud-departure-play').addEventListener('click',()=>{
 if(selected!=='road'||!vehicleFullReady||vehicleChanging||world.suspended||exporting)return;
 cruise.reset();
 world.finishLayoutTransition();world.finishCameraMotion();world.finishEnvironmentMotion();world.finishLayoutMotion();
 if(scenePlayback.snapshot().departureWarning||scenePlayback.planDepartureWarning())$('scene-motion-play').click();
});
const sceneMotionControls=initScenePlaybackControls`);
        contents = replace(contents, 'world.traffic=trafficFlow;', `world.traffic=trafficFlow;
setInterval(()=>{
 if(world.hudSignalJunction&&!document.hidden&&['idle','finished'].includes(scenePlayback.status))
  sceneMotionControls.syncSignal(scenePlayback.signalTrafficAt());
},250);`);
        contents = replace(contents, ' if(!preservePlayback)scenePlayback.reset({render:false});', ` if(!preservePlayback)scenePlayback.reset({render:false});
 const activePreset=active()?.preset;
 const nextPresetColor=activePreset&&world.hudApplyPreset(activePreset);
 if(nextPresetColor){
  roadGuidanceEnabled=world.roadGuidance.enabled=true;
  roadGuidanceColor=world.roadGuidance.setColor(nextPresetColor);
  roadAssistControls.setGuideAppearance(roadGuidanceEnabled,roadGuidanceColor);
  try{localStorage.setItem('sr-guidance-color',roadGuidanceColor);}catch{}
 }`);
        contents = replace(contents, 'const sceneMotionControls=initScenePlaybackControls({onToggle:()=>{', `const sceneMotionControls=initScenePlaybackControls({onJunctionStartChange:enabled=>{
 if(!scenePlayback.setJunctionStartFromRest(enabled))return;
 world.hudSaveScene();world.renderFrame();syncScenePlayback();
},onJunctionMovement:movement=>{
 if(hudNavigationKey()!=='junction'||hudJunctionMovement===movement)return;
 hudJunctionMovement=movement;requestRender();
},onAnimationChange:animation=>{
 if(!scenePlayback.setPresetAnimation(animation))return;
 world.finishLayoutTransition();world.finishCameraMotion();world.finishEnvironmentMotion();world.finishLayoutMotion();
 document.querySelectorAll('.frame-cover').forEach(element=>element.remove());activeCover=null;
 if(!scenePlayback.prepareRightTurnPreview()&&!world.suspended)world.renderFrame();
 updateURL();syncScenePlayback();
},onToggle:()=>{`);
        contents = replace(contents, 'onReset:()=>{cruise.reset();scenePlayback.reset();world.renderFrame();syncScenePlayback();}', `onReset:()=>{
 cruise.reset();
 scenePlayback.reset();
 scenePlayback.prepareRightTurnPreview();
 world.renderFrame();syncScenePlayback();
}`);
        contents = replace(contents, ' if(direction===0)scenePlayback.goStraight();else scenePlayback.changeLane(direction);', ` const previewingTurn=scenePlayback.status==='planned'&&scenePlayback.snapshot().presetRightTurn;
 if(previewingTurn)scenePlayback.reset({render:false});
 const planned=direction===0?scenePlayback.goStraight():scenePlayback.changeLane(direction);
 if(previewingTurn&&!planned)scenePlayback.prepareRightTurnPreview();`);
        contents = replace(contents, 'const revealPlayback=()=>{if(revision!==renderRevision)return;revealFrame();syncScenePlayback();};', `const revealPlayback=()=>{
 if(revision!==renderRevision)return;
 revealFrame();refreshRightTurnPreview();syncScenePlayback();
};`);
        contents = replace(contents, 'world.onLayoutFrame=moving=>', `function refreshRightTurnPreview(){
 if(selected==='road'&&vehicleFullReady&&preview.dataset.renderPending!=='true'&&!world.cameraMotion&&!world.layoutMotion&&!world.layoutTransition){
  scenePlayback.prepareRightTurnPreview();
 }
}
world.onLayoutFrame=moving=>`);
        contents = replace(contents, "preview.dataset.layoutMoving=String(moving);if(!moving){", "preview.dataset.layoutMoving=String(moving);if(!moving){refreshRightTurnPreview();");
        contents = replace(contents, "preview.dataset.cameraMoving=String(moving);", "preview.dataset.cameraMoving=String(moving);if(!moving)refreshRightTurnPreview();");
        contents = replace(contents, ' sceneMotionControls.sync(selected,ready,snapshot);', ' world.hudSyncLaneDemo(selected,snapshot,ready);sceneMotionControls.sync(selected,ready,snapshot);');
        contents = replace(contents, "if(['parking','outdoor'].includes(selected)&&pose)", "if(!transparent&&['parking','outdoor'].includes(selected)&&pose)");
        contents = replace(contents, 'scenePlayback.pause();exporting=true;syncScenePlayback();exportControls.setBusy(true);', `scenePlayback.pause();exporting=true;syncScenePlayback();exportControls.setBusy(true);
 const layer=$('carpet-export-layer');
 const previousGuidance=world.roadGuidance.enabled;
 if(world.hudSettings.preset==='carpet'&&['image','transparent','video','transparent-video','png-sequence'].includes(format)){
  world.hudExportLayer=layer.value;
  if(['beam','both'].includes(layer.value))world.roadGuidance.enabled=true;
 }`);
        contents = replace(contents, 'finally{Object.assign(exportSize,baseSize);exporting=false;', `finally{
  world.hudExportLayer=null;world.roadGuidance.enabled=previousGuidance;
  Object.assign(exportSize,baseSize);exporting=false;
  if(!world.suspended)world.renderFrame();`);
        contents = replace(contents, 'async function exportAnimation(){', 'async function exportAnimation(transparent, sequence){');
        contents = replace(contents, '${selected}-${st.id}', '${(world.hudExportLayer&&world.hudExportLayer!=="scene"?world.hudExportLayer+"-":"")+(world.hudCarpetJunction?"carpet-junction":selected)}-${st.id}');
        contents = replace(contents, ' const name=frameName();', ` const animation=original.departureWarning?'lane-departure':original.presetRightTurn||original.junctionMovement==='right'?'right-turn':original.presetDirection==='right'?'lane-change':'';
 const name=frameName()+(animation?'-'+animation:'');`);
        contents = replace(contents, 'if(!videoFormat())throw', 'if(!transparent&&!videoFormat())throw');
        contents = replace(contents, "const context=canvas.getContext('2d',{alpha:false});", "const context=canvas.getContext('2d',{alpha:transparent});");
        contents = replace(contents, /  world\.setResolution\(exportSize\.width,exportSize\.height\);\r?\n  let durationMs,sample;/g, '  const recordingFormat=transparent&&!sequence?await transparentVideoFormat(controller.signal):undefined;\n  world.setResolution(exportSize.width,exportSize.height);\n  let durationMs,sample;');
        contents = replace(contents, /  if\(selected==='junction'\)\{\r?\n   \/\/ Reuse the exact approach\/lift choreography[^\n]+\r?\n[\s\S]+?\r?\n  \}else\{\r?\n([\s\S]+?)\r?\n  \}/g, (_, body) => body.replace(/^ /gm, ''));
        contents = replace(contents, 'const preference=preferences.get(selected),originalPreference={...preference},controller=new AbortController();', 'const controller=new AbortController();');
        contents = replace(contents, "  if(selected==='junction'){world.stopCameraMotion();Object.assign(preference,originalPreference);world.update(state());}", '');
        contents = replace(contents, 'const result=await recordCanvasVideo({canvas,durationMs,signal:', 'const renderAnimation=sequence?renderPngSequence:recordCanvasVideo;\n  const result=await renderAnimation({canvas,durationMs,options:sequence,format:recordingFormat,signal:');
        contents = replace(contents, 'sample(elapsed);context.drawImage(currentFrame(),0,0,canvas.width,canvas.height);', `if(transparent){
    withTransparentOutput(world,()=>{
     sample(elapsed);context.clearRect(0,0,canvas.width,canvas.height);context.drawImage(currentFrame(),0,0);
    });
   }else{sample(elapsed);context.drawImage(currentFrame(),0,0,canvas.width,canvas.height);}`);
        contents = replace(contents, "name+'-demo.'+result.extension);exportControls.announce('演示动画已下载。');", "name+(sequence?'-png-sequence.':transparent?'-transparent.':'-demo.')+result.extension);exportControls.announce(sequence?'透明 PNG 序列已下载。':transparent?'透明 WebM 已下载。':'演示动画已下载。');");
        contents = replace(contents, "async function exportAssets(format='image',scale=1){", "async function exportAssets(format='image',sequence){");
        contents = replace(contents, 'Object.assign(exportSize,exportDimensions(baseSize,scale===2&&format!==\'video\'));', '');
        contents = replace(contents, "if(format==='video'){await exportAnimation();return;}", "if(['video','transparent-video','png-sequence'].includes(format)){await exportAnimation(format!=='video',sequence);return;}");
        contents = replace(contents, "format==='video'?error.message:", "['video','transparent-video','png-sequence'].includes(format)?error.message:");
        contents = replace(contents, "if(format==='image'||format==='kit'){", "if(format==='transparent')captureTransparent(world,canvas);\n   else if(format==='image'||format==='kit'){");
        contents = replace(contents, "filename=captured.name+'.png';", "filename=captured.name+(format==='transparent'?'-transparent':'')+'.png';");
        contents = replace(contents, "'PNG 图片已下载。');", "format==='transparent'?'透明 PNG 已下载。':'PNG 图片已下载。');");
        contents = replace(contents, "offset=cached?.viewOffset;if(previewSnapshotSearch", "offset=cached?.viewOffset;if(!world.hudHasStartOverride(requested.id)&&previewSnapshotSearch");
      }
      if (args.path === path.join(adas, 'world.js')) {
        contents = `import {applyStartPose, carpetJunctionStartZ, hasStartOverride, resetStartPose, straightJunctionRoute} from '../hud/hud-start.mjs';\nimport {crossroadsRightTurn, junctionPaintWidth, roadEdgeInset, sampleRightTurnArc} from '../hud/hud-right-turn-geometry.mjs';\n${contents}`;
        contents = `import {hudRoadEdgePaintWidth,hudRoadLaneCount} from '../hud/hud-road-layout.mjs';\n${contents}`;
        contents = replace(contents, 'createRoadGuidance,junctionApproachX,normalizeJunctionLane}', 'createRoadGuidance,junctionApproachX,laneWidth,normalizeJunctionLane}');
        contents = replace(contents, ' configureCamera(id,options){', ` hudHasStartOverride(id){return hasStartOverride(this,id);}
 configureCamera(id,options){
  if(this.hudSettings)resetStartPose(this,id,options.laneCount);`);
        contents = replace(contents, 'const cached=road&&this.roadCameraCache.get(key);', 'const cached=road&&!this.hudSettings&&this.roadCameraCache.get(key);');
        contents = replace(contents, '  this.framing=anchorVehicle(this.car,this.camera,', '  if(this.hudSettings)applyStartPose(this,id,options);\n  this.framing=anchorVehicle(this.car,this.camera,');
        contents = replace(contents, 'if(road)this.roadCameraCache.set(key,this.captureCamera());', 'if(road&&!this.hudSettings)this.roadCameraCache.set(key,this.captureCamera());');
        contents = replace(contents, "this.car.position.z=options.junctionPosition==='approaching'?14:-20.5;", "this.car.position.z=options.junctionPosition==='approaching'?(id==='05'?(this.hudCarpetJunction?carpetJunctionStartZ:straightJunctionRoute.startZ):14):-20.5;");
        contents = replace(contents, 'createRoadGuidance();this.scene.add(this.roadGuidance.mesh)', 'createRoadGuidance(()=>this.hudSettings?.guide);this.scene.add(this.roadGuidance.mesh)');
        contents = replace(contents, 'options.laneCount*3.7', 'hudRoadLaneCount(options.laneCount)*3.7');
        contents = replace(contents, '(state?.laneCount||6)*3.7', 'hudRoadLaneCount(state?.laneCount||6)*3.7');
        contents = replace(contents, 'target.laneCount*3.7/2', 'this.roadLayout(target).width/2');
        contents = replace(contents, 'if(!this.layoutMotion){this.mat.lanePaint.opacity=1;this.completeLayoutTransition(transition);}',
          'if(!this.layoutMotion){this.mat.lanePaint.opacity=1;for(const material of this.laneMaterials.values())material.opacity=1;this.completeLayoutTransition(transition);this.renderFrame();}');
        contents = replace(contents, "if(edges)for(const side of [-1,1]){this.line(side*(w/2-.25),z0,z1,y);", "const edgeWidth=hudRoadEdgePaintWidth(this.current==='02'?this.options.laneCount:undefined);\n  if(edges)for(const side of [-1,1]){this.line(side*(w/2-.25),z0,z1,y,'white',edgeWidth);");
        contents = replace(contents, "this.line(x,z,end,y);this.root.children.at(-1).userData.laneDash", "this.line(x,z,end,y,'white',this.hudSettings&&(this.current==='05'||this.current==='02'&&this.options.laneCount===3)?.24:.13);this.root.children.at(-1).userData.laneDash");
        contents = replace(contents, '!o.userData.buildingOwned&&!o.userData.construction&&o.geometry.index', '!o.userData.buildingOwned&&!o.userData.construction&&!o.userData.hudJunctionThreeLaneEdge&&o.geometry.index');
        contents = replace(contents, 'curbs(w,z0,z1,y=0){for(const s of [-1,1])', 'curbs(w,z0,z1,y=0,sides=[-1,1]){for(const s of sides)');
        contents = replace(contents, / junction\(id,w\)\{[\s\S]*?(?=\n dividedCarriageway)/g, (source) => {
          return source
            .replace('junction(id,w){', 'junction(id,w,{centerZ=-40,curbRadius=2.4,rightTurnLane=false}={}){')
            .replaceAll('-40', 'centerZ').replace('centerZ=centerZ', 'centerZ=-40')
            .replace('r=2.4,crossroad', 'r=curbRadius,crossroad')
            .replace("crossroad=id==='05';", `crossroad=id==='05',straight=this.current==='05'&&!rightTurnLane;
  const approachZ=straight?straightJunctionRoute.startZ+80:70,edgeWidth=straight?junctionPaintWidth:.13;
  const rightTurn=crossroad?crossroadsRightTurn(centerZ,w,laneWidth):null;
  const rightCornerRadius=rightTurn?rightTurn.radius-laneWidth/2:r;`)
            .replace('this.road(0,w,70,near)', 'this.road(0,w,approachZ,near)')
            .replace('70,-22.55,0,true,false', 'approachZ,near+6.35,0,true,false')
            .replace('-57.45,-260,0,true,false', 'far-6.35,-260,0,true,false')
            .replace('this.line(side*(half-.25),70,near+r);if(crossroad)this.line(side*(half-.25),far-r,-260);', "this.line(side*(half-roadEdgeInset),approachZ,near+(side===1?rightCornerRadius:r),0,'white',edgeWidth);this.root.children.at(-1).userData.roadEdge=true;if(crossroad){this.line(side*(half-roadEdgeInset),far-r,-260,0,'white',edgeWidth);this.root.children.at(-1).userData.roadEdge=true;}")
            .replace('const z=centerZ+edge*half,start=half+(edge===1||crossroad?r:0);', 'const roundedRight=rightTurn&&side===1&&edge===1;\n    const z=centerZ+edge*half,start=half+(roundedRight?rightCornerRadius:edge===1||crossroad?r:0);')
            .replace("this.plane(150-start,.13,side*(150+start)/2,z-edge*.25", "this.plane(150-start,edgeWidth,side*(150+start)/2,z-edge*roadEdgeInset")
            .replace('const cx=side*half,cz=z,arc=[],outer=[];', 'const cx=side*half,cz=z,arc=[],outer=[],normals=[];')
            .replace('for(let i=0;i<=48;i++){const u=i/48,n=Math.hypot(u,1-u),x=cx+side*r*(1-u)**2,zz=cz+edge*r*u*u;arc.push([x,zz]);outer.push([x+side*u/n*1.6,zz+edge*(1-u)/n*1.6]);}', `for(let i=0;i<=48;i++){
     const u=i/48,n=Math.hypot(u,1-u),angle=(1-u)*Math.PI/2;
     const [x,zz]=roundedRight?sampleRightTurnArc(rightTurn,angle,laneWidth/2):[cx+side*r*(1-u)**2,cz+edge*r*u*u];
     const [nx,nz]=roundedRight?[Math.cos(angle),Math.sin(angle)]:[side*u/n,edge*(1-u)/n];
     normals.push([nx,nz]);arc.push([x,zz]);outer.push([x+nx*1.6,zz+nz*1.6]);
    }`)
            .replace("const curb=arc.map(([x,zz],i)=>{const u=i/48,n=Math.hypot(u,1-u);return[x+side*u/n*.1,zz+edge*(1-u)/n*.1];});this.pathRibbon(curb,.2,.1,'curb');", "const curb=arc.map(([x,zz],i)=>[x+normals[i][0]*.1,zz+normals[i][1]*.1]);this.pathRibbon(curb,.2,.1,'curb');")
            .replace("const paint=arc.map(([x,zz],i)=>{const u=i/48,n=Math.hypot(u,1-u);return[x-side*u/n*.25,zz-edge*(1-u)/n*.25];});this.pathRibbon(paint,.13,.028,'white');", "const paint=arc.map(([x,zz],i)=>[x-normals[i][0]*roadEdgeInset,zz-normals[i][1]*roadEdgeInset]);this.pathRibbon(paint,edgeWidth,.028,'white');")
            .replace("  for(let x=-140;", "  if(straight){\n   this.line(.25,approachZ,near+r,0,'white',edgeWidth);this.root.children.at(-1).userData.hudJunctionThreeLaneEdge=true;\n   this.line(.25,far-r,-260,0,'white',edgeWidth);this.root.children.at(-1).userData.hudJunctionThreeLaneEdge=true;\n  }\n  for(let x=-140;")
            .replace('Math.abs(x)<19', 'Math.abs(x)<half+8')
            .replace('[-7.4,-3.7,3.7,7.4]', 'Array.from({length:Math.round(w/3.7)-1},(_,i)=>-half+(i+1)*3.7).filter(offset=>Math.abs(offset)>.01)')
            .replace('this.plane(3.8,.13,x,', 'this.plane(3.8,straight?.24:.13,x,')
            .replace("for(const off of [-.105,.105])this.plane(5,.10,x,centerZ+off,.031,'yellow');}", "if(!rightTurnLane)for(const off of [-.105,.105])this.plane(5,.10,x,centerZ+off,.031,'yellow');}\n  if(rightTurnLane){const length=150-half-3.2;for(const side of [-1,1])for(const off of [-.105,.105])this.plane(length,.10,side*(150-length/2),centerZ+off,.031,'yellow');}")
            .replace('crosswalkCount=14', 'crosswalkCount=Math.floor(w/1.5)')
            .replace('crossroad?[-27,-53]:[-27]', 'crossroad?[near+1.9,far-1.9]:[near+1.9]')
            .replace('[-12.8,12.8]', '[-half-1.7,half+1.7]')
            .replace('this.curbs(w,70,near+r)', 'this.curbs(w,approachZ,near+r,0,[-1]);this.curbs(w,approachZ,near+rightCornerRadius,0,[1])')
            .replace('nearCrosswalk:-27,markingEnd:-22.55', 'centerZ,width:w,nearCrosswalk:near+1.9,markingEnd:near+6.35');
        });
      }
      if (args.path === path.join(adas, 'road-assist.js')) {
        contents = `import {bindHexColor} from '../hud/hud-hex.mjs';\nimport {sampleRightPassGuidance} from '../hud/hud-right-pass.mjs';\nimport {signalGuideRange} from '../hud/hud-signal-junction.mjs';\nimport {crossroadsRightTurn, rightTurnGuideWidth} from '../hud/hud-right-turn-geometry.mjs';\n${contents}`;
        contents = replace(contents, 'export function createRoadGuidance(){', 'export function createRoadGuidance(getEffect){');
        contents = replace(contents, "if(plan.kind==='ramp-exit')return sampleRampExit(plan,distance);", "if(plan.kind==='hud-right-pass')return sampleRightPassGuidance(plan,distance);\n  if(plan.kind==='ramp-exit')return sampleRampExit(plan,distance);");
        contents = replace(contents, "if(['05','08'].includes(state?.id))return sampleJunctionGuidance", `if(isCrossroadsRightTurn(world)){
  const {centerZ,width}=world.junctionDimensions;
  return sampleRightPassGuidance({rightTurn:crossroadsRightTurn(centerZ,width,laneWidth),startZ:car.position.z},ahead);
 }
 if(['05','08'].includes(state?.id))return sampleJunctionGuidance`);
        contents = replace(contents, 'export function sampleDrivingGuidance(world,ahead){', `function isCrossroadsRightTurn(world){
 return world.state?.id==='05'&&world.state.junctionLane==='right'&&!!world.junctionDimensions;
}
export function sampleDrivingGuidance(world,ahead){`);
        contents = replace(contents, 'const near=(car.userData.vehicleSpec.length||4.85)*.40;let far=34;', `const effect=getEffect?.(),defaultNear=(car.userData.vehicleSpec.length||4.85)*.40;
  let near=Math.max(0,defaultNear+(effect?.startOffset??0));
  const extended=world.hudSettings?.preset==='carpet'&&effect?.extended;
  let far=effect?defaultNear+effect.length*(extended?2:1):34;`);
        contents = replace(contents, 'if(far<=near+.3){mesh.visible=false;return;}', `let opacity=1;
  if(world.hudSignalJunction&&state.id==='05'&&world.junctionDimensions){
   ({near,far,opacity}=signalGuideRange({
    carZ:car.position.z,stopLineZ:world.junctionDimensions.markingEnd,bodyStart:defaultNear,near,far
   },world.hudPlayback?.signalFrame));
  }
  if(world.hudArrivalRange){
   far=Math.min(far,world.hudArrivalRange.far);
   opacity*=world.hudArrivalRange.opacity;
  }
  material.uniforms.guideVisibility.value=opacity;
  if(far<=near+.3||opacity===0){mesh.visible=false;return;}`);
        contents = replace(contents, '  for(let i=0;i<=segments;i++){', `  const width=effect?.width??1.4;
  const rightTurn=world.roadGuidePath?.rightTurn||isCrossroadsRightTurn(world);
  const halfWidth=(rightTurn?rightTurnGuideWidth(width,laneWidth,(world.hudSettings?.marking.width??100)/100):width)/2;
  for(let i=0;i<=segments;i++){`);
        contents = replace(contents, 'dz=-Math.sin(point.yaw),width=.70;', 'dz=-Math.sin(point.yaw);');
        contents = replace(contents, 'side*width*', 'side*halfWidth*');
        contents = replace(contents, / const colorRow=document\.createElement\('div'\);[^\n]+\r?\n colorRow\.innerHTML=[^\n]+\r?\n const colors=colorRow\.querySelector\('\.guidance-color-options'\);/g, ` const colors=document.getElementById('hud-guide-swatches');
 colors.classList.add('guidance-color-options');colors.setAttribute('role','group');colors.setAttribute('aria-label','引导线预设颜色');`);
        contents = replace(contents, 'colors.append(custom);block.append(colorRow);', "document.getElementById('hud-guide-near-hex').before(custom);");
        contents = replace(contents, 'function syncColor(){custom.value=selectedColor;', 'const syncHex=bindHexColor(document.getElementById(\'hud-guide-near-hex\'),chooseColor);\n function syncColor(){syncHex(selectedColor);custom.value=selectedColor;');
        contents = replace(contents, 'custom.disabled=!ready;', "document.getElementById('hud-guide-near-hex').disabled=custom.disabled=!ready;");
        contents = replace(contents, 'return {sync(scene,ready,snapshot,world){', 'return {setGuideAppearance(enabled,color){input.checked=enabled;selectedColor=color;syncColor();},sync(scene,ready,snapshot,world){');
        contents = replace(contents, "Math.max(1,Math.floor((world.state?.laneCount||(world.state?.id==='09'?2:6))/2))", "(world.state?.laneCount||(world.state?.id==='09'?2:3))");
        contents = replace(contents, 'const info=roadLaneState(world),busy=', "const turnPreview=snapshot.status==='planned'&&snapshot.presetRightTurn&&world.hudPlayback?.basePose;\n  const info=roadLaneState(world,turnPreview?.carPosition),busy=");
        contents = replace(contents, 'block.hidden=!guidanceScenes.includes(scene);if(block.hidden)return;', "block.hidden=scene==='elevated'||!guidanceScenes.includes(scene);if(!guidanceScenes.includes(scene))return;");
        contents = replace(contents, 'export function roadLaneState(world){', 'export function roadLaneState(world,position=world.car.position){');
        contents = replace(contents, / const index=centers\.reduce[^\r\n]+\r?\n const distanceAvailable=[^\r\n]+\r?\n const ended=[^\r\n]+\r?\n const blocked=target=>\{\r?\n  if\(target<0[^\r\n]+\r?\n  const zone=[^\r\n]+/g, source=>source.replaceAll('world.car.position','position'));
      }
      if (args.path === path.join(adas, 'export-controls.js')) {
        contents = `import {supportsHudWebm} from '../hud/hud-video.mjs';\nimport {createSequenceFields} from '../hud/hud-png-sequence.mjs';\n${contents}`;
        contents = replace(contents, "['image','PNG 图片','场景图像','PNG'],", "['image','PNG 图片','场景图像','PNG'],['transparent','透明 PNG','车辆、道路标线和引导线','PNG'],");
        contents = replace(contents, "['kit','透视套件'", "['transparent-video','透明视频（WebM）',supportsHudWebm()?'保留透明背景和引导线渐变':'此浏览器暂不支持透明 WebM','WebM'],['png-sequence','透明 PNG 序列（AE）','逐帧透明 PNG · 可设置帧率和总帧数','ZIP'],['kit','透视套件'");
        contents = replace(contents, "if(format==='video'&&!video)input.disabled=true;", "if(format==='video'&&!video||format==='transparent-video'&&!supportsHudWebm())input.disabled=true;");
        contents = replace(contents, ' const video=videoFormat();', ' const video=videoFormat();\n const sequence=createSequenceFields();');
        contents = replace(contents, "if(input.checked){submit.textContent=", "if(input.checked){sequence.fields.hidden=format!=='png-sequence';submit.textContent=");
        contents = replace(contents, "const sized=format==='image'||format==='video'", "const sized=['image','transparent','video','transparent-video','png-sequence'].includes(format)");
        contents = replace(contents, 'dialog.append(header,size,choices,submit);', `const layer=document.createElement('label');
 layer.className='hud-value-row carpet-export';layer.hidden=true;
 layer.innerHTML='<span>导出图层</span><select id="carpet-export-layer"><option value="scene">当前画面</option><option value="both">光毯 + 到达图标</option><option value="beam">仅光毯</option><option value="icon">仅到达图标</option></select>';
 const syncLayer=()=>{layer.hidden=document.getElementById('carpet-marker').hidden||['camera','kit','depth'].includes(choices.querySelector('input:checked')?.value);};
 download.addEventListener('click',()=>{layer.querySelector('select').value='scene';syncLayer();});
 choices.addEventListener('change',syncLayer);
 dialog.append(header,size,layer,choices,sequence.fields,submit);`);
        contents = replace(contents, 'await close();onExport(format);', "const sequenceOptions=format==='png-sequence'?sequence.read():undefined;if(sequenceOptions===null)return;await close();onExport(format,sequenceOptions);");
      }
      if (args.path === path.join(adas, 'export-files.js')) {
        contents = replace(contents, 'export async function zipFiles(files){', 'export async function zipFiles(files,signal){');
        contents = replace(contents, ' for(const [name,content]of files){', ' for(const [name,content]of files){\n  signal?.throwIfAborted();');
        contents = replace(contents, 'localParts.push(local,data);', "localParts.push(local,typeof content==='string'?data:content);");
        contents = replace(contents, '  const local=new Uint8Array(30+filename.length)', "  if(offset+30+filename.length+data.length>0xffffffff)throw new Error('ZIP 超过容量上限，请减少帧数。');\n  const local=new Uint8Array(30+filename.length)");
        contents = replace(contents, ' const end=new Uint8Array(22)', " if(offset+centralSize+22>0xffffffff)throw new Error('ZIP 超过容量上限，请减少帧数。');\n const end=new Uint8Array(22)");
      }
      if (args.path === path.join(adas, 'scene-playback.js')) {
        contents = `import {createCarpetTrip} from '../hud/hud-carpet-trip.mjs';\nimport {applyRightPassFrame, canTurnAtJunction, createCrossroadsRightTurn, createPresetLaneChange, createPresetRightTurn, junctionDuration, presetLaneDuration, presetLaneDirection} from '../hud/hud-right-pass.mjs';\nimport {straightJunctionRoute} from '../hud/hud-start.mjs';\nimport {junctionStartAcceleration, planJunctionMotion, sampleJunctionMotion} from '../hud/hud-junction-motion.mjs';\nimport {createSignalJunctionTrip, sampleSignalCycle, sampleSignalJunction, signalJunctionLabel} from '../hud/hud-signal-junction.mjs';\n${contents}`;
        contents = replace(contents, 'junction:{distance:24,durationMs:sceneTripDurationMs}', 'junction:{distance:straightJunctionRoute.startZ-straightJunctionRoute.endZ,durationMs:straightJunctionRoute.durationMs}');
        contents = `import {departureWarningDuration,sampleDepartureWarning} from '../hud/hud-departure-warning.mjs';\n${contents}`;
        contents = replace(contents, 'sampleLanePath,junctionLaneEndZ', 'laneWidth,sampleLanePath');
        contents = replace(contents, "if(key==='junction'&&['05','08'].includes(world.state?.id))trip.distance=Math.max(0,Math.min(trip.distance,world.car.position.z-junctionLaneEndZ));", `if(key==='junction'){
    if(linked())trip=createCarpetTrip(world,base);
    else if(crossroadsMovement()==='right')trip=createCrossroadsRightTurn(world,base,junctionStartsFromRest());
    else {
     trip.distance=Math.max(0,base.carPosition.z-straightJunctionRoute.endZ);
     const signal=signalTrip();
     if(signal){
      world.traffic?.prepareSignalApproach();
      Object.assign(trip,{signalWait:signal,distance:signal.distanceMeters,durationMs:signal.durationMs});
     }else if(junctionStartsFromRest()){
      const launch=straightLaunch(base.carPosition.z);
      Object.assign(trip,{junctionLaunch:launch,durationMs:Math.ceil(launch.seconds*1000)});
     }
    }
   }`);
        contents = replace(contents, 'onChange=()=>{}}={})', "onChange=()=>{},initialPresetAnimation='lane-change'}={})");
        contents = replace(contents, 'const snapshot=()=>({scene,status,', `let presetAnimation=initialPresetAnimation==='right-turn'?'right-turn':'lane-change';
 const turnAvailable=()=>canTurnAtJunction(world);
 const wantsRightTurn=()=>presetAnimation==='right-turn'&&turnAvailable();
 const presetDirection=()=>world.hudSettings?.preset&&!world.state?.roadworks?presetLaneDirection(world,roadLaneState(world)):null;
 const linked=()=>world.hudSettings.preset==='carpet'&&world.hudSettings.route.arrive&&
  (world.state?.id==='03'||world.hudCarpetJunction&&world.junctionDimensions);
 const signalClock=performance.now();
 const signalCycleTime=()=>(performance.now()-signalClock)/1000;
 const hasJunction=()=>world.state?.id==='05'&&!!world.junctionDimensions;
 const junctionStartKey=()=>world.hudSignalJunction?'signalFromRest':world.hudCarpetJunction?'carpetFromRest':'crossroadsFromRest';
 const junctionStartsFromRest=()=>world.hudSettings?.junction[junctionStartKey()]===true;
 const straightLaunch=startZ=>planJunctionMotion(Math.max(0,startZ-straightJunctionRoute.endZ),14,junctionStartAcceleration,5);
 const signalTrip=()=>createSignalJunctionTrip(world,straightJunctionRoute.endZ,signalCycleTime(),junctionStartsFromRest());
 const signalFrame=(time=elapsedMs)=>trip?.signalWait?sampleSignalJunction(trip.signalWait,time):null;
 function signalTrafficAt(time){
  if(!world.hudSignalJunction||world.state?.id!=='05')return null;
  const frame=time!==undefined||status!=='finished'?signalFrame(time):null;
  return frame?{...frame,carZ:base.carPosition.z-frame.distance}:sampleSignalCycle(signalCycleTime());
 }
 const crossroadsMovement=()=>hasJunction()&&!world.hudSignalJunction
  ? world.state.junctionLane==='right'?'right':'straight' : null;
 const snapshot=()=>{const rightTurn=trip?!!trip.rightTurn&&!trip.rightTurn.existingCrossing:wantsRightTurn();
  const direction=trip?.hudRightPass?trip.laneChange?.direction:!trip&&!rightTurn?presetDirection():null;
  const signal=world.hudSignalJunction&&world.state?.id==='05'?(trip?.signalWait??signalTrip()):null;
  const signalJunction=signal?signalTrafficAt():null;
  const junctionMovement=crossroadsMovement();
  const junctionStartFromRest=hasJunction()?junctionStartsFromRest():null;
  const crossroadsDuration=!trip&&linked()?createCarpetTrip(world,{carPosition:world.car.position}).durationMs:!trip&&junctionMovement?(junctionMovement==='right'
   ?createCrossroadsRightTurn(world,{carPosition:world.car.position},junctionStartFromRest).durationMs
   :junctionStartFromRest?Math.ceil(straightLaunch(world.car.position.z).seconds*1000):sceneTrips.junction.durationMs):null;
  return {scene,status,departureWarning:!!trip?.departureWarning,presetDirection:direction,presetRightTurn:rightTurn,turnAvailable:turnAvailable(),presetAnimation,signalJunction,junctionMovement,junctionStartFromRest,carpetJunction:world.hudCarpetJunction,`);
        contents = replace(contents, 'durationMs:trip?.durationMs||sceneTripDurationMs', "durationMs:trip?.durationMs??signal?.durationMs??crossroadsDuration??(rightTurn?junctionDuration:direction?presetLaneDuration(direction):sceneTripDurationMs)");
        contents = replace(contents, 'toLane:trip.laneChange.toLane}:null});', 'toLane:trip.laneChange.toLane}:null};};');
        contents = replace(contents, 'function apply(){', 'function apply(){\n  world.hudDepartureFrame=null;\n  if(trip.hudRightPass){applyRightPassFrame(world,base,trip,elapsedMs);return;}');
        contents = replace(contents, '  if(world.roadGuidance)world.roadGuidance.time=elapsedMs/1000;', `  if(trip.departureWarning&&elapsedMs<trip.durationMs){
   world.hudDepartureFrame=sampleDepartureWarning(trip.departureWarning,elapsedMs);
   pose.carPosition.x+=world.hudDepartureFrame.offset;
  }
  if(world.roadGuidance)world.roadGuidance.time=elapsedMs/1000;`);
        contents = replace(contents, 'distance=trip.distance*ease;', 'distance=signalFrame()?.distance??(trip.junctionLaunch?sampleJunctionMotion(trip.junctionLaunch,elapsedMs/1000):trip.distance*ease);');
        contents = replace(contents, "world.roadGuidePath=null;if(world.roadGuidance)world.roadGuidance.time=0;", "world.roadGuidePath=null;world.hudDepartureFrame=null;if(world.roadGuidance)world.roadGuidance.time=0;\n  if(trip?.signalWait||trip?.arrival)elapsedMs=0;");
        contents = replace(contents, 'world.framing=origin.framing;if(render', 'world.framing=origin.framing;if(trip?.signalWait)world.traffic?.prepareSignalApproach();if(render');
        contents = replace(contents, '(trip.laneChange||trip.rampExit||trip.parkingExit)', '(trip.laneChange||trip.rampExit||trip.parkingExit||trip.rightTurn)');
        contents = replace(contents, ' function play(key){', ` function captureOrigin(key){
  scene=key;root=world.root;base=world.captureCamera();base.carQuaternion=world.car.quaternion.clone();origin=base;
 }
 function prepareRightTurnPreview(){
  if(status!=='idle'||!wantsRightTurn()||world.suspended)return false;
  captureOrigin('road');trip=createPresetRightTurn(world,base);status='planned';apply();notify();return true;
 }
 function planDepartureWarning(){
  const info=roadLaneState(world);
  if(info.scene!=='road'||world.state.roadworks||!planDirection(0))return false;
  const side=info.index<info.centers.length-1?1:-1;
  const lineX=info.centers[info.index]+side*laneWidth/2;
  const clearance=Math.max(0,Math.abs(lineX-base.carPosition.x)-1.1);
  trip.departureWarning={lineX,clearance,offset:side*(clearance+.13)};
  trip.durationMs=departureWarningDuration;
  apply();notify();return true;
 }
 function play(key){`);
        contents = replace(contents, 'scene=key;trip={...sceneTrips[key]};root=world.root;base=world.captureCamera();base.carQuaternion=world.car.quaternion.clone();origin=base;', 'captureOrigin(key);trip={...sceneTrips[key]};');
        contents = replace(contents, /trip=\{\.\.\.sceneTrips\[key\]\};\r?\n   \/\//g, `trip={...sceneTrips[key]};
   if(key==='elevated'&&linked())trip=createCarpetTrip(world,base);
   else if(key==='road'&&wantsRightTurn())trip=createPresetRightTurn(world,base);
   else {
    const direction=presetDirection();
    if(direction)trip=createPresetLaneChange(base,roadLaneState(world),direction,world.hudSettings.preset==='carpet');
   }
   //`);
        contents = replace(contents, 'if(trip.parking)apply();notify();frame=', 'if(trip.parking||trip.hudRightPass||trip.signalWait||trip.junctionLaunch)apply();notify();frame=');
        contents = replace(contents, 'initScenePlaybackControls({onToggle,onReset,onParkingExit})', 'initScenePlaybackControls({onToggle,onReset,onParkingExit,onAnimationChange,onJunctionMovement,onJunctionStartChange})');
        contents = replace(contents, " document.querySelector('.vehicle-entry').before(block);", ` const animationChoices=document.createElement('div');
 animationChoices.className='scene-motion-buttons hud-animation-choices';
 animationChoices.setAttribute('role','group');animationChoices.setAttribute('aria-label','ADAS 动画');
 animationChoices.innerHTML='<button type="button" data-hud-animation="lane-change" aria-pressed="true">向右变道</button><button type="button" data-hud-animation="right-turn" aria-pressed="false">路口右转</button>';
 animationChoices.hidden=true;block.prepend(animationChoices);
 const junctionChoices=document.createElement('div');
 junctionChoices.className='scene-motion-buttons hud-animation-choices';
 junctionChoices.setAttribute('role','group');junctionChoices.setAttribute('aria-label','十字路口行驶方向');
 junctionChoices.innerHTML='<button type="button" data-hud-junction-movement="straight" aria-pressed="true">直行</button><button type="button" data-hud-junction-movement="right" aria-pressed="false">右转</button>';
 junctionChoices.hidden=true;block.prepend(junctionChoices);
 const junctionButtons=[...junctionChoices.querySelectorAll('button')];
 for(const button of junctionButtons)button.addEventListener('click',()=>onJunctionMovement(button.dataset.hudJunctionMovement));
 const junctionStart=document.getElementById('hud-junction-start-from-rest');
 junctionStart.addEventListener('change',()=>onJunctionStartChange(junctionStart.checked));
 const note=document.createElement('p');note.id='hud-lane-demo-note';note.className='hud-control-note';note.hidden=true;block.append(note);
 const signalStatus=document.createElement('p');
 signalStatus.id='hud-signal-status';signalStatus.className='hud-signal-status';signalStatus.hidden=true;
 signalStatus.setAttribute('role','status');block.querySelector('.scene-motion-heading').after(signalStatus);
 function syncSignal(signal){
  signalStatus.hidden=!signal;
  if(!signal)return;
  const text=signalJunctionLabel(signal);
  if(signalStatus.textContent!==text)signalStatus.textContent=text;
 }
 const animationButtons=[...animationChoices.querySelectorAll('button')];
 for(const button of animationButtons)button.addEventListener('click',()=>onAnimationChange(button.dataset.hudAnimation));
 document.querySelector('.vehicle-entry').before(block);`);
        contents = replace(contents, "block.hidden=scene==='junction'||!sceneTrips[scene]", 'block.hidden=!sceneTrips[scene]');
        contents = replace(contents, 'return {sync(scene,ready,state){', 'return {syncSignal,sync(scene,ready,state){');
        contents = replace(contents, "heading.textContent=parking?'自动泊车动画':'场景动画';", `heading.textContent=parking?'自动泊车动画':scene==='junction'?(state.signalJunction?'等红绿灯演示':state.junctionMovement==='right'?'右转演示':'直行演示'):state.departureWarning?'车辆压线预警':state.presetRightTurn?'路口右转演示':state.presetDirection==='left'?'左变道演示':state.presetDirection==='right'?'右变道演示':scene==='elevated'?'直行演示':'场景动画';
  syncSignal(state.signalJunction);
  junctionStart.closest('.switches').hidden=scene!=='junction'||state.junctionStartFromRest===null;
  junctionStart.checked=state.junctionStartFromRest===true;
  junctionStart.disabled=!ready||status==='playing';
  animationChoices.hidden=scene!=='road'||!state.turnAvailable;
  junctionChoices.hidden=scene!=='junction'||!state.junctionMovement||state.carpetJunction;
  for(const button of junctionButtons){
   button.disabled=!ready;
   button.setAttribute('aria-pressed',String(button.dataset.hudJunctionMovement===state.junctionMovement));
  }
  for(const button of animationButtons){
   button.disabled=!ready;
   button.setAttribute('aria-pressed',String(button.dataset.hudAnimation===state.presetAnimation));
  }`);
        contents = replace(contents, 'seek,snapshot,setLoop(enabled){loop=enabled;},get active()', `seek,snapshot,setLoop(enabled){loop=enabled;},planDepartureWarning,prepareRightTurnPreview,get signalFrame(){return signalFrame();},signalTrafficAt,setJunctionStartFromRest(enabled){
  if(!hasJunction()||status==='playing'||junctionStartsFromRest()===enabled)return false;
  world.hudSettings.junction[junctionStartKey()]=enabled;reset({render:false});return true;
 },get presetAnimation(){return presetAnimation;},restoreModuleAnimation(animation){presetAnimation=animation==='right-turn'?'right-turn':'lane-change';},setPresetAnimation(animation){
  if(!turnAvailable()||presetAnimation===animation&&trip?.laneChange?.direction!=='straight'||!['lane-change','right-turn'].includes(animation))return false;
  presetAnimation=animation;reset({render:false});return true;
 },get status(){return status;},get basePose(){return base;},get active()`);
      }
      if (args.path === path.join(adas, 'traffic-flow.js')) {
        contents = `import {bindHudRangeNumber} from '../hud/hud-range.mjs';\n${contents}`;
        contents = replace(contents, 'createTrafficSimulation,trafficScenes,trafficLimits', 'createTrafficSimulation,trafficScenes,trafficLimits,trafficDefaults');
        contents = replace(contents, ' function values(config){', ` const syncNumbers={};
 function values(config){`);
        contents = replace(contents, 'range.value=config[key];number.value=config[key];', 'range.value=config[key];syncNumbers[key]();');
        contents = replace(contents, "block.querySelector(`#traffic-${key}-value`).addEventListener('change',event=>{const value=event.target.value;if(value===''){values(settings());return;}onChange({[key]:Number(value)});});", `syncNumbers[key]=bindHudRangeNumber(block.querySelector(\`#traffic-\${key}\`),{
   number:block.querySelector(\`#traffic-\${key}-value\`),fallback:trafficDefaults[key]
  });`);
        contents = replace(contents, 'const range=block.querySelector(`#traffic-${key}`),number=block.querySelector(`#traffic-${key}-value`);', 'const range=block.querySelector(`#traffic-${key}`);');
      }
      if (args.path === path.join(adas, 'vehicle-selector.js')) {
        contents = replace(contents, "'vehicle-previews/", "'../adas/vehicle-previews/");
        contents = `import {bindHexColor} from '../hud/hud-hex.mjs';\n${contents}`;
        contents = `import {bindHudRangeNumber} from '../hud/hud-range.mjs';\n${contents}`;
        contents = replace(contents, 'settingControls.push(brightness);', 'settingControls.push(brightness);\n const syncBrightness=bindHudRangeNumber(brightness,{output:brightnessValue,fallback:defaultVehicleSettings.intensity});');
        contents = replace(contents, "brightnessValue.textContent=appearance.intensity+'%';", 'syncBrightness();');
        contents = replace(contents, "const customRow=element('label','vehicle-custom-paint'),customLabel=element('span','','自定义颜色')", "const colorSetting=element('div','hud-color-setting'),customRow=element('div','hud-color-field'),customLabel=element('label','','自定义颜色')");
        contents = replace(contents, "colorValue=element('span','vehicle-color-value');", "colorValue=element('input','vehicle-color-value hud-hex');colorValue.type='text';colorValue.maxLength=7;colorValue.spellcheck=false;colorValue.placeholder='#FFFFFF';colorValue.setAttribute('aria-label','车漆颜色 HEX');const syncPaintHex=bindHexColor(colorValue,value=>changeSetting('paint',value));");
        contents = replace(contents, 'customRow.append(customLabel,colorValue,color);paint.append(customRow);', `colorValue.id='vehicle-paint-hex';customLabel.htmlFor=colorValue.id;
 const paintInputs=element('div','hud-color-inputs');color.classList.add('guidance-custom-color');
 paintInputs.append(color,colorValue);customRow.append(customLabel,paintInputs);colorSetting.append(customRow);paint.append(colorSetting);`);
        contents = replace(contents, 'colorInputs.push(color);', 'colorInputs.push(color,colorValue);');
        contents = replace(contents, ' const paintHint=', ` const opacityRow=element('label','traffic-field'),opacityLabel=element('span','','不透明度'),opacity=element('input',''),opacityValue=element('output','');
 opacity.type='range';opacity.id='vehicle-paint-opacity';opacity.min='0';opacity.max='100';
 opacity.setAttribute('aria-label','车漆不透明度');opacityValue.htmlFor=opacity.id;
 opacity.addEventListener('input',()=>changeSetting('paintOpacity',opacity.valueAsNumber));
 opacityRow.append(opacityLabel,opacityValue,opacity);colorSetting.append(opacityRow);
 const syncOpacity=bindHudRangeNumber(opacity,{output:opacityValue,fallback:defaultVehicleSettings.paintOpacity});
 const paintHint=`);
        contents = replace(contents, 'const supported=canCustomize();paintHint.hidden=supported;', `const supported=canCustomize();paintHint.hidden=supported;
  opacity.disabled=switching||!ready||!supported;
  opacity.value=appearance.paintOpacity;syncOpacity();opacity.setAttribute('aria-valuetext',appearance.paintOpacity+'%');
  opacity.style.setProperty('--range-fill',appearance.paintOpacity+'%');`);
        contents = replace(contents, "colorValue.textContent=appearance.paint==='original'?'原厂':appearance.paint.toUpperCase();", "syncPaintHex(appearance.paint==='original'?'#edf0f4':appearance.paint);");
      }
      if (args.path === path.join(adas, 'vehicle-settings.js')) {
        contents = `import {normalizeOpacity} from '../hud/hud-hex.mjs';\n${contents}`;
        contents = replace(contents, "{paint:'original',material:", "{paint:'original',paintOpacity:100,material:");
        contents = replace(contents, 'return {paint:/', 'return {paintOpacity:normalizeOpacity(value.paintOpacity),paint:/');
        contents = replace(contents, "paint:query.get('paint'),", "paint:query.get('paint'),paintOpacity:query.get('paintOpacity'),");
        contents = replace(contents, "['paint','paint'],", "['paint','paint'],['paintOpacity','paintOpacity'],");
      }
      if (args.path === path.join(adas, 'vehicle-appearance.js')) {
        contents = replace(contents, "settings.paint==='original'&&settings.material==='original'", "settings.paint==='original'&&settings.material==='original'&&settings.paintOpacity===100");
        contents = replace(contents, '  const hadClearcoat=', `  const alpha=settings.paintOpacity/100;
  const transparent=original.transparent||alpha<1;
  if(material.transparent!==transparent)material.needsUpdate=true;
  material.transparent=transparent;
  material.depthWrite=original.depthWrite&&alpha===1;
  material.opacity=original.opacity*alpha;
  material.visible=original.visible&&alpha>0;
  const hadClearcoat=`);
      }
      contents = contents.replaceAll("'../hud/", `'../${path.basename(hud)}/`);
      return {contents, loader: 'js', resolveDir: path.dirname(args.path)};
    });
  }}]
});

const bundlePath = path.join(hud, 'hud-scene.bundle.mjs');
const bundle = (await readFile(bundlePath, 'utf8')).replace(/[\t ]+$/gm, '');
const version = createHash('sha256').update(bundle).digest('hex').slice(0, 12);
const startupVersion = replace(startup, /\.\/app\.bundle\.js[^']*/g, `./hud-scene.bundle.mjs?v=${version}`);
html = replace(html, 'src="./hud-startup.js"', `src="./hud-startup.js?v=${version}"`);
const cssVersion = createHash('sha256').update(await readFile(path.join(hud, 'hud.css'))).digest('hex').slice(0, 12);
html = replace(html, 'href="./hud.css"', `href="./hud.css?v=${cssVersion}"`);
await Promise.all([
  writeFile(bundlePath, bundle),
  writeFile(path.join(hud, 'index.html'), html.replace('<!doctype html>', '<!doctype html>\n<!-- Generated from the ADAS page by scripts/build-hud-preview.mjs. -->')),
  writeFile(path.join(hud, 'hud-startup.js'), startupVersion)
]);

console.log('Built the HUD page and renderer from the shared ADAS controls');
