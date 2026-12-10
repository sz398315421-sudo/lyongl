import {bindHexColor} from './hud-hex.mjs';
import {hudPreferences} from './hud-storage.mjs';
import {initHudSubpageFormats, initHudSubpageHeader, initHudSubpageImmersive} from './hud-subpage.mjs?v=7';
import {initLaneCamera} from './lane-camera.mjs?v=2';
import {bindHudRangeNumber} from './hud-range.mjs?v=4';
import {initLaneExport} from './lane-export.mjs?v=3';
import {easeLaneMotion, renderLanes} from './lane-render.mjs?v=3';

const states = {
  recognition: {label: '识别车道线', description: '两侧显示常规车道线颜色'},
  left: {label: '左侧压线', description: '左侧车道线显示提醒颜色', approachLabel: '正在向左偏移', approachDescription: '左侧车道线逐渐过渡到提醒颜色', shift: 1},
  right: {label: '右侧压线', description: '右侧车道线显示提醒颜色', approachLabel: '正在向右偏移', approachDescription: '右侧车道线逐渐过渡到提醒颜色', shift: -1},
  lcc: {label: 'LCC 已启动', description: '两侧车道线显示 LCC 颜色'},
  straight: {label: '直行', description: '两侧车道线为直线', approachLabel: '正在出弯回正'},
  'curve-left': {label: '左弯', description: '两侧车道线向左弯曲', approachLabel: '正在进入左弯', curve: -1},
  'curve-right': {label: '右弯', description: '两侧车道线向右弯曲', approachLabel: '正在进入右弯', curve: 1}
};
const colors = {recognition: '#0787ff', warning: '#ffba2b', lcc: '#4ab1ff'};
const colorStorageKey = 'lane-line-colors-v1';
try {
  const saved = JSON.parse(hudPreferences.getItem(colorStorageKey));
  for (const name of Object.keys(colors)) {
    if (/^#[0-9a-f]{6}$/i.test(saved?.[name])) colors[name] = saved[name];
  }
} catch {}

const lateralMoveMs = 1200;
const curveMs = 1500;
const curveMode = new URLSearchParams(location.search).get('scene') === 'curve';
const get = id => document.getElementById(id);
const canvas = get('scene-canvas');
const context = canvas.getContext('2d', {alpha: false});
const status = get('lane-status');
const stateLabel = get('lane-current-state');
const remaining = get('lane-remaining');
const progress = get('lane-progress');
const pauseAfter = get('pause-on-departure');
const resumeButton = get('lane-resume');
const resumeControl = get('lane-resume-control');
const buttons = [...document.querySelectorAll('[data-lane-state]')];
const demoStorageKey = 'lane-departure-demo-v1';
const durationFields = [...document.querySelectorAll('.lane-duration input')];
try {
  const saved = JSON.parse(hudPreferences.getItem(demoStorageKey));
  pauseAfter.checked = saved?.pauseAfter === true;
  for (const field of durationFields) {
    if (Number.isFinite(saved?.durations?.[field.id])) field.value = saved.durations[field.id];
    if (!field.validity.valid) field.value = field.defaultValue;
  }
} catch {}
function saveDemo() {
  const durations = Object.fromEntries(durationFields.map(field => [
    field.id, field.validity.valid ? field.valueAsNumber : Number(field.defaultValue)
  ]));
  try { hudPreferences.setItem(demoStorageKey, JSON.stringify({durations, pauseAfter: pauseAfter.checked})); } catch {}
}
for (const field of durationFields) field.addEventListener('change', saveDemo);
const lineWidthInput = get('lane-width');
const widthStorageKey = 'lane-line-width-v1';
const minLineWidth = Number(lineWidthInput.min);
const maxLineWidth = Number(lineWidthInput.max);
try {
  const saved = Number(hudPreferences.getItem(widthStorageKey));
  if (saved >= minLineWidth && saved <= maxLineWidth) lineWidthInput.value = saved;
} catch {}
const syncWidthNumber = bindHudRangeNumber(lineWidthInput);
function syncLineWidth() {
  const width = lineWidthInput.valueAsNumber;
  lineWidthInput.setAttribute('aria-valuetext', `${width}%`);
  lineWidthInput.style.setProperty('--range-fill', `${(width - minLineWidth) / (maxLineWidth - minLineWidth) * 100}%`);
  syncWidthNumber();
}
syncLineWidth();
lineWidthInput.addEventListener('input', () => {
  syncLineWidth();
  try { hudPreferences.setItem(widthStorageKey, lineWidthInput.value); } catch {}
  draw();
});
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const getCamera = initLaneCamera(get('lane-camera-controls'), curveMode ? 'curve' : 'departure', draw);
let visual = {key: 'recognition', shift: 0, curve: 0};
let playback;
let frameRequest = 0;
let lastAnimation = curveMode ? 'curve-left' : 'right';

function draw() {
  renderLanes(context, getCamera(), visual, colors, {lineWidth: lineWidthInput.valueAsNumber});
  const {key} = visual;
  status.style.setProperty('--lane-accent', states[key].shift ? colors.warning : key === 'lcc' ? colors.lcc : colors.recognition);
}

function captureScene() {
  const key = lastAnimation;
  const {shift = 0, curve = 0, label} = states[key];
  const activeButton = buttons.find(button => button.dataset.laneState === key);
  const duration = get(activeButton?.dataset.duration);
  const hold = curve ? 1000 : (duration.validity.valid ? duration.valueAsNumber : Number(duration.defaultValue)) * 1000;
  const movement = curve ? curveMs : shift ? lateralMoveMs : 0;
  const endHold = movement + hold;
  const idle = curveMode ? 'straight' : 'recognition';
  const clip = {
    key, label: curve ? `${label} · 进弯至出弯` : `${label} · 完整演示`,
    durationMs: endHold + movement,
    sample(elapsed) {
      if (elapsed < movement) {
        const amount = easeLaneMotion(elapsed / movement);
        return {key: idle, shift: shift * amount, curve: curve * amount};
      }
      if (elapsed < endHold) return {key, shift, curve};
      if (!movement) return {key: idle, shift: 0, curve: 0};
      const amount = 1 - easeLaneMotion((elapsed - endHold) / movement);
      return {key: idle, shift: shift * amount, curve: curve * amount};
    }
  };
  return {
    clip, visual, view: getCamera(), colors: {...colors}, lineWidth: lineWidthInput.valueAsNumber,
    width: canvas.width, height: canvas.height, name: curveMode ? 'hud-lane-curve' : 'hud-lane-departure'
  };
}

function startPlayback(key, seconds, now) {
  const {shift = 0, curve = 0} = states[key];
  const movement = curveMode ? curveMs : Math.abs(visual.shift - shift) * lateralMoveMs;
  const moveMs = reducedMotion.matches || (visual.shift === shift && visual.curve === curve) ? 0 : movement;
  const holdMs = seconds * 1000;
  // Hold the warning color for the configured time after the lateral movement.
  const holdStart = now + (shift ? moveMs : 0);
  playback = {key, from: visual, start: now, moveMs, holdStart, holdMs, pauseOnArrival: !!shift && pauseAfter.checked, pausedAt: null};
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.laneState === key));
}

function frame(now) {
  frameRequest = 0;
  if (playback.pauseOnArrival && now >= playback.holdStart) {
    playback.pausedAt = playback.holdStart;
    playback.pauseOnArrival = false;
  }
  if (playback.pausedAt === null && playback.holdMs && now >= playback.holdStart + playback.holdMs) {
    startPlayback('recognition', 0, now);
  }
  const {key, from, start, moveMs, holdStart, holdMs, pausedAt} = playback;
  const target = states[key];
  const fraction = moveMs ? Math.min(1, Math.max(0, (now - start) / moveMs)) : 1;
  const eased = easeLaneMotion(fraction);
  const shift = from.shift + ((target.shift ?? 0) - from.shift) * eased;
  const curve = from.curve + ((target.curve ?? 0) - from.curve) * eased;
  const approaching = !!target.shift && now < holdStart;
  const turning = curveMode && fraction < 1;
  const paused = pausedAt !== null;
  const lineState = approaching ? 'recognition' : key;
  if (visual.key !== lineState || visual.shift !== shift || visual.curve !== curve) {
    visual = {key: lineState, shift, curve};
    draw();
  }
  const displayState = approaching ? `${key}-approach` : turning ? `${key}-moving` : key;
  if (status.dataset.state !== displayState || status.dataset.paused !== String(paused)) {
    const label = approaching || turning ? target.approachLabel : paused ? `${target.label} · 已暂停` : target.label;
    const description = approaching ? target.approachDescription : turning ? '车道线弧度正在变化' : target.description;
    status.dataset.state = displayState;
    status.dataset.paused = String(paused);
    stateLabel.textContent = label;
    canvas.setAttribute('aria-label', `${label}，${description}`);
  }
  const hasCountdown = holdMs > 0 && !approaching;
  resumeControl.hidden = !paused;
  remaining.hidden = progress.hidden = !hasCountdown;
  if (hasCountdown) {
    const left = Math.min(holdMs, holdStart + holdMs - (pausedAt ?? now));
    const label = `${(Math.ceil(left / 100) / 10).toFixed(1)} 秒`;
    if (remaining.textContent !== label) remaining.textContent = label;
    progress.value = 1 - left / holdMs;
  }
  if (fraction < 1 || (holdMs && !paused)) frameRequest = requestAnimationFrame(frame);
}

function updatePlayback(now) {
  cancelAnimationFrame(frameRequest);
  frame(now);
}

function resumePlayback(now) {
  if (playback.pausedAt === null) return;
  playback.holdStart += now - playback.pausedAt;
  playback.pausedAt = null;
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    const input = get(button.dataset.duration);
    if (input && !input.reportValidity()) return;
    const now = performance.now();
    const key = button.dataset.laneState;
    if (key !== 'straight') lastAnimation = key;
    startPlayback(key, input?.valueAsNumber ?? 0, now);
    updatePlayback(now);
  });
}

pauseAfter.addEventListener('change', () => {
  saveDemo();
  if (!states[playback.key].shift) return;
  const now = performance.now();
  playback.pauseOnArrival = pauseAfter.checked && now < playback.holdStart;
  if (!pauseAfter.checked) resumePlayback(now);
  else if (playback.pausedAt === null && now >= playback.holdStart && now < playback.holdStart + playback.holdMs) {
    playback.pausedAt = now;
  }
  updatePlayback(now);
});

resumeButton.addEventListener('click', () => {
  const now = performance.now();
  resumePlayback(now);
  updatePlayback(now);
  pauseAfter.focus({preventScroll: true});
});

for (const row of document.querySelectorAll('[data-lane-color]')) {
  const name = row.dataset.laneColor;
  const picker = row.querySelector('input[type="color"]');
  const hex = row.querySelector('input[type="text"]');
  const setColor = value => {
    colors[name] = picker.value = value;
    syncHex(value);
    try { hudPreferences.setItem(colorStorageKey, JSON.stringify(colors)); } catch {}
    draw();
  };
  const syncHex = bindHexColor(hex, setColor);
  picker.value = colors[name];
  syncHex(colors[name]);
  picker.addEventListener('input', () => setColor(picker.value));
}

if (curveMode) {
  document.title = '弯道模拟 · AR-HUD编辑器';
  get('scene-title').textContent = '弯道模拟';
  get('departure-navigation').removeAttribute('aria-current');
  get('curve-navigation').setAttribute('aria-current', 'page');
  get('departure-controls').hidden = get('departure-note').hidden = true;
  for (const row of document.querySelectorAll('[data-departure-only]')) row.hidden = true;
  get('curve-controls').hidden = false;
}

initHudSubpageFormats(get('lane-dimensions'), ({width, height}) => {
  canvas.width = width;
  canvas.height = height;
  draw();
}, {storageKey: `lane-format-${curveMode ? 'curve' : 'departure'}-v1`});
initHudSubpageHeader();
initHudSubpageImmersive(canvas);

const initTime = performance.now();
startPlayback(curveMode ? 'straight' : 'recognition', 0, initTime);
frame(initTime);
draw();
const downloadButton = get('download');
initLaneExport(downloadButton, captureScene);
downloadButton.disabled = false;
