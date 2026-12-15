import {cameraLimits, readCarpetCamera, saveCarpetCamera, watchCarpetCamera} from './hud-carpet-camera.mjs';
import {initHudSceneExport} from './hud-scene-export.mjs';
import {exportSize} from '../adas/screen-format.js';
import {arrivalDuration, defaultStartDistance, arrivalStages, sampleArrival} from './arrival-motion.mjs?v=3';
import {arrivalColor, arrivalThickness, defaultDepthColor, createArrivalScene} from './arrival-scene.bundle.mjs?v=12';
import {loadArrivalSvg, maxSvgBytes} from './arrival-svg.mjs?v=3';
import {carpetView} from './hud-camera-view.mjs';
import {bindHexColor} from './hud-hex.mjs';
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
const colorInput = get('arrival-color');
const colorHex = get('arrival-color-hex');
const depthInput = get('arrival-depth-color');
const depthActions = get('arrival-depth-actions');
const glowInput = get('arrival-glow-color');
const glowActions = get('arrival-glow-actions');
const steadyGlow = get('arrival-steady-glow');
const flash = get('arrival-flash');
const jump = get('arrival-jump');
const svgInput = get('arrival-svg');
const svgPick = get('arrival-svg-pick');
const svgStatus = get('arrival-svg-status');
const svgColor = get('arrival-svg-color');
const svgReset = get('arrival-svg-reset');
const sideButtons = [...document.querySelectorAll('[data-arrival-side]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const defaults = {color: arrivalColor, depthColor: null, glowColor: null, size: 100, startDistance: defaultStartDistance, rotationX: 0, rotationY: 0, rotation: 0,
  thickness: arrivalThickness, side: 'right', showRoad: false, steadyGlow: false, flash: true, jump: true, originalColor: false};
const view = {...carpetView};
const appearance = {...defaults};
const key = 'arrival-icon-v2';
const svgKey = 'arrival-icon-svg-v1';
const svgHint = svgStatus.textContent;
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
const savedAppearance = saved?.appearance;
if (/^#[0-9a-f]{6}$/i.test(savedAppearance?.color)) appearance.color = savedAppearance.color;
if (/^#[0-9a-f]{6}$/i.test(savedAppearance?.depthColor)) appearance.depthColor = savedAppearance.depthColor;
if (/^#[0-9a-f]{6}$/i.test(savedAppearance?.glowColor)) appearance.glowColor = savedAppearance.glowColor;
if (savedAppearance?.side === 'left') appearance.side = 'left';
for (const setting of ['showRoad', 'steadyGlow', 'flash', 'jump', 'originalColor']) {
  if (typeof savedAppearance?.[setting] === 'boolean') appearance[setting] = savedAppearance[setting];
}

let renderer;
let aspect;
let elapsed = 0;
let request = 0;
let startedAt = 0;
let activeStage;
let uploadedSvg;
let svgRevision = 0;
let pendingSvg;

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

const syncHex = bindHexColor(colorHex, value => {
  appearance.color = value;
  updateAppearance();
});
const syncDepthHex = bindHexColor(get('arrival-depth-color-hex'), value => {
  appearance.depthColor = value;
  updateAppearance();
});
const syncGlowHex = bindHexColor(get('arrival-glow-color-hex'), value => {
  appearance.glowColor = value;
  updateAppearance();
});

function syncAppearance() {
  colorInput.value = appearance.color;
  syncHex(appearance.color);
  const depthColor = appearance.depthColor ?? defaultDepthColor(appearance.color);
  depthInput.value = depthColor;
  syncDepthHex(depthColor);
  depthActions.hidden = appearance.depthColor === null;
  const glowColor = appearance.glowColor ?? appearance.color;
  glowInput.value = glowColor;
  syncGlowHex(glowColor);
  glowActions.hidden = appearance.glowColor === null;
  road.checked = appearance.showRoad;
  steadyGlow.checked = appearance.steadyGlow;
  flash.checked = appearance.flash;
  flash.disabled = appearance.steadyGlow;
  jump.checked = appearance.jump;
  svgColor.checked = appearance.originalColor;
  colorInput.disabled = colorHex.disabled = Boolean(uploadedSvg && appearance.originalColor);
  for (const button of sideButtons) button.setAttribute('aria-pressed', String(button.dataset.arrivalSide === appearance.side));
  renderer?.setAppearance(appearance);
}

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
  syncAppearance();
  draw();
  save();
}

function bindIconField(input, setting, number) {
  return bindHudRange(input, {
    saved: savedAppearance?.[setting], fallback: defaults[setting], signed: Boolean(number), number,
    update: value => {
      appearance[setting] = value;
      if (setting === 'size') {
        for (const button of sizeButtons) button.setAttribute('aria-pressed', String(Number(button.dataset.arrivalSize) === value));
      }
    },
    change: () => {
      if (setting === 'startDistance') seek(0);
      else draw();
      save();
    }
  });
}

const sizeInput = get('arrival-size');
const sizeButtons = [...document.querySelectorAll('[data-arrival-size]')];
function setSize(value) {
  sizeInput.value = value;
  sizeInput.dispatchEvent(new Event('input', {bubbles: true}));
}
for (const button of sizeButtons) {
  button.addEventListener('click', () => setSize(button.dataset.arrivalSize));
}

const iconFields = [
  bindIconField(get('arrival-start-distance'), 'startDistance'),
  ...['size', 'thickness'].map(setting => bindIconField(get(`arrival-${setting}`), setting)),
  ...[...document.querySelectorAll('[data-arrival-rotation]')].map(input =>
    bindIconField(input, input.dataset.arrivalRotation, get(`${input.id}-angle`)))
];
colorInput.addEventListener('input', () => {
  appearance.color = colorInput.value;
  updateAppearance();
});
depthInput.addEventListener('input', () => {
  appearance.depthColor = depthInput.value;
  updateAppearance();
});
get('arrival-depth-follow').addEventListener('click', () => {
  appearance.depthColor = null;
  updateAppearance();
  depthInput.focus();
});
glowInput.addEventListener('input', () => {
  appearance.glowColor = glowInput.value;
  updateAppearance();
});
get('arrival-glow-follow').addEventListener('click', () => {
  appearance.glowColor = null;
  updateAppearance();
  glowInput.focus();
});
road.addEventListener('change', () => {
  appearance.showRoad = road.checked;
  updateAppearance();
  updateRoad();
});
for (const [input, setting] of [[steadyGlow, 'steadyGlow'], [flash, 'flash'], [jump, 'jump'], [svgColor, 'originalColor']]) {
  input.addEventListener('change', () => {
    appearance[setting] = input.checked;
    updateAppearance();
  });
}
for (const button of sideButtons) button.addEventListener('click', () => {
  appearance.side = button.dataset.arrivalSide;
  updateAppearance();
});
get('arrival-appearance-reset').addEventListener('click', () => {
  Object.assign(appearance, defaults);
  for (const reset of iconFields) reset();
  updateAppearance();
  updateRoad();
});
syncAppearance();

function syncSvg() {
  svgReset.hidden = !uploadedSvg;
  get('arrival-svg-color-setting').hidden = !uploadedSvg;
  svgPick.textContent = uploadedSvg ? '更换 SVG' : '上传 SVG';
  renderer?.setIcon(uploadedSvg?.picture);
  svgStatus.textContent = uploadedSvg ? `当前图标 ${uploadedSvg.name}` : svgHint;
  syncAppearance();
}

function svgSettings() {
  return uploadedSvg ? {name: uploadedSvg.name, source: uploadedSvg.source} : null;
}

function saveSvg() {
  try {
    hudPreferences.setItem(svgKey, JSON.stringify(svgSettings()));
    return true;
  } catch { return false; }
}

async function applySvg(read, persist) {
  const revision = ++svgRevision;
  try {
    const svg = await read();
    if (!svg || revision !== svgRevision) return;
    const {name, source} = svg;
    const picture = await loadArrivalSvg(source);
    if (revision !== svgRevision) return;
    const firstUpload = persist && !uploadedSvg && appearance.size === defaults.size;
    uploadedSvg = {name, source, picture};
    if (firstUpload) setSize(50);
    syncSvg();
    draw();
    if (persist && !saveSvg()) {
      svgStatus.textContent = `当前图标 ${name}。浏览器未能保存文件。`;
    }
  } catch (error) {
    if (revision === svgRevision) {
      svgStatus.textContent = error instanceof DOMException ? '无法读取 SVG 图标。' : error.message;
    }
  }
}

svgPick.addEventListener('click', () => svgInput.click());
svgInput.addEventListener('change', () => {
  const [file] = svgInput.files;
  svgInput.value = '';
  if (!file) return;
  svgStatus.textContent = '正在读取 SVG…';
  pendingSvg = applySvg(async () => {
    if (file.size > maxSvgBytes) throw Error('SVG 最大支持 256 KB。');
    return {name: file.name, source: await file.text()};
  }, true);
});
svgReset.addEventListener('click', () => {
  svgRevision += 1;
  pendingSvg = undefined;
  uploadedSvg = undefined;
  syncSvg();
  draw();
  saveSvg();
  svgPick.focus();
});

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
    loading = pendingSvg;
    await loading;
  } while (pendingSvg !== loading);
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
    elapsed, appearance: {...appearance}, view: {...view}, picture: uploadedSvg?.picture,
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
    pendingSvg = applySvg(() => {
      const stored = JSON.parse(hudPreferences.getItem(svgKey));
      return typeof stored?.name === 'string' && typeof stored?.source === 'string' ? stored : null;
    }, false);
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
