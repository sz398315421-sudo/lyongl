import {bindArrivalSettings} from './arrival-settings.mjs';
import {cameraLimits, readCarpetCamera, saveCarpetCamera, watchCarpetCamera} from './hud-carpet-camera.mjs';
import {initHudSceneExport} from './hud-scene-export.mjs';
import {exportSize} from '../adas/screen-format.js';
import {arrivalDuration, arrivalStages, sampleArrival} from './arrival-motion.mjs?v=3';
import {arrivalColor, arrivalThickness, defaultDepthColor, createArrivalScene} from './arrival-scene.bundle.mjs?v=12';
import {carpetView} from './hud-camera-view.mjs';
import {bindHudRange, bindHudRangeNumber} from './hud-range.mjs?v=5';
import {hudPreferences} from './hud-storage.mjs';
import {initHudSubpageFormats, initHudSubpageHeader, initHudSubpageImmersive} from './hud-subpage.mjs?v=8';

const get = id => document.getElementById(id);
const canvas = get('scene-canvas');
const preview = get('preview');
const play = get('arrival-play');
const timeline = get('arrival-time');
const timeDisplay = get('arrival-time-display');
const stageLabel = get('arrival-stage');
const caption = get('arrival-caption');
const loadMessage = get('arrival-load-message');
const retry = get('ar-retry');
const road = get('arrival-road');
const roadStatus = get('arrival-road-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const view = {...carpetView};
const key = 'arrival-icon-v2';
let saved;
try {
  saved = JSON.parse(hudPreferences.getItem(key));
  if (!saved) {
    const legacy = JSON.parse(hudPreferences.getItem('arrival-icon-v1'));
    if (legacy) {
      const {color, size, side} = legacy.appearance ?? {};
      saved = {view: legacy.view, appearance: {color: color === '#46caff' ? arrivalColor : color, size, side}};
    }
  }
} catch {}
let renderer;
let aspect;
let elapsed = 0;
let request = 0;
let startedAt = 0;
let activeStage;
const stageButtons = arrivalStages.map(stage => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = stage.label;
  button.addEventListener('click', () => seek(stage.preview));
  get('arrival-stage-choices').append(button);
  return button;
});
timeline.max = arrivalDuration;
const syncTimeNumber = bindHudRangeNumber(timeline, {output: timeDisplay, scale: .001, unit: '', keepOutput: true});

function draw() {
  const frame = sampleArrival(elapsed, reducedMotion.matches, appearance);
  renderer?.draw(frame, appearance);
  if (frame.stage === activeStage) return;
  activeStage = frame.stage;
  stageLabel.textContent = activeStage.label;
  caption.textContent = activeStage.id === 'approach' ? '目的地' : activeStage.label;
  canvas.setAttribute('aria-label', `路边 3D 到达图标预览 · ${activeStage.label}`);
  stageButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(arrivalStages[index] === activeStage)));
}

function sync() {
  draw();
  timeline.value = elapsed;
  timeDisplay.value = `/ ${(arrivalDuration / 1000).toFixed(2)} 秒`;
  timeline.setAttribute('aria-valuetext', `${(elapsed / 1000).toFixed(2)} ${timeDisplay.value}`);
  syncTimeNumber();
  const label = request ? '暂停' : elapsed >= arrivalDuration ? '重播' : elapsed > 0 ? '继续播放' : '播放';
  if (play.textContent !== label) play.textContent = label;
}

function pause() {
  cancelAnimationFrame(request);
  request = 0;
}

function seek(time) {
  pause();
  elapsed = time;
  sync();
}

function tick(now) {
  elapsed = Math.max(0, Math.min(arrivalDuration, now - startedAt));
  request = elapsed < arrivalDuration ? requestAnimationFrame(tick) : 0;
  sync();
}

play.addEventListener('click', () => {
  if (request) {
    pause();
  } else {
    if (elapsed >= arrivalDuration) elapsed = 0;
    startedAt = performance.now() - elapsed;
    request = requestAnimationFrame(tick);
  }
  sync();
});
get('arrival-reset').addEventListener('click', () => seek(0));
timeline.addEventListener('input', () => seek(timeline.valueAsNumber));
reducedMotion.addEventListener('change', draw);

function save() {
  try { hudPreferences.setItem(key, JSON.stringify({aspect, view, appearance})); } catch {}
}

function updateView() {
  saveCarpetCamera({view, customCamera: true, follow: readCarpetCamera().follow});
  renderer?.setView(view);
  draw();
  save();
}

const sharedCamera = readCarpetCamera();
const cameraInputs = [...get('arrival-camera-controls').querySelectorAll('[data-camera]')];
const cameraFields = cameraInputs.map(input => {
  const setting = input.dataset.camera;
  [input.min, input.max, input.step] = cameraLimits[setting];
  return bindHudRange(input, {
    saved: sharedCamera.customCamera ? sharedCamera.view[setting] : carpetView[setting],
    fallback: carpetView[setting],
    update: value => { view[setting] = value; },
    change: updateView
  });
});
watchCarpetCamera(camera => {
  const values = camera.customCamera ? camera.view : carpetView;
  cameraFields.forEach((apply, index) => apply(values[cameraInputs[index].dataset.camera]));
  renderer?.setView(view);
  draw();
});
get('arrival-camera-reset').addEventListener('click', () => {
  for (const reset of cameraFields) reset();
  updateView();
});

const editor = bindArrivalSettings({saved, save, draw, seek, arrivalColor, arrivalThickness, defaultDepthColor, road, updateRoad,
  setAppearance: settings => renderer?.setAppearance(settings), setIcon: picture => renderer?.setIcon(picture)});
const {appearance, svgKey, svgSettings} = editor;

async function updateRoad() {
  roadStatus.textContent = '';
  if (!appearance.showRoad || !renderer) return;
  roadStatus.textContent = '正在加载 光毯道路…';
  try {
    await renderer.prepareRoad(document.documentElement.dataset.theme);
    roadStatus.textContent = '';
    draw();
  } catch (error) {
    if (!appearance.showRoad) return;
    console.error('Could not load the ADAS reference road', error);
    appearance.showRoad = false;
    updateAppearance();
    roadStatus.textContent = '光毯道路加载失败，可重新打开试一次。';
  }
}

function updateAppearance() {
  road.checked = appearance.showRoad;
  renderer?.setAppearance(appearance);
  draw();
  save();
}

function resizePreview() {
  const {width, height} = exportSize;
  const scale = Math.min(1, canvas.clientWidth * Math.min(devicePixelRatio, 2) / width);
  if (!renderer || scale === 0) return;
  const renderWidth = Math.round(width * scale);
  const renderHeight = Math.round(height * scale);
  if (canvas.width !== renderWidth || canvas.height !== renderHeight) renderer.resize(renderWidth, renderHeight);
  draw();
}

initHudSubpageHeader({async getCurrentSettings() {
  let loading;
  do {
    loading = editor.pending;
    await loading;
  } while (editor.pending !== loading);
  return {[key]: {aspect, view, appearance}, [svgKey]: svgSettings()};
}});
const setFormat = initHudSubpageFormats(get('arrival-dimensions'), format => {
  aspect = format.id;
  resizePreview();
  if (renderer) save();
});
setFormat(saved?.aspect);
initHudSubpageImmersive(get('arrival-frame'));
initHudSceneExport(get('download'), () => {
  seek(elapsed);
  return {
    clip: {name: '到达图标', durationMs: arrivalDuration},
    elapsed, appearance: {...appearance}, view: {...view}, picture: editor.picture,
    theme: document.documentElement.dataset.theme, reduced: reducedMotion.matches
  };
}, {
  subject: '图标',
  imageDetail: '当前画面 · 含已开启的道路参考',
  fileName: () => 'HUD-到达图标',
  createRenderer(canvas, snapshot, transparent) {
    const scene = createArrivalScene(canvas, {transparent});
    const {appearance, picture, view, theme, reduced} = snapshot;
    scene.setView(view);
    scene.setAppearance(appearance);
    if (picture) scene.setIcon(picture);
    return {
      resize: scene.resize,
      prepare: () => appearance.showRoad && !transparent ? scene.prepareRoad(theme) : undefined,
      draw: time => scene.draw(sampleArrival(time, reduced, appearance), appearance),
      dispose: scene.dispose
    };
  }
});
new ResizeObserver(resizePreview).observe(canvas);
sync();

function init() {
  retry.hidden = true;
  loadMessage.textContent = '正在准备三维场景…';
  preview.setAttribute('aria-busy', 'true');
  try {
    renderer = createArrivalScene(canvas);
    renderer.setView(view);
    renderer.setAppearance(appearance);
    resizePreview();
    loadMessage.parentElement.hidden = true;
    for (const id of ['arrival-playback', 'arrival-appearance', 'arrival-camera-controls', 'arrival-scene-controls', 'hud-immersive', 'download']) get(id).disabled = false;
    updateRoad();
    editor.restore();
  } catch (error) {
    console.error('Could not start the HUD arrival scene', error);
    loadMessage.textContent = '无法开启三维预览。';
    retry.hidden = false;
  } finally {
    preview.setAttribute('aria-busy', 'false');
  }
}

retry.addEventListener('click', init);
init();
