import {bindHudRange} from './hud-range.mjs?v=5';
import {bindHexColor} from './hud-hex.mjs';
import {hudPreferences} from './hud-storage.mjs';
import {loadArrivalSvg, maxSvgBytes} from './arrival-svg.mjs?v=3';
import {defaultStartDistance} from './arrival-motion.mjs?v=3';

export function bindArrivalSettings({saved, save, draw, seek, setAppearance, setIcon, arrivalColor,
  arrivalThickness, defaultDepthColor, road, updateRoad = () => {}}) {
  const get = id => document.getElementById(id);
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
  const defaults = {color: arrivalColor, depthColor: null, glowColor: null, size: 100, startDistance: defaultStartDistance, rotationX: 0, rotationY: 0, rotation: 0,
    thickness: arrivalThickness, side: 'right', showRoad: false, steadyGlow: false, flash: true, jump: true, originalColor: false};
  const appearance = {...defaults};
  const svgKey = 'arrival-icon-svg-v1';
  const svgHint = svgStatus.textContent;
  const savedAppearance = saved?.appearance;
  if (/^#[0-9a-f]{6}$/i.test(savedAppearance?.color)) appearance.color = savedAppearance.color;
  if (/^#[0-9a-f]{6}$/i.test(savedAppearance?.depthColor)) appearance.depthColor = savedAppearance.depthColor;
  if (/^#[0-9a-f]{6}$/i.test(savedAppearance?.glowColor)) appearance.glowColor = savedAppearance.glowColor;
  if (savedAppearance?.side === 'left') appearance.side = 'left';
  for (const setting of ['showRoad', 'steadyGlow', 'flash', 'jump', 'originalColor']) {
    if (typeof savedAppearance?.[setting] === 'boolean') appearance[setting] = savedAppearance[setting];
  }

  let uploadedSvg;
  let svgRevision = 0;
  let pendingSvg;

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
    if (road) road.checked = appearance.showRoad;
    steadyGlow.checked = appearance.steadyGlow;
    flash.checked = appearance.flash;
    flash.disabled = appearance.steadyGlow;
    jump.checked = appearance.jump;
    svgColor.checked = appearance.originalColor;
    colorInput.disabled = colorHex.disabled = Boolean(uploadedSvg && appearance.originalColor);
    for (const button of sideButtons) button.setAttribute('aria-pressed', String(button.dataset.arrivalSide === appearance.side));
    setAppearance(appearance);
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
  road?.addEventListener('change', () => {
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
    setIcon(uploadedSvg?.picture);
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

  function restore() {
    pendingSvg = applySvg(() => {
      const stored = JSON.parse(hudPreferences.getItem(svgKey));
      return typeof stored?.name === 'string' && typeof stored?.source === 'string' ? stored : null;
    }, false);
  }
  return {appearance, restore, svgKey, svgSettings, get pending() { return pendingSvg; },
    get picture() { return uploadedSvg?.picture; }};
}
