import {exportSize} from '../adas/screen-format.js';
import {arrivalDuration, arrivalStages, sampleArrival} from './arrival-motion.mjs?v=2';
import {arrivalColor, createArrivalScene} from './arrival-scene.bundle.mjs?v=3';
import {loadArrivalSvg, maxSvgBytes} from './arrival-svg.mjs';
import {carpetView} from './hud-camera-view.mjs';
import {bindHexColor} from './hud-hex.mjs';
import {bindHudRange} from './hud-range.mjs';
import {hudPreferences} from './hud-storage.mjs';
import {initHudSubpageFormats, initHudSubpageHeader, initHudSubpageImmersive} from './hud-subpage.mjs?v=2';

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
const flash = get('arrival-flash');
const jump = get('arrival-jump');
const svgInput = get('arrival-svg');
const svgStatus = get('arrival-svg-status');
const svgColor = get('arrival-svg-color');
const svgActions = get('arrival-svg-actions');
const sideButtons = [...document.querySelectorAll('[data-arrival-side]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const defaults = {color: arrivalColor, size: 100, side: 'right', showRoad: false, flash: true, jump: true, originalColor: false};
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
if (savedAppearance?.side === 'left') appearance.side = 'left';
for (const setting of ['showRoad', 'flash', 'jump', 'originalColor']) {
  if (typeof savedAppearance?.[setting] === 'boolean') appearance[setting] = savedAppearance[setting];
}

let renderer;
let elapsed = 0;
let request = 0;
let startedAt = 0;
let activeStage;
let uploadedSvg;
let svgRevision = 0;

const stageButtons = arrivalStages.map(stage => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = stage.label;
  button.addEventListener('click', () => seek(stage.preview));
  get('arrival-stage-choices').append(button);
  return button;
});
timeline.max = arrivalDuration;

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
  timeDisplay.value = `${(elapsed / 1000).toFixed(2)} / ${(arrivalDuration / 1000).toFixed(2)} 秒`;
  timeline.setAttribute('aria-valuetext', timeDisplay.value);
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
  try { hudPreferences.setItem(key, JSON.stringify({view, appearance})); } catch {}
}

function updateView() {
  renderer?.setView(view);
  draw();
  save();
}

const cameraFields = [...get('arrival-camera-controls').querySelectorAll('input')].map(input => {
  const setting = input.dataset.camera;
  return bindHudRange(input, {
    saved: saved?.view?.[setting],
    fallback: carpetView[setting],
    update: value => { view[setting] = value; },
    change: updateView
  });
});
get('arrival-camera-reset').addEventListener('click', () => {
  cameraFields.forEach(reset => reset());
  updateView();
});

const syncHex = bindHexColor(get('arrival-color-hex'), value => {
  appearance.color = value;
  updateAppearance();
});

function syncAppearance() {
  colorInput.value = appearance.color;
  syncHex(appearance.color);
  road.checked = appearance.showRoad;
  flash.checked = appearance.flash;
  jump.checked = appearance.jump;
  svgColor.checked = appearance.originalColor;
  for (const button of sideButtons) button.setAttribute('aria-pressed', String(button.dataset.arrivalSide === appearance.side));
  renderer?.setAppearance(appearance);
}

async function updateRoad() {
  roadStatus.textContent = '';
  if (!appearance.showRoad || !renderer) return;
  roadStatus.textContent = '正在加载 ADAS 道路…';
  try {
    await renderer.prepareRoad(document.documentElement.dataset.theme);
    roadStatus.textContent = '';
    draw();
  } catch (error) {
    if (!appearance.showRoad) return;
    console.error('Could not load the ADAS reference road', error);
    appearance.showRoad = false;
    updateAppearance();
    roadStatus.textContent = 'ADAS 道路加载失败，可重新打开试一次。';
  }
}

function updateAppearance() {
  syncAppearance();
  draw();
  save();
}

const resetSize = bindHudRange(get('arrival-size'), {
  saved: savedAppearance?.size,
  fallback: defaults.size,
  update: value => { appearance.size = value; },
  change: () => { draw(); save(); }
});
colorInput.addEventListener('input', () => {
  appearance.color = colorInput.value;
  updateAppearance();
});
road.addEventListener('change', () => {
  appearance.showRoad = road.checked;
  updateAppearance();
  updateRoad();
});
for (const [input, setting] of [[flash, 'flash'], [jump, 'jump'], [svgColor, 'originalColor']]) {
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
  resetSize();
  updateAppearance();
  updateRoad();
});
syncAppearance();

function syncSvg() {
  svgActions.hidden = !uploadedSvg;
  get('arrival-svg-color-setting').hidden = !uploadedSvg;
  renderer?.setIcon(uploadedSvg?.picture);
  draw();
}

async function applySvg(read, persist) {
  const revision = ++svgRevision;
  try {
    const svg = await read();
    if (!svg || revision !== svgRevision) return;
    const {name, source} = svg;
    const picture = await loadArrivalSvg(source);
    if (revision !== svgRevision) return;
    uploadedSvg = {picture};
    syncSvg();
    svgStatus.textContent = `当前图标 ${name}`;
    if (persist) {
      try {
        hudPreferences.setItem(svgKey, JSON.stringify({name, source}));
      } catch {
        svgStatus.textContent = `当前图标 ${name}。浏览器未能保存文件。`;
      }
    }
  } catch (error) {
    if (revision === svgRevision) {
      svgStatus.textContent = error instanceof DOMException ? '无法读取 SVG 图标。' : error.message;
    }
  }
}

svgInput.addEventListener('change', () => {
  const [file] = svgInput.files;
  svgInput.value = '';
  if (!file) return;
  svgStatus.textContent = '正在读取 SVG…';
  applySvg(async () => {
    if (file.size > maxSvgBytes) throw Error('SVG 最大支持 256 KB。');
    return {name: file.name, source: await file.text()};
  }, true);
});
get('arrival-svg-reset').addEventListener('click', () => {
  svgRevision += 1;
  uploadedSvg = undefined;
  syncSvg();
  svgStatus.textContent = svgHint;
  try { hudPreferences.setItem(svgKey, 'null'); } catch {}
  svgInput.focus();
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

initHudSubpageHeader();
initHudSubpageFormats(get('arrival-dimensions'), resizePreview);
initHudSubpageImmersive(get('arrival-frame'));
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
    for (const id of ['arrival-playback', 'arrival-appearance', 'arrival-camera-controls', 'hud-immersive']) get(id).disabled = false;
    updateRoad();
    applySvg(() => {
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
