import {withHudLayers} from '../docs/adas-hud/hud-layers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createProject,validateProject,applyPreset,applyProjectionStyle,projectionStyles,presets,sizes,boardGeometry} from '../docs/adas-hud/model.mjs';
import {researchSources,projectionReferences} from '../docs/adas-hud/references.mjs';
import {renderSVG} from '../docs/adas-hud/render.mjs';
import {roadProjection,projectRoadPoint,driverCamera} from '../docs/adas-hud/projection.mjs';
import {arrowVolume} from '../docs/adas-hud/arrow-volume.mjs';
import {hudIcon,iconNames} from '../docs/adas-hud/icons.mjs';
import {arrivalDuration, arrivalStages, sampleArrival} from '../docs/adas-hud/arrival-motion.mjs';
import {svgSideWalls} from '../docs/adas-hud/arrival-svg-depth.mjs';
import {collectHudProject, hudProjectPage, parseHudProject, restoreHudProject} from '../docs/adas-hud/hud-project.mjs';
import {planSignalJunction, sampleSignalCycle, sampleSignalJunction, signalGuideRange} from '../docs/adas-hud/hud-signal-junction.mjs';
import {carpetApproach, carpetLaneGuide, carpetTurnStart, carpetTurnDuration} from '../docs/adas-hud/hud-carpet-lane.mjs';
import {junctionStartAcceleration, planJunctionMotion, sampleJunctionMotion} from '../docs/adas-hud/hud-junction-motion.mjs';
import {crossroadsRightTurn, junctionPaintWidth, roadEdgeInset, rightTurnGuideWidth, sampleRightTurnArc} from '../docs/adas-hud/hud-right-turn-geometry.mjs';
import {createTrafficSimulation, trafficVehicleLength} from '../docs/adas/traffic-simulation.js';
import {hudModuleKey, readHudModuleSettings, saveHudLastSettings} from '../docs/adas-hud/hud-storage.mjs';

test('resetting one HUD scene keeps legacy and saved settings for the other scenes', t => {
  const storage = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:{
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  }});
  t.after(() => original ? Object.defineProperty(globalThis, 'localStorage', original) : delete globalThis.localStorage);
  storage.set('hud:sr-theme', 'dark');
  storage.set('hud:last-settings-v1', JSON.stringify({query:'scene=02&lanes=4', controls:{
    follow:true, starts:{elevated:{distance:12,lane:1}}
  }}));
  assert.equal(readHudModuleSettings('elevated').controls.starts.elevated.distance, 12);
  saveHudLastSettings('scene=03', {beamOnly:true});
  saveHudLastSettings('scene=05&signal=1', {junction:{signalFromRest:true}});
  saveHudLastSettings('scene=03', {beamOnly:false});
  assert.equal(readHudModuleSettings('elevated').controls.beamOnly, false);
  assert.equal(readHudModuleSettings('road').controls.follow, true);
  assert.equal(readHudModuleSettings('signal').controls.junction.signalFromRest, true);
  assert.equal(hudModuleKey('scene=05'), 'junction');
  assert.equal(storage.get('hud:sr-theme'), 'dark');
});

test('the right-turn road edge stays outside the guide even with wide paint', () => {
  const laneWidth = 3.7;
  const turn = crossroadsRightTurn(-40, laneWidth * 6, laneWidth);
  const offset = laneWidth / 2 - roadEdgeInset;
  const start = sampleRightTurnArc(turn, 0, offset);
  const end = sampleRightTurnArc(turn, Math.PI / 2, offset);
  assert.ok(Math.abs(start[0] - (turn.width / 2 - roadEdgeInset)) < 1e-9);
  assert.ok(Math.abs(end[1] - (turn.centerZ + turn.width / 2 - roadEdgeInset)) < 1e-9);
  for (const scale of [.25, 1, 3]) {
    const guideHalfWidth = rightTurnGuideWidth(3.6, laneWidth, scale) / 2;
    for (let i = 0; i <= 32; i++) {
      const angle = i * Math.PI / 64;
      const [markX, markZ] = sampleRightTurnArc(turn, angle, offset);
      const [guideX, guideZ] = sampleRightTurnArc(turn, angle, guideHalfWidth);
      assert.ok(Math.hypot(markX - guideX, markZ - guideZ) - junctionPaintWidth * scale / 2 >= .159);
    }
  }
});

test('signal cycles before playback and keeps its phase until the ego car begins to brake', () => {
  assert.deepEqual([0, 2, 7.99, 8, 10].map(time => sampleSignalCycle(time).lamp),
    ['red', 'green', 'green', 'red', 'green']);
  const plan = planSignalJunction(65, -22.55, 4.85, -75, 7);
  assert.equal(sampleSignalJunction(plan, 0).lamp, 'green');
  assert.equal(sampleSignalJunction(plan, 1000).lamp, 'red');
  const approach = sampleSignalJunction(plan, 3000);
  assert.equal(approach.phase, 'approach');
  assert.equal(approach.lamp, 'green');
  const braking = sampleSignalJunction(plan, plan.approach.brakeAt * 1000 + 1);
  assert.equal(braking.phase, 'braking');
  assert.equal(braking.lamp, 'red');
});

test('signal junction stops before the line for the full red interval and then clears the crossing', () => {
  const startZ = 65;
  const lineZ = -22.55;
  const length = 4.85;
  const plan = planSignalJunction(startZ, lineZ, length, -75);
  assert.equal(sampleSignalJunction(plan, 0).lamp, 'red');
  const braking = sampleSignalJunction(plan, plan.stopSeconds * 1000 - 500);
  assert.equal(braking.phase, 'braking');
  assert.ok(braking.distance < plan.approachDistance);
  assert.ok(Math.abs(plan.greenSeconds - plan.stopSeconds - 3) < 1e-8);
  const stopped = sampleSignalJunction(plan, (plan.stopSeconds + 1) * 1000);
  const beforeGreen = sampleSignalJunction(plan, plan.greenSeconds * 1000 - 1);
  assert.equal(stopped.phase, 'waiting');
  assert.equal(stopped.distance, beforeGreen.distance);
  assert.ok(Math.abs(startZ - stopped.distance - length / 2 - lineZ - .75) < 1e-8);
  const extend = sampleSignalJunction(plan, (plan.greenSeconds + .4) * 1000);
  assert.equal(extend.phase, 'extending');
  assert.equal(extend.lamp, 'green');
  assert.equal(extend.distance, stopped.distance);
  const depart = sampleSignalJunction(plan, (plan.departSeconds + .1) * 1000);
  assert.equal(depart.lamp, 'green');
  assert.ok(depart.distance > stopped.distance);
  assert.ok(Math.abs(startZ - sampleSignalJunction(plan, plan.durationMs).distance + 75) < 1e-8);
});

test('optional stationary start accelerates into the signal approach and preserves the red stop', () => {
  const rolling = planSignalJunction(65, -22.55, 4.85, -75);
  const fromRest = planSignalJunction(65, -22.55, 4.85, -75, 0, true);
  assert.equal(sampleSignalJunction(fromRest, 0).distance, 0);
  assert.equal(sampleSignalJunction(fromRest, 500).distance, junctionStartAcceleration / 8);
  assert.equal(sampleSignalJunction(rolling, 500).distance, 7);
  assert.ok(fromRest.stopSeconds > rolling.stopSeconds);
  const waiting = sampleSignalJunction(fromRest, (fromRest.stopSeconds + 1) * 1000);
  assert.equal(waiting.phase, 'waiting');
  assert.equal(waiting.distance, rolling.approachDistance);
  assert.equal(sampleSignalJunction(fromRest, fromRest.durationMs).distance, 140);
});

test('stationary launch accelerates and brakes over the requested distance', () => {
  const straight = planJunctionMotion(140, 14, junctionStartAcceleration, 5);
  assert.equal(sampleJunctionMotion(straight, .5), junctionStartAcceleration / 8);
  assert.equal(sampleJunctionMotion(straight, straight.seconds), 140);
  const short = planJunctionMotion(4, 14, junctionStartAcceleration, 5);
  assert.ok(short.speed < 14);
  assert.ok(Math.abs(short.accelerationSeconds - short.brakeAt) < 1e-8);
  assert.ok(Math.abs(sampleJunctionMotion(short, short.brakeAt) - 2.5) < 1e-8);
  assert.equal(sampleJunctionMotion(short, short.seconds + 1), 4);
});

test('signal junction guidance pins to the line, fades at the stop, then extends before departure', () => {
  const startZ = 65, stopLineZ = -22.55;
  const plan = planSignalJunction(startZ, stopLineZ, 4.85, -75);
  function frameAt(seconds) {
    const frame = sampleSignalJunction(plan, seconds * 1000);
    const carZ = startZ - frame.distance;
    return {
      carZ,
      ...signalGuideRange({carZ, stopLineZ, bodyStart: 1.94, near: 2.44, far: 33.94}, frame)
    };
  }
  assert.equal(frameAt(0).far, 33.94);
  for (const beforeStop of [1.5, .8, .2]) {
    const approach = frameAt(plan.stopSeconds - beforeStop);
    assert.ok(Math.abs(approach.carZ - approach.far - stopLineZ) < 1e-8);
  }
  assert.ok(frameAt(plan.stopSeconds - .2).opacity < 1);
  const waiting = frameAt(plan.stopSeconds + .2);
  assert.equal(waiting.opacity, 0);
  assert.equal(waiting.far, waiting.near);
  const early = frameAt(plan.greenSeconds + .15);
  const late = frameAt(plan.departSeconds - .15);
  assert.equal(early.carZ, waiting.carZ);
  assert.equal(late.carZ, waiting.carZ);
  assert.ok(early.near < 2.1 && early.far > early.near);
  assert.ok(late.far > early.far);
  const depart = frameAt(plan.departSeconds + .1);
  assert.equal(depart.far, 33.94);
  assert.ok(depart.carZ < waiting.carZ);
});

test('junction traffic queues behind the stop line and releases without stopping oncoming traffic', () => {
  const simulation = createTrafficSimulation({settings:{density:0,speed:60,gap:8,variation:0,overtake:100}});
  const stopLine = -22.55;
  const red = {
    centers:[1.85,-1.85],directions:[-1,1],minZ:-110,maxZ:120,
    signalStopZ:stopLine,ego:{x:5.55,z:40,length:4.85}
  };
  const setup = (id,lane,z,yaw) => ({
    id,lane,x:red.centers[lane],z,yaw,speed:12,bias:0,change:null,cooldown:0
  });
  simulation.restore({
    cars:[setup(1,0,7,0),setup(2,0,25,0),setup(3,1,-64,Math.PI),setup(4,0,stopLine+2.1,0)],
    time:0,changes:0,serial:1,nextId:5
  });
  for (let frame=0;frame<30;frame++) simulation.step(1/30,red);
  assert.ok(simulation.cars.find(car=>car.id===4).z<stopLine-8);
  for (let frame=30;frame<210;frame++) simulation.step(1/30,red);
  const [lead,follower,opposite]=simulation.cars;
  assert.ok(Math.abs(lead.z - trafficVehicleLength/2 - stopLine - .75) < .08);
  assert.equal(lead.speed,0);
  assert.ok(follower.z-lead.z>=trafficVehicleLength+8-1e-7);
  assert.ok(opposite.z>stopLine+20);
  assert.ok(opposite.speed>10);
  assert.equal(opposite.yaw,Math.PI);
  assert.equal(simulation.snapshot().changes,0);
  const queuedZ=lead.z;
  for (let frame=0;frame<70;frame++) simulation.step(1/30,{...red,signalStopZ:null});
  assert.ok(lead.z<queuedZ-4);
  assert.ok(follower.speed>0);
});

test('signal traffic reserves the ego approach at setup and clears only that lane on replay', () => {
  let seed = 42;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const simulation = createTrafficSimulation({settings:{density:100,speed:60,gap:8,variation:0,overtake:100},random});
  const context = {centers:[1.85,5.55,-1.85],directions:[-1,-1,1],minZ:-110,maxZ:130,
    crossing:{near:-22.55,far:-49},signal:true,ego:{x:1.85,z:65,length:4.85}};
  const inApproach = car => car.z >= context.crossing.near && car.z < context.ego.z;
  const egoLane = car => car.lane === 0 || car.change?.to === 0;
  simulation.reset(context);
  assert.ok(simulation.cars.some(car => car.lane === 1 && inApproach(car)));
  assert.ok(simulation.cars.some(car => car.lane === 2));
  assert.ok(simulation.cars.some(car => car.lane === 0 && car.z > context.ego.z));
  for (let i = 0; i < 480; i++) simulation.step(1 / 30, context);
  assert.ok(!simulation.cars.some(car => egoLane(car) && inApproach(car)));

  const afterCrossing = {...context,ego:{...context.ego,z:-75}};
  for (let i = 0; i < 240; i++) simulation.step(1 / 30, afterCrossing);
  assert.ok(simulation.cars.some(car => egoLane(car) && inApproach(car)));
  const otherIds = simulation.cars.filter(car => !(egoLane(car) && inApproach(car))).map(car => car.id);
  simulation.updateContext(context);
  assert.ok(simulation.clearEgoApproach());
  assert.deepEqual(simulation.cars.map(car => car.id), otherIds);
  assert.equal(simulation.clearEgoApproach(), false);
});

test('global HUD projects bundle the module settings and restore only HUD preference keys', () => {
  const svg = {name:'custom.svg',source:'<svg/>'};
  const source = new Map([
    ['last-settings-v1', JSON.stringify({query:'scene=05&carpet=1&model=y&projection=unsafe',controls:{guide:{width:2}}})],
    ['module-settings-v1', JSON.stringify({modules:{road:{query:'scene=02&guideColor=33cc88'},elevated:{query:'scene=03&guideColor=ff2211'}}})],
    ['lane-format-curve-v1', '21:9'],
    ['ar-arrow-guide-flash-v1', 'false'],
    ['arrival-icon-svg-v1', JSON.stringify(svg)],
    ['unrelated-data', 'private']
  ]);
  const project = parseHudProject(JSON.stringify(collectHudProject({getItem:key=>source.get(key)}, hudProjectPage('/adas-hud/ar-arrow.html', '?scene=left'))));
  assert.equal(project.page, 'left');
  assert.equal(project.settings['last-settings-v1'].query, 'scene=05&carpet=1&model=y');
  assert.equal(project.settings['module-settings-v1'].modules.elevated.query, 'scene=03&guideColor=ff2211');
  assert.deepEqual(project.settings['arrival-icon-svg-v1'], svg);
  assert.equal(project.settings['ar-arrow-guide-flash-v1'], false);
  assert.equal(Object.hasOwn(project.settings, 'unrelated-data'), false);
  const target = new Map([['sr-theme','light'],['unrelated-data','keep']]);
  const storage = {getItem:key=>target.get(key)??null,setItem:(key,value)=>target.set(key,value),removeItem:key=>target.delete(key)};
  restoreHudProject(storage, project);
  assert.equal(target.get('lane-format-curve-v1'), '21:9');
  assert.equal(target.get('sr-theme'), undefined);
  assert.equal(target.get('unrelated-data'), 'keep');
  assert.throws(() => parseHudProject(JSON.stringify({...project,page:'https://example.org/'})), /模块/);
});

test('a failed global HUD project write rolls back the settings already applied', () => {
  const target = new Map([['preview-controls','{"follow":true}'],['sr-traffic','{"speed":40}']]);
  const storage = {
    getItem:key=>target.get(key)??null,
    setItem(key,value) {
      if (key==='sr-traffic') throw Error('Storage full');
      target.set(key,value);
    },
    removeItem:key=>target.delete(key)
  };
  assert.throws(() => restoreHudProject(storage, {settings:{'preview-controls':{follow:false},'sr-traffic':{speed:90}}}), /Storage full/);
  assert.deepEqual([...target.values()], ['{"follow":true}','{"speed":40}']);
});

test('the project export uses the SVG currently shown in the arrival module', () => {
  const stored = {name:'old.svg',source:'<svg/>'};
  const current = {name:'new.svg',source:'<svg viewBox="0 0 1 1"/>'};
  const storage = {getItem:key=>key==='arrival-icon-svg-v1' ? JSON.stringify(stored) : null};
  const key = 'arrival-icon-svg-v1';
  assert.deepEqual(collectHudProject(storage,'arrival',{[key]:current}).settings[key],current);
  assert.equal(Object.hasOwn(collectHudProject(storage,'arrival',{[key]:null}).settings,key),false);
});

test('the global project importer can restore older arrival presets along with other modules', () => {
  const preset = {
    type: 'ar-hud-arrival-preset', version: 1,
    aspect: '21:9',
    view: {yaw: -8, pitch: 13, distance: 8.5, fov: 36, ahead: 12},
    appearance: {color: '#ce4433', glowColor: '#3355aa', size: 135, rotation: 25, side: 'left',
      showRoad: false, flash: false, jump: true, originalColor: true},
    svg: {name: '到达.svg', source: '<svg xmlns="http://www.w3.org/2000/svg"><circle r="12"/></svg>'}
  };
  const settings = parseHudProject(JSON.stringify(preset), () => ({'lane-line-width-v1':'125'})).settings;
  assert.deepEqual(settings['arrival-icon-svg-v1'], preset.svg);
  assert.equal(settings['arrival-icon-v2'].aspect, preset.aspect);
  assert.equal(settings['lane-line-width-v1'], '125');
});

test('SVG thickness adds walls only at the silhouette and inside transparent holes', () => {
  const width = 5, height = 5;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (x === 0 || x === width - 1 || y === 0 || y === height - 1) data.set([0,255,0,255], (y * width + x) * 4);
  }
  const {positions, colors} = svgSideWalls({data,width,height}, 2, 1);
  const vertices = Array.from({length:positions.length / 3},(_,i)=>positions.slice(i*3,i*3+3));
  assert.ok(vertices.some(([x,y])=>Math.abs(x)>.95&&Math.abs(y)<.2));
  assert.ok(vertices.some(([x,y])=>Math.abs(x)>.5&&Math.abs(x)<.72&&Math.abs(y)<.2));
  assert.ok(vertices.every(([x,y,z])=>Math.abs(x)<=1&&Math.abs(y)<=.5&&Math.abs(z)===.5));
  assert.equal(colors.length, positions.length);
  assert.ok(colors.every((value,index)=>value===Number(index % 3===1)));
});

test('arrival marker animates from the start until arrival, then holds the confirmed position', () => {
  const [approach, nearby, arrived] = arrivalStages;
  assert.equal(sampleArrival(-100).stage, approach);
  assert.ok(sampleArrival(0).pulse > 0);
  assert.equal(sampleArrival(300).stage, approach);
  assert.ok(sampleArrival(300).pulse > 0);
  assert.ok(sampleArrival(300).bounce > 0);
  const beforeNearby = sampleArrival(nearby.start - 1);
  const atNearby = sampleArrival(nearby.start);
  assert.ok(Math.abs(beforeNearby.pulse - atNearby.pulse) < .01);
  assert.ok(Math.abs(beforeNearby.bounce - atNearby.bounce) < .01);
  assert.equal(sampleArrival(nearby.start).stage, nearby);
  assert.ok(sampleArrival(nearby.preview).pulse > .8);
  assert.ok(sampleArrival(nearby.preview).bounce > .4);
  assert.equal(sampleArrival(nearby.preview, true).pulse, 0);
  assert.equal(sampleArrival(nearby.preview, true).bounce, 0);
  assert.equal(sampleArrival(nearby.preview, false, {flash: false}).pulse, 0);
  assert.ok(sampleArrival(nearby.preview, false, {flash: false}).bounce > 0);
  assert.equal(sampleArrival(nearby.preview, false, {jump: false}).bounce, 0);
  assert.ok(sampleArrival(nearby.preview, false, {jump: false}).pulse > 0);
  assert.equal(sampleArrival(arrived.start).stage, arrived);
  assert.equal(sampleArrival(arrived.start).pulse, 0);
  assert.equal(sampleArrival(arrived.start).bounce, 0);
  assert.equal(sampleArrival(arrived.start, true).confirmation, 1);
  assert.equal(sampleArrival(arrived.preview).confirmation, 1);
  assert.ok(sampleArrival(nearby.preview).travel < sampleArrival(arrived.start).travel);
  assert.equal(sampleArrival(arrived.start).travel, sampleArrival(arrivalDuration).travel);
  assert.deepEqual(sampleArrival(arrivalDuration + 100), sampleArrival(arrivalDuration));
});

test('all HUD presets and resolutions roundtrip as validated projects',()=>{
  for(const preset of Object.keys(presets))for(const size of Object.keys(sizes)){
    const p=createProject(preset);p.size=size;assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);
    const g=boardGeometry(p);assert.ok(g.scale>0);assert.ok(g.x>=0&&g.y>=0);
    const svg=renderSVG(p);assert.ok(svg.includes(`viewBox="0 0 ${g.width} ${g.height}"`));assert.ok(!svg.includes('undefined'));assert.ok(!svg.includes('NaN'));
  }
});
test('preset changes retain driving data and isolate mutable layer positions',()=>{
  const p=createProject();p.speed=120;p.road='自定义道路';const before=structuredClone(p.positions);const next=applyPreset(p,'sport');assert.equal(next.speed,120);assert.equal(next.road,'自定义道路');next.positions.speed[0]=400;assert.equal(presets.sport.positions.speed[0],960);assert.deepEqual(p.positions,before);
});
test('imports reject malformed enums, numeric types, positions and excessive road names',()=>{
  for(const change of [p=>p.version=2,p=>p.background='remote',p=>p.speed='86',p=>p.speed=Infinity,p=>p.size='8000x8000',p=>p.scale=0,p=>p.layers.speed='true',p=>p.positions.speed=[{},200],p=>p.positions.speed=[10,NaN],p=>p.road='x'.repeat(41)]){const p=createProject();change(p);assert.throws(()=>validateProject(p));}
  assert.throws(()=>validateProject(null));
});
test('transparent output omits the road, checkerboard and editing helpers, preserves enabled layers',()=>{
  const p=createProject();p.layers.assist=false;const svg=renderSVG(p,{transparent:true});assert.ok(!svg.includes('id="sky"'));assert.ok(!svg.includes('layer-hit'));assert.ok(!svg.includes('checker'));assert.ok(!svg.includes('data-layer="assist"'));assert.ok(svg.includes('data-layer="speed"'));assert.ok(!renderSVG(p).includes('id="sky"'));
});
test('AR projection follows the driver camera and is invariant under road elevation',()=>{
  const city=createProject(),highway={...city,scene:'highway'},a=roadProjection(city),b=roadProjection(highway);
  assert.deepEqual(a,b);assert.ok(a.left[0][0]<a.left.at(-1)[0]);assert.ok(a.left[0][1]>a.left.at(-1)[1]);assert.ok(a.box.width>0&&a.box.height>0);
  const c=driverCamera(city);assert.equal(projectRoadPoint(city,[c.x,0,-10])[0],960);
  const shifted=roadProjection(city,{leadZ:-42,phase:.5});assert.ok(shifted.box.width<a.box.width);assert.notDeepEqual(shifted.chevrons,a.chevrons);
});
test('legacy projects upgrade default layouts and preserve manually moved components',()=>{
  const p=createProject();delete p.layoutVersion;delete p.scene;delete p.traffic;delete p.buildings;delete p.trees;delete p.layers.target;delete p.positions.target;
  p.positions={speed:[600,790],navigation:[1280,420],lanes:[960,600],limit:[400,810],assist:[1410,800],media:[960,960]};
  const upgraded=validateProject(p);assert.equal(upgraded.layoutVersion,2);assert.equal(upgraded.scene,'city');assert.deepEqual(upgraded.positions,presets.ar.positions);
  p.positions.speed=[720,810];assert.deepEqual(validateProject(p).positions.speed,[720,810]);
});
test('target detection follows traffic visibility and scene options are validated',()=>{
  const p=createProject();p.traffic=false;assert.ok(!renderSVG(p).includes('data-layer="target"'));
  assert.throws(()=>validateProject({...p,scene:'remote'}));assert.throws(()=>validateProject({...p,traffic:'true'}));
});
test('SVG text is escaped and exported text cannot inject markup',()=>{
  const p=createProject();p.road='<script>alert("x")</script>&';const svg=renderSVG(p,{transparent:true});assert.ok(!svg.includes('<script>'));assert.ok(svg.includes('&lt;script&gt;'));assert.ok(svg.includes('&amp;'));
});
test('export composition does not use transient animation values or editing marks',()=>{
  const p=createProject();const original=renderSVG(p);const transient=renderSVG(p,{demoSpeed:119,editing:true,selected:'speed'});assert.notEqual(transient,original);assert.equal(renderSVG(p),original);assert.equal(p.speed,86);
});
test('the HUD preview exposes the public scenes and theme switch', async()=>{
  const html=await readFile(new URL('../docs/adas-hud/index.html',import.meta.url),'utf8');
  assert.match(html, /href="\.\/lane-departure\.html"/);
  assert.match(html, /href="\.\/ar-arrow\.html"/);
  assert.match(html, /href="\.\/arrival-icon\.html"/);
  assert.doesNotMatch(html, /<a class="studio-tool-link" href="\.\/studio\.html"/);
  assert.match(html, /id="theme-toggle"/);
});
test('all projection schemes preserve driving data and roundtrip with their distinct artwork',()=>{
  const base=createProject();base.speed=113;base.road='滨江大道';
  const variants=[];for(const style of Object.keys(projectionStyles)){
    const p=applyProjectionStyle(base,style);assert.equal(p.speed,113);assert.equal(p.road,'滨江大道');assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);
    const svg=renderSVG(p,{transparent:true});assert.ok(svg.includes(`data-projection-design="${style}"`));assert.ok(!svg.includes('undefined'));assert.ok(!svg.includes('NaN'));variants.push(svg);
    for(const id of projectionReferences[style])assert.ok(researchSources.some(r=>r.id===id&&r.image&&r.url.startsWith('https://www.pinterest.com/pin/')));
  }
  assert.equal(new Set(variants).size,Object.keys(projectionStyles).length);assert.throws(()=>validateProject({...base,projectionStyle:'__proto__'}));
  const custom=applyProjectionStyle(base,'dots');custom.positions.speed[0]=700;assert.equal(applyProjectionStyle(base,'dots').positions.speed[0],670);
});
test('Blender projects retain frame, clip and rate and reject invalid playback data',()=>{
  const p=applyProjectionStyle(createProject(),'blender');
  Object.assign(p,{blenderFrame:300,blenderClip:'uturn',blenderRate:1.5});
  assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);
  for(const change of [{blenderFrame:-1},{blenderFrame:446},{blenderFrame:1.5},{blenderClip:'unknown'},{blenderRate:0},{blenderRate:'1'}])assert.throws(()=>validateProject({...p,...change}));
  const old=structuredClone(p);delete old.blenderFrame;delete old.blenderClip;delete old.blenderRate;
  assert.equal(validateProject(old).blenderFrame,212);
});
test('Blender asset contains actual face colors, beveled geometry, five animated instances and the matched camera',async()=>{
  const data=JSON.parse(await readFile(new URL('../docs/adas-hud/assets/blender/motion.json',import.meta.url),'utf8'));
  assert.equal(data.frameCount,446);assert.equal(data.fps,25);assert.equal(data.width,1920);assert.equal(data.height,720);
  assert.equal(data.frames.length,446);assert.ok(data.camera.horizontalFov>0&&data.camera.horizontalFov<Math.PI);
  assert.ok(data.frames.every(f=>f.length===5&&f.every(o=>[...o.p,...o.q,...o.s].every(Number.isFinite))));
  assert.equal(data.frames[212].filter(o=>o.s[0]>.1).length,5);assert.notDeepEqual(data.frames[0],data.frames[212]);
  const buffer=await readFile(new URL('../docs/adas-hud/assets/blender/arrow.glb',import.meta.url));
  assert.equal(buffer.toString('ascii',0,4),'glTF');
  const gltf=JSON.parse(buffer.subarray(20,20+buffer.readUInt32LE(12)).toString());
  assert.equal(gltf.nodes.length,3);assert.ok(gltf.meshes[0].primitives.every(p=>p.attributes.COLOR_0!==undefined));
  assert.ok(gltf.accessors[gltf.meshes[0].primitives[0].attributes.POSITION].count>9);
  const svg=renderSVG(applyProjectionStyle(createProject(),'blender'),{transparent:true,blenderImage:'data:image/png;base64,dGVzdA=='});
  assert.ok(svg.includes('<image x="0" y="180" width="1920" height="720" href="data:image/png;base64,dGVzdA=="'));
  assert.ok(svg.includes('data-layer="speed"'));assert.ok(!svg.includes('layer-hit'));
});
test('projection scheme survives preset changes and invalid scheme changes leave the project intact',()=>{
  const p=applyProjectionStyle(createProject(),'floating');assert.equal(applyPreset(p,'minimal').projectionStyle,'floating');assert.deepEqual(applyProjectionStyle(p,'unknown'),p);
  const legacy={...createProject(),positions:structuredClone(presets.ar.positions)};delete legacy.projectionStyle;assert.deepEqual(validateProject(legacy).positions.speed,createProject().positions.speed);
});
test('all directions have visible front, side and bevel geometry at all output ratios',()=>{
  for(const direction of ['left','right','straight','uturn'])for(const size of Object.keys(sizes))for(const arrowDepth of [40,100,180]){
    const p={...createProject(),direction,size,arrowDepth},volume=arrowVolume(p);
    assert.ok(volume.faces.some(f=>f.role==='front'));assert.ok(volume.faces.some(f=>f.role==='side'));assert.ok(volume.faces.some(f=>f.role==='bevel'));
    assert.ok(volume.bounds.right>volume.bounds.left&&volume.bounds.bottom>volume.bounds.top);
    assert.ok(volume.faces.flatMap(f=>f.points).flat().every(Number.isFinite));
    assert.ok(volume.faces.every((f,i)=>!i||volume.faces[i-1].depth>=f.depth));
    const svg=renderSVG({...p,projectionStyle:'floating'},{transparent:true});assert.ok(svg.includes('data-arrow-geometry="beveled-extrusion"'));assert.ok(svg.includes('data-arrow-face="side"'));assert.ok(!svg.includes('skewY(-8)'));
  }
});
test('thickness changes actual extrusion geometry and old projects retain the default',()=>{
  const p=createProject(),thin=arrowVolume({...p,arrowDepth:40}),thick=arrowVolume({...p,arrowDepth:180});assert.ok(thick.depth>thin.depth*4);assert.notDeepEqual(thick.faces[0].points,thin.faces[0].points);
  const legacy=structuredClone(p);delete legacy.arrowDepth;assert.equal(validateProject(legacy).arrowDepth,100);
  assert.throws(()=>validateProject({...p,arrowDepth:0}));assert.throws(()=>validateProject({...p,arrowDepth:'100'}));
  for(const depth of [40,180]){const road=arrowVolume({...p,arrowDepth:depth},{kind:'road',direction:'straight'});assert.ok(road.worldCenter[1]-road.depth/2>=.0399);}
});
test('HUD icons are standalone SVG paths from a consistent locally bundled family',async()=>{
  for(const key of ['turnLeft','turnRight','straight','uturn','assist','music','warning','route','download','expand','undo','redo']){assert.ok(iconNames.includes(key));const icon=hudIcon(key,0,0,32,'#80eeff');assert.ok(icon.includes('data-icon="remix-'));assert.ok(icon.includes('<path'));assert.ok(!/<(?:use|script|image|foreignObject)\b/.test(icon));}
  const p=createProject();p.alert='collision';p.layers.media=true;const svg=renderSVG(p,{transparent:true});assert.ok(svg.includes('data-icon="remix-assist"'));assert.ok(svg.includes('data-icon="remix-music"'));assert.ok(svg.includes('data-icon="remix-warning"'));
  const license=await readFile(new URL('../docs/adas-hud/assets/icons/LICENSE.txt',import.meta.url),'utf8');assert.ok(license.includes('Apache License'));
});

test('arrival animation follows the selected trip stop time, including long approaches', () => {
  for (const stop of [7000, 10500]) {
    const moving = sampleArrival(stop - 900, false, {}, stop);
    assert.equal(moving.stage, arrivalStages[1]);
    assert.ok(moving.pulse > 0 && moving.bounce > 0);
    const parked = sampleArrival(stop, false, {}, stop);
    assert.equal(parked.stage, arrivalStages[2]);
    assert.equal(parked.pulse, 0);
    assert.equal(parked.bounce, 0);
    assert.equal(sampleArrival(stop + 500, false, {}, stop).confirmation, 1);
  }
  assert.ok(sampleArrival(9200, false, {}, Infinity).pulse > 0);
});

test('carpet sweeps ahead, holds for 1.5 seconds and then follows the lane change', () => {
  assert.equal(carpetLaneGuide(0, -20, 0).preview, 0);
  assert.equal(carpetLaneGuide(1, -15, -5).preview, .5);
  for (const seconds of [1.6, 2.5, carpetTurnStart]) {
    const guide = carpetLaneGuide(seconds, (seconds - carpetTurnStart) * 7.5, -seconds * 7.5);
    assert.equal(guide.preview, 1);
    assert.equal(guide.travelled, 0);
    assert.equal(guide.startZ, -seconds * 7.5);
  }
  assert.equal(carpetLaneGuide(4.1, 7.5, -30.75).startZ, -23.25);
  assert.equal(carpetTurnStart - 1.6, 1.5);
});

test('linked arrival brakes only after the carpet lane change is complete', () => {
  for (const distance of [22, 25, 117]) {
    const {cruise, brakeDistance} = carpetApproach(distance);
    const motion = planJunctionMotion(distance, cruise, 0, cruise ** 2 / (2 * brakeDistance));
    assert.ok(motion.brakeAt > carpetTurnStart + carpetTurnDuration);
    assert.equal(sampleJunctionMotion(motion, 10), distance);
  }
});

test('hiding the scene keeps independent carpet and arrival visibility, including current-frame export', () => {
  const root = {visible:true, children:[]}, car = {visible:true}, traffic = {visible:true};
  const beam = {name:'beam', visible:true}, icon = {name:'icon', visible:true};
  const scene = {children:[root, car, traffic, beam, icon]};
  const world = {scene, root, car, traffic:{group:traffic}, hudSettings:{preset:'carpet', hideScene:true},
    roadGuidance:{mesh:beam}, hudArrival:{root:icon}};
  const visible = () => scene.children.filter(object => object.visible);
  for (const layer of [null, 'scene', 'beam', 'icon', 'both']) {
    world.hudExportLayer = layer;
    for (const showBeam of [false,true]) for (const showIcon of [false,true]) {
      beam.visible = showBeam;
      icon.visible = showIcon;
      const before = visible();
      const expected = [showBeam && layer !== 'icon' && beam, showIcon && layer !== 'beam' && icon].filter(Boolean);
      assert.deepEqual(withHudLayers(world, visible), expected);
      assert.deepEqual(visible(), before);
    }
  }
});
