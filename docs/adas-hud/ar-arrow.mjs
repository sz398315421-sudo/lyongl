import {exportSize} from '../adas/screen-format.js';
import {createRightTurn, rightTurn, turnPresets} from './ar-arrow-motion.mjs?v=17';
import {createArArrowScene, loadArArrow, loadArArrowMotion} from './ar-arrow-scene.bundle.mjs?v=18';
import {initArArrowExport} from './ar-arrow-export.mjs?v=medusa-1';
import {medusaPresets} from './ar-medusa-motion.mjs';
import {createArMedusaScene, loadArMedusa} from './ar-medusa-scene.mjs';
import {carpetView} from './hud-camera-view.mjs';
import {hudPreferences} from './hud-storage.mjs';
import {bindHudRange, bindHudRangeNumber} from './hud-range.mjs?v=4';
import {initHudSubpageFormats, initHudSubpageHeader, initHudSubpageImmersive} from './hud-subpage.mjs?v=8';

const get = id => document.getElementById(id);
const canvas = get('scene-canvas');
const preview = get('preview');
const play = get('ar-play');
const timeline = get('ar-time');
const timeDisplay = get('ar-time-display');
const stageLabel = get('ar-stage');
const choices = get('ar-stage-choices');
const guideFlash = get('ar-guide-flash');
const glow = get('ar-glow');
const download = get('download');
const loadMessage = get('ar-load-message');
const retry = get('ar-retry');
const positionControls = get('ar-position-controls');
const cameraControls = get('ar-camera-controls');
const params = new URLSearchParams(location.search);
const medusa = params.get('design') === 'medusa';
const preset = params.get('scene');
const presets = medusa ? medusaPresets : turnPresets;
let clip = Object.hasOwn(presets, preset) ? presets[preset] : medusa ? medusaPresets.straight : rightTurn;
const positionStorageKey = medusa ? `ar-medusa-position-v1-${clip.id}` : clip === rightTurn ? 'ar-arrow-position-v1' : `ar-arrow-position-v1-${clip.id}`;
const cameraStorageKey = 'ar-arrow-camera-v1';
const flashStorageKey = 'ar-arrow-guide-flash-v1';
const glowStorageKey = 'ar-arrow-glow-v1';
const guideStorageKey = 'ar-arrow-guide-timing-v1';
const offsets = {start: [0, 0, 0], far: [0, 0, 0]};
const view = {...carpetView};
let model;
let referenceMotion;
let renderer;
let elapsed = 0;
let frameRequest = 0;
let startedAt = 0;
let activeStage = -1;

document.title = `${clip.name} · AR箭头 · AR-HUD编辑器`;
get('scene-title').textContent = clip.name;
canvas.setAttribute('aria-label', medusa ? `${clip.name}预览` : `蓝色折面箭头的${clip.name}预览`);
get('ar-adjustments').hidden = medusa;
if (medusa) {
  get('ar-glow').closest('label').hidden = true;
  get('ar-design-arrow').removeAttribute('aria-current');
  get('ar-design-medusa').setAttribute('aria-current', 'true');
  get('ar-medusa-presets').hidden = false;
  get('ar-medusa-presets').querySelector(`[data-medusa-preset="${clip.id}"]`).setAttribute('aria-current', 'page');
} else if (clip.id === 'left' || clip.id === 'right') {
  get('ar-design-arrow').href = `./ar-arrow.html?scene=${clip.id}`;
  get('ar-design-medusa').href = `./ar-arrow.html?design=medusa&scene=${clip.id}`;
}
for (const link of document.querySelectorAll('[data-ar-preset]')) {
  if (link.dataset.arPreset === (medusa ? 'medusa' : clip.id)) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
}

const stageButtons = clip.stages.map((stage, index) => {
  if (stage.preview === undefined) return null;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = stage.label;
  button.addEventListener('click', () => seek(clip.stages[index].preview));
  choices.append(button);
  return button;
});
timeline.max = clip.durationMs;
const syncTimeNumber = bindHudRangeNumber(timeline, {output: timeDisplay, scale: .001, unit: '', keepOutput: true});

function displayTime(ms) {
  return `${(ms / 1000).toFixed(2)} 秒`;
}

function sync() {
  const stage = clip.stages.findLastIndex(phase => elapsed >= phase.start);
  if (stage !== activeStage) {
    if (stageLabel.textContent !== clip.stages[stage].label) stageLabel.textContent = clip.stages[stage].label;
    if (clip.stages[stage].signal) stageLabel.dataset.signal = clip.stages[stage].signal;
    else delete stageLabel.dataset.signal;
    stageButtons.forEach(button => button?.setAttribute('aria-pressed', String(button.textContent === stageLabel.textContent)));
    activeStage = stage;
  }
  timeline.value = elapsed;
  const value = `${displayTime(elapsed)} / ${displayTime(clip.durationMs)}`;
  timeDisplay.value = `/ ${displayTime(clip.durationMs)}`;
  timeline.setAttribute('aria-valuetext', value);
  syncTimeNumber();
  const label = frameRequest ? '暂停' : elapsed >= clip.durationMs ? '重播' : elapsed > 0 ? '继续播放' : '播放';
  if (play.textContent !== label) play.textContent = label;
  renderer?.draw(elapsed);
}

function pause() {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  frameRequest = 0;
}

function seek(time) {
  pause();
  elapsed = time;
  sync();
}

function readSetting(key) {
  try { return JSON.parse(hudPreferences.getItem(key)); } catch { return null; }
}

glow.checked = readSetting(glowStorageKey) === true;
function syncFlash() {
  guideFlash.disabled = glow.checked;
  renderer?.setFlashEnabled?.(guideFlash.checked);
  renderer?.setGlowEnabled?.(glow.checked);
  renderer?.draw(elapsed);
}
glow.addEventListener('change', () => {
  try { hudPreferences.setItem(glowStorageKey, JSON.stringify(glow.checked)); } catch {}
  syncFlash();
});

if (clip.guideFlash) {
  const guideControls = get('ar-guide-controls');
  guideControls.hidden = false;
  guideFlash.closest('label').hidden = false;
  const settings = {};
  const saved = readSetting(guideStorageKey);
  function updateGuide() {
    const previousEnd = clip.guideFlash.end;
    clip = createRightTurn(settings.holdSeconds, settings.flashSpeed);
    const end = clip.guideFlash.end;
    elapsed = elapsed >= previousEnd ? elapsed + end - previousEnd : Math.min(elapsed, end);
    if (frameRequest) startedAt = performance.now() - elapsed;
    timeline.max = clip.durationMs;
    renderer?.setClip?.(clip);
    sync();
  }
  for (const input of guideControls.querySelectorAll('input[type="range"]')) {
    const key = input.dataset.guide;
    bindHudRange(input, {
      saved: saved?.[key],
      update: value => { settings[key] = value; },
      change() {
        try { hudPreferences.setItem(guideStorageKey, JSON.stringify(settings)); } catch {}
        updateGuide();
      }
    });
  }
  updateGuide();
  guideFlash.checked = readSetting(flashStorageKey) === true;
  guideFlash.addEventListener('change', () => {
    try { hudPreferences.setItem(flashStorageKey, JSON.stringify(guideFlash.checked)); } catch {}
    syncFlash();
  });
}
syncFlash();

function updatePositions(endpoint) {
  try { hudPreferences.setItem(positionStorageKey, JSON.stringify(offsets)); } catch {}
  renderer?.setOffsets?.(offsets);
  if (endpoint) {
    seek(clip.stages.find(stage => stage.position === endpoint)?.preview ?? elapsed);
  } else {
    sync();
  }
}

const savedOffsets = readSetting(positionStorageKey);
const positionFields = [...positionControls.querySelectorAll('input')].map(input => {
  const endpoint = input.closest('[data-ar-endpoint]').dataset.arEndpoint;
  const axis = Number(input.dataset.axis);
  return bindHudRange(input, {
    saved: savedOffsets?.[endpoint]?.[axis], signed: true,
    update: value => { offsets[endpoint][axis] = value; },
    change: () => updatePositions(endpoint)
  });
});
get('ar-position-reset').addEventListener('click', () => {
  positionFields.forEach(reset => reset());
  updatePositions();
});

function updateCamera() {
  try { hudPreferences.setItem(cameraStorageKey, JSON.stringify(view)); } catch {}
  renderer?.setView?.(view);
  renderer?.draw(elapsed);
}

const savedView = readSetting(cameraStorageKey);
const cameraFields = [...cameraControls.querySelectorAll('input')].map(input => {
  const key = input.dataset.camera;
  return bindHudRange(input, {
    saved: savedView?.[key], fallback: carpetView[key],
    update: value => { view[key] = value; },
    change: updateCamera
  });
});
get('ar-camera-reset').addEventListener('click', () => {
  cameraFields.forEach(reset => reset());
  updateCamera();
});

function tick(now) {
  elapsed = Math.max(0, Math.min(clip.durationMs, now - startedAt));
  frameRequest = elapsed < clip.durationMs ? requestAnimationFrame(tick) : 0;
  sync();
}

play.addEventListener('click', () => {
  if (frameRequest) {
    pause();
  } else {
    if (elapsed >= clip.durationMs) elapsed = 0;
    startedAt = performance.now() - elapsed;
    frameRequest = requestAnimationFrame(tick);
  }
  sync();
});
get('ar-reset').addEventListener('click', () => seek(0));
timeline.addEventListener('input', () => seek(timeline.valueAsNumber));

function resizePreview() {
  const {width, height} = exportSize;
  const scale = Math.min(1, canvas.clientWidth * Math.min(devicePixelRatio, 2) / width);
  if (!renderer || scale === 0) return;
  const renderWidth = Math.round(width * scale);
  const renderHeight = Math.round(height * scale);
  if (canvas.width !== renderWidth || canvas.height !== renderHeight) renderer.resize(renderWidth, renderHeight);
  renderer.draw(elapsed);
}

initHudSubpageHeader();
initHudSubpageFormats(get('ar-dimensions'), resizePreview, {
  storageKey: `ar-arrow-format-v1-${clip.id}`,
  defaultFormat: clip.referenceMotion ? '1920x720' : '16:9'
});
initHudSubpageImmersive(canvas);
initArArrowExport(download, () => {
  seek(elapsed);
  return {clip, model, referenceMotion, elapsed, offsets: structuredClone(offsets), view: {...view}, flashEnabled: guideFlash.checked, glowEnabled: glow.checked};
});
new ResizeObserver(resizePreview).observe(canvas);
sync();

async function init() {
  retry.hidden = true;
  loadMessage.textContent = medusa ? '正在加载章鱼动画…' : '正在加载箭头模型…';
  preview.setAttribute('aria-busy', 'true');
  try {
    [model, referenceMotion] = await Promise.all([
      model ?? (medusa ? loadArMedusa(clip) : loadArArrow()),
      clip.referenceMotion ? referenceMotion ?? loadArArrowMotion() : null
    ]);
    renderer = medusa ? createArMedusaScene(canvas, model) : createArArrowScene(canvas, model, clip, {offsets, view, referenceMotion, flashEnabled: guideFlash.checked, glowEnabled: glow.checked});
    renderer.resize(canvas.width, canvas.height);
    resizePreview();
    loadMessage.parentElement.hidden = true;
    download.disabled = get('hud-immersive').disabled = get('ar-playback').disabled = positionControls.disabled = cameraControls.disabled = false;
  } catch (error) {
    console.error('Could not load the HUD AR arrow scene', error);
    loadMessage.textContent = medusa ? '无法加载章鱼动画。' : '无法加载三维箭头。';
    retry.hidden = false;
  } finally {
    preview.setAttribute('aria-busy', 'false');
  }
}
retry.addEventListener('click', init);
init();
