import {carpetView} from './hud-camera-view.mjs';
import {cameraLimits, readCarpetCamera, saveCarpetCamera, watchCarpetCamera} from './hud-carpet-camera.mjs';
import {hudModuleKey, readHudModuleSettings} from './hud-storage.mjs';
import {bindHexColor, normalizeOpacity} from './hud-hex.mjs';
import {blueRoadColor, waveguideView} from './hud-blue-road.mjs';
import {bindHudRangeNumber} from './hud-range.mjs';
import {departureWarningDefaults} from './hud-departure-warning.mjs';
import {bindSavedViews} from './hud-saved-views.mjs';

const cameraFields = [
  ['yaw', '水平角', -180, 180, 0, '°'],
  ['pitch', '俯角', 4, 88, 23, '°'],
  ['distance', '相机距离', 5, 100, 24, ' m'],
  ['fov', '视野角', 20, 85, 38, '°'],
  ['ahead', '向前看', -10, 35, 7, ' m']
];
const defaultView = Object.fromEntries(cameraFields.map(([key, , , , value]) => [key, value]));
const previousWaveguideView = {yaw: 0, pitch: 22, distance: 14, fov: 36, ahead: 5.6};
const guideStartField = ['startOffset', '光带起点偏移', -1.5, 30, 0, ' m', .1];
const guideFields = [
  ['width', '宽度', .2, 3.6, 1.4, ' m', .1],
  ['length', '长度', 4, 110, 32, ' m', 1],
  guideStartField
];
const opacityField = (key, name) => [key, name, 0, 100, 100, '%', 1, '不透明度'];
const defaultGuide = {width: 1.4, length: 32, startOffset: 0, extended: false, gradient: false, far: '#72eaff', leftEdge: null, rightEdge: null,
  nearOpacity: 100, farOpacity: 100, nearPosition: 0, farPosition: 100, gradientSpace: 'screen'};
const maxGuideStartOffset = guide => Math.min(guideStartField[3], guide.length - 1);
const defaultLaneColor = '#48a9ff';
const defaultLaneOpacity = 38;
const defaultMarking = {base: null, highlight: blueRoadColor, center: null, width: 100, baseOpacity: 100, highlightOpacity: 100, centerOpacity: 100};
const isHex = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);

function normalizeSettings(saved, linkedView = false) {
  const view = {...defaultView};
  for (const [key, , min, max] of cameraFields) {
    const value = saved?.view?.[key];
    if (Number.isFinite(value)) view[key] = Math.min(max, Math.max(min, value));
  }
  if (saved?.customCamera === true && Object.entries(previousWaveguideView).every(([key, value]) => saved.view?.[key] === value)) {
    Object.assign(view, waveguideView);
  }
  const colors = {};
  const laneOpacity = {};
  for (const [key, value] of Object.entries(saved?.colors ?? {})) {
    if (!/^\d{2}:\d:(?:[0-9]|1[01])$/.test(key) || !isHex(value)) continue;
    colors[key] = value;
    laneOpacity[key] = normalizeOpacity(saved?.laneOpacity?.[key], defaultLaneOpacity);
  }
  const marking = {
    base: isHex(saved?.marking?.base) ? saved.marking.base : null,
    highlight: isHex(saved?.marking?.highlight) ? saved.marking.highlight : blueRoadColor,
    center: isHex(saved?.marking?.center) ? saved.marking.center : null,
    width: Number.isFinite(saved?.marking?.width) ? Math.min(300, Math.max(25, saved.marking.width)) : defaultMarking.width,
    baseOpacity: normalizeOpacity(saved?.marking?.baseOpacity),
    highlightOpacity: normalizeOpacity(saved?.marking?.highlightOpacity),
    centerOpacity: normalizeOpacity(saved?.marking?.centerOpacity, normalizeOpacity(saved?.marking?.baseOpacity))
  };
  const savedGuide = saved?.guide;
  const oldDefaultStops = savedGuide?.gradientSpace !== 'screen' && savedGuide?.nearPosition === 6 && savedGuide.farPosition === 55;
  const nearPosition = Math.min(99, normalizeOpacity(oldDefaultStops ? null : savedGuide?.nearPosition, defaultGuide.nearPosition));
  const farPosition = Math.max(nearPosition + 1, normalizeOpacity(oldDefaultStops ? null : savedGuide?.farPosition, defaultGuide.farPosition));
  const guide = {...defaultGuide, extended: savedGuide?.extended === true, gradient: saved?.guide?.gradient === true, nearPosition, farPosition,
    nearOpacity: normalizeOpacity(saved?.guide?.nearOpacity), farOpacity: normalizeOpacity(saved?.guide?.farOpacity)};
  for (const [key, , min, max] of guideFields) {
    const value = saved?.guide?.[key];
    if (Number.isFinite(value)) guide[key] = Math.min(max, Math.max(min, value));
  }
  guide.startOffset = Math.min(guide.startOffset, maxGuideStartOffset(guide));
  for (const key of ['far', 'leftEdge', 'rightEdge']) {
    if (typeof savedGuide?.[key] === 'string' && /^#[\da-f]{6}$/i.test(savedGuide[key])) guide[key] = savedGuide[key];
  }
  const starts = {};
  for (const key of ['road', 'elevated', 'ramp', 'junction', 'carpetJunction', 'parking']) {
    const start = saved?.starts?.[key];
    if (start && Number.isFinite(start.distance)) {
      starts[key] = {distance: Math.round(start.distance), lane: Number.isInteger(start.lane) && start.lane >= 0 ? start.lane : null};
    }
  }
  const preset = ['blueRoad', 'carpet'].includes(saved?.preset) ? saved.preset : saved?.carpet === true ? 'carpet' : null;
  const junction = {
    threeLanes: saved?.junction?.threeLanes === true,
    truck: saved?.junction?.truck === true,
    crossroadsFromRest: saved?.junction?.crossroadsFromRest === true,
    carpetFromRest: saved?.junction?.carpetFromRest === true,
    signalFromRest: saved?.junction?.signalFromRest === true
  };
  const departureWarning = {...departureWarningDefaults};
  for (const key of ['blue', 'yellow', 'red']) {
    if (isHex(saved?.departureWarning?.[key])) departureWarning[key] = saved.departureWarning[key];
  }
  if (typeof saved?.departureWarning?.flash === 'boolean') departureWarning.flash = saved.departureWarning.flash;
  const route = {
    change: saved?.route?.change !== false, direction: saved?.route?.direction === 'right' ? 'right' : 'left',
    arrive: saved?.route?.arrive === true, icon: saved?.route?.icon === true,
    stop: Number.isFinite(saved?.route?.stop) ? Math.max(3, Math.min(30, saved.route.stop)) : 10.5
  };
  return {route, ego: saved?.ego !== false, follow: saved?.follow === true, customCamera: saved?.customCamera === true && !linkedView, preset, beamOnly: saved?.beamOnly === true, sameDirectionOnly: saved?.sameDirectionOnly === true, colors, laneOpacity, marking, view, guide, starts, junction, departureWarning};
}

function slider([key, name, min, max, fallback, unit, step = 1, labelText = name], values, prefix, change) {
  const label = document.createElement('label');
  const title = document.createElement('span');
  const input = document.createElement('input');
  label.className = 'traffic-field';
  title.textContent = labelText;
  input.type = 'range';
  input.id = `${prefix}-${key}`;
  input.setAttribute('aria-label', name);
  input.min = min;
  input.max = max;
  input.step = step;
  label.append(title, input);
  const syncNumber = bindHudRangeNumber(input, {fallback, unit});
  const sync = () => {
    input.value = values[key];
    input.style.setProperty('--range-fill', `${(input.valueAsNumber - min) / (Number(input.max) - min) * 100}%`);
    input.setAttribute('aria-valuetext', `${values[key]}${unit}`);
    syncNumber();
  };
  input.addEventListener('input', () => {
    values[key] = input.valueAsNumber;
    sync();
    change();
  });
  sync();
  return {label, input, sync};
}

export function createHudControls(onChange, onSave) {
  const byId = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const moduleKey = hudModuleKey(query);
  const startsOnCarpet = ['elevated', 'carpet-junction'].includes(moduleKey);
  const stored = readHudModuleSettings(moduleKey);
  const linkedView = stored.query && query.has('view') && query.get('view') !== new URLSearchParams(stored.query).get('view');
  const settings = normalizeSettings(stored.controls, linkedView);
  if (startsOnCarpet) Object.assign(settings, readCarpetCamera());
  const panel = byId('hud-camera-controls');
  const junctionPanel = byId('hud-junction-controls');
  const lanePanel = byId('hud-lane-controls');
  const laneSelect = byId('hud-lane');
  const laneColor = byId('hud-lane-color');
  const laneReset = byId('hud-lane-reset');
  const cameraReset = byId('hud-camera-reset');
  const guidePanel = byId('hud-guide-controls');
  const gradient = byId('hud-guide-gradient');
  const extended = byId('hud-guide-extended');
  const farColor = byId('hud-guide-far');
  const farRow = byId('hud-guide-far-row');
  const startPanel = byId('hud-start-controls');
  const startLane = byId('hud-start-lane');
  const startDistance = byId('hud-start-distance');
  const sameDirection = byId('hud-same-direction-only');
  let laneGroup;
  let sameDirectionOnly;
  let startLayout;

  const change = (key, value) => {
    onChange(key, value);
    if (['view', 'customCamera', 'follow', 'presetCamera'].includes(key)) {
      savedViews.sync();
      if (settings.preset === 'carpet') saveCarpetCamera(settings);
    }
    onSave();
  };

  const departurePanel = byId('hud-departure-warning');
  const departurePlay = byId('hud-departure-play');
  const departureFlash = byId('hud-departure-flash');
  const departureColors = [['blue', '正常颜色'], ['yellow', '靠近颜色'], ['red', '压线颜色']].map(([key, label]) => {
    const row = document.createElement('div');
    row.className = 'hud-color-setting';
    const id = `hud-departure-${key}`;
    row.innerHTML = `<div class="hud-color-field"><label for="${id}-hex">${label}</label>
      <div class="hud-color-inputs"><input type="color" id="${id}" class="guidance-custom-color" aria-label="选择${label}">
      <input id="${id}-hex" type="text" class="hud-hex" maxlength="7" spellcheck="false"></div></div>`;
    byId('hud-departure-colors').append(row);
    const picker = row.querySelector('input[type="color"]');
    const update = color => { settings.departureWarning[key] = color; sync(); change('departureWarning'); };
    const syncHex = bindHexColor(row.querySelector('.hud-hex'), update);
    function sync() {
      picker.value = settings.departureWarning[key];
      syncHex(picker.value);
    }
    picker.addEventListener('input', () => update(picker.value));
    return sync;
  });
  function syncDepartureSettings() {
    departureFlash.checked = settings.departureWarning.flash;
    departureColors.forEach(sync => sync());
  }
  departureFlash.addEventListener('change', () => {
    settings.departureWarning.flash = departureFlash.checked;
    change('departureWarning');
  });
  syncDepartureSettings();

  function syncPreset() {
    extended.closest('label').hidden = settings.preset !== 'carpet';
    byId('hud-guide-edges').hidden = settings.preset !== 'carpet';
    byId('hud-ego').checked = settings.ego;
    byId('hud-beam-only').closest('label').hidden = settings.preset !== 'carpet';
    byId('hud-marking-highlight-row').hidden = settings.preset !== 'blueRoad';
  }
  function syncLaneDemo({scene, presetDirection, presetRightTurn, status, laneChange}, roadworks, ready) {
    departurePanel.hidden = scene !== 'road' || Boolean(roadworks) || presetRightTurn ||
      Boolean(laneChange && laneChange.direction !== 'straight');
    departurePlay.disabled = !ready || status === 'playing' || status === 'paused';
    const note = byId('hud-lane-demo-note');
    const show = settings.preset && ['road', 'ramp'].includes(scene) && status === 'idle' && !presetDirection && !presetRightTurn;
    note.hidden = !show;
    if (show) {
      const side = settings.preset === 'carpet' ? '左' : '右';
      const message = roadworks ? '当前道路施工，播放原场景动画。' : `变道演示需要起始车道的${side}侧有可用车道。`;
      if (note.textContent !== message) note.textContent = message;
    }
  }

  const controls = [['hud-ego', 'ego'], ['hud-follow', 'follow'], ['hud-camera', 'customCamera'], ['hud-beam-only', 'beamOnly'],
    [sameDirection.id, 'sameDirectionOnly']];
  const junctionControls = [['hud-junction-three-lanes', 'threeLanes'], ['hud-junction-truck', 'truck']];
  for (const [id, key] of controls) {
    const input = byId(id);
    input.checked = settings[key];
    input.addEventListener('change', () => {
      settings[key] = input.checked;
      panel.hidden = !settings.customCamera;
      change(key);
    });
  }
  panel.hidden = !settings.customCamera;
  for (const [id, key] of junctionControls) {
    const input = byId(id);
    input.checked = settings.junction[key];
    input.addEventListener('change', () => {
      settings.junction[key] = input.checked;
      change('junction');
    });
  }

  const cameraSliders = cameraFields.map(([key, label, min, max, fallback, unit]) =>
    slider([key, label, min, max, () => settings.preset === 'carpet' ? carpetView[key] : fallback, unit],
      settings.view, 'hud-camera', () => change('view')));
  function syncCameraRanges(carpet) {
    cameraFields.forEach(([key, , min, max, , , step = 1], index) => {
      const input = cameraSliders[index].input;
      [input.min, input.max, input.step] = carpet ? cameraLimits[key] : [min, max, step];
      cameraSliders[index].sync();
    });
  }
  syncCameraRanges(startsOnCarpet);
  cameraReset.before(...cameraSliders.map(control => control.label));
  byId('hud-preset-camera').addEventListener('click', () => change('presetCamera', 'dualFocal'));
  byId('hud-preset-camera-waveguide').addEventListener('click', () => change('presetCamera', 'waveguide'));
  const savedViews = bindSavedViews(settings, cameraFields.map(([key, label, , , fallback, unit]) =>
    [key, label, cameraLimits[key][0], cameraLimits[key][1], fallback, unit]), saved => {
    byId('hud-follow').checked = settings.follow = saved.follow;
    change('presetCamera', saved);
  });

  cameraReset.addEventListener('click', () => {
    Object.assign(settings.view, settings.preset === 'carpet' ? carpetView : defaultView);
    cameraSliders.forEach(control => control.sync());
    change('view');
  });

  watchCarpetCamera(camera => {
    if (settings.preset !== 'carpet') return;
    Object.assign(settings.view, camera.view);
    byId('hud-camera').checked = settings.customCamera = camera.customCamera;
    byId('hud-follow').checked = settings.follow = camera.follow;
    panel.hidden = !settings.customCamera;
    cameraSliders.forEach(control => control.sync());
    savedViews.sync();
    onChange('follow');
  });

  const selectedLane = () => `${laneGroup}:${laneSelect.value}`;
  const laneValues = {opacity: defaultLaneOpacity};
  const laneOpacity = slider(['opacity', '车道填色不透明度', 0, 100, defaultLaneOpacity, '%', 1, '不透明度'], laneValues, 'hud-lane', () => {
    const key = selectedLane();
    settings.colors[key] ??= defaultLaneColor;
    settings.laneOpacity[key] = laneValues.opacity;
    syncColor();
    change('colors');
  });
  byId('hud-lane-color-setting').append(laneOpacity.label);
  const updateLaneColor = color => {
    settings.colors[selectedLane()] = color;
    syncColor();
    change('colors');
  };
  const syncLaneHex = bindHexColor(byId('hud-lane-hex'), updateLaneColor);
  const syncColor = () => {
    const color = settings.colors[selectedLane()];
    laneColor.value = color ?? defaultLaneColor;
    syncLaneHex(laneColor.value);
    laneReset.disabled = !color;
    laneValues.opacity = settings.laneOpacity[selectedLane()] ?? defaultLaneOpacity;
    laneOpacity.sync();
  };
  laneSelect.addEventListener('change', syncColor);
  laneColor.addEventListener('input', () => updateLaneColor(laneColor.value));
  laneReset.addEventListener('click', () => {
    delete settings.colors[selectedLane()];
    delete settings.laneOpacity[selectedLane()];
    syncColor();
    change('colors');
  });

  const marking = settings.marking;
  const centerRow = byId('hud-marking-center-row');
  const centerPicker = byId('hud-marking-center-color');
  const centerReset = byId('hud-marking-center-reset');
  let defaultCenterColor;
  function syncCenterColor() {
    centerRow.hidden = !defaultCenterColor;
    if (!defaultCenterColor) return;
    centerPicker.value = marking.center ?? marking.base ?? defaultCenterColor;
    syncCenterHex(centerPicker.value);
    centerReset.disabled = !marking.center;
  }
  function updateCenterColor(color) {
    marking.center = color;
    syncCenterColor();
    change('marking');
  }
  const syncCenterHex = bindHexColor(byId('hud-marking-center-hex'), updateCenterColor);
  centerPicker.addEventListener('input', () => updateCenterColor(centerPicker.value));
  centerReset.addEventListener('click', () => updateCenterColor(defaultMarking.center));

  const markingColors = ['base', 'highlight'].map(key => {
    const picker = byId(`hud-marking-${key}-color`);
    const update = color => {
      marking[key] = color;
      picker.value = color;
      syncHex(color);
      if (key === 'base' && !marking.center) syncCenterColor();
      change('marking');
    };
    const syncHex = bindHexColor(byId(`hud-marking-${key}-hex`), update);
    picker.addEventListener('input', () => update(picker.value));
    return () => { picker.value = marking[key] ?? '#fafcff'; syncHex(picker.value); };
  });
  const markingWidth = slider(['width', '标线粗细', 25, 300, 100, '%', 5], marking, 'hud-marking', () => change('marking'));
  byId('hud-marking-values').append(markingWidth.label);
  const markingOpacity = [['base', '普通标线'], ['highlight', '高亮标线'], ['center', '中线']].map(([key, title]) => {
    const control = slider(opacityField(`${key}Opacity`, `${title}不透明度`), marking, 'hud-marking', () => change('marking'));
    const row = byId(`hud-marking-${key}-row`);
    if (key === 'center') centerReset.before(control.label);
    else row.append(control.label);
    return control;
  });
  markingColors.forEach(sync => sync());
  byId('hud-marking-reset').addEventListener('click', () => {
    Object.assign(marking, defaultMarking);
    markingColors.forEach(sync => sync());
    syncCenterColor();
    markingWidth.sync();
    markingOpacity.forEach(control => control.sync());
    change('marking');
  });

  const [guideWidth, guideLength, guideStart] = guideFields.map(field => slider(field, settings.guide, 'hud-guide', () => {
    if (field[0] === 'length') syncGuideStart();
    change('guide');
  }));
  const guideSliders = [guideWidth, guideLength];
  const syncGuideStart = () => {
    const guide = settings.guide;
    const max = maxGuideStartOffset(guide);
    guideStart.input.max = max;
    guide.startOffset = Math.min(guide.startOffset, max);
    guideStart.sync();
  };
  byId('hud-guide-values').append(...guideSliders.map(control => control.label), guideStart.label);
  const stopSliders = [];
  for (const [end, title] of [['near', '近端'], ['far', '远端']]) {
    const opacity = slider(opacityField(`${end}Opacity`, `${title}不透明度`), settings.guide, 'hud-guide', () => change('guide'));
    const key = `${end}Position`;
    const guide = settings.guide;
    const stop = slider([key, `${title}渐变位置`, 0, 100, defaultGuide[key], '%'], guide, 'hud-guide', () => {
      // Keep the endpoints ordered while leaving the other handle where it was.
      if (end === 'near') guide.nearPosition = Math.min(guide.nearPosition, guide.farPosition - 1);
      else guide.farPosition = Math.max(guide.farPosition, guide.nearPosition + 1);
      stop.sync();
      change('guide');
    });
    stop.label.classList.add('hud-guide-stop');
    const row = byId(`hud-guide-${end}-row`);
    row.querySelector('.hud-color-field').after(opacity.label, stop.label);
    guideSliders.push(opacity, stop);
    stopSliders.push(stop);
  }
  const updateFarColor = color => {
    settings.guide.far = color;
    farColor.value = color;
    syncFarHex(color);
    change('guide');
  };
  const syncFarHex = bindHexColor(byId('hud-guide-far-hex'), updateFarColor);
  const edgeControls = ['leftEdge', 'rightEdge'].map(key => {
    const picker = byId('hud-guide-' + key);
    const update = color => {
      settings.guide[key] = color;
      sync();
      change('guide');
    };
    const syncHex = bindHexColor(byId(picker.id + '-hex'), update);
    picker.addEventListener('input', () => update(picker.value));
    function sync() {
      picker.value = settings.guide[key] ?? '#8ff5ff';
      syncHex(settings.guide[key] ?? '');
    }
    return sync;
  });
  byId('hud-edge-reset').addEventListener('click', () => {
    settings.guide.leftEdge = settings.guide.rightEdge = null;
    edgeControls.forEach(sync => sync());
    change('guide');
  });
  const syncGradient = () => {
    farRow.hidden = !settings.guide.gradient;
    byId('hud-guide-position-note').hidden = !settings.guide.gradient;
    stopSliders.forEach(control => { control.label.hidden = !settings.guide.gradient; });
    byId('hud-guide-near-label').textContent = settings.guide.gradient ? '近端颜色' : '引导线颜色';
    byId('hud-guide-nearOpacity').setAttribute('aria-label', settings.guide.gradient ? '近端不透明度' : '引导线不透明度');
  };
  const syncGuide = () => {
    extended.checked = settings.guide.extended;
    gradient.checked = settings.guide.gradient;
    syncGradient();
    syncGuideStart();
    farColor.value = settings.guide.far;
    syncFarHex(settings.guide.far);
    edgeControls.forEach(sync => sync());
    guideSliders.forEach(control => control.sync());
  };
  syncGuide();
  extended.addEventListener('change', () => {
    settings.guide.extended = extended.checked;
    change('guide');
  });
  gradient.addEventListener('change', () => {
    settings.guide.gradient = gradient.checked;
    syncGradient();
    change('guide');
  });
  farColor.addEventListener('input', () => updateFarColor(farColor.value));
  byId('hud-guide-reset').addEventListener('click', () => {
    Object.assign(settings.guide, defaultGuide);
    syncGuide();
    change('guide');
  });

  const syncStart = () => {
    const start = settings.starts[startLayout.key];
    startDistance.value = Math.min(startLayout.max, Math.max(startLayout.min, start?.distance ?? 0));
    if (startLayout.count) startLane.value = Math.min(start?.lane ?? startLayout.defaultLane, startLayout.count - 1);
  };
  const applyStart = (force = false) => {
    if (!startLayout || !startDistance.reportValidity() || !Number.isFinite(startDistance.valueAsNumber)) return;
    const distance = startDistance.valueAsNumber;
    const lane = startLayout.count ? Number(startLane.value) : null;
    const previous = settings.starts[startLayout.key];
    if (!force && previous?.distance === distance && previous.lane === lane) return;
    settings.starts[startLayout.key] = {distance, lane};
    change('start');
  };
  byId('hud-start-apply').addEventListener('click', () => applyStart(true));
  startDistance.addEventListener('change', () => applyStart());
  startDistance.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); applyStart(); }
  });
  byId('hud-start-reset').addEventListener('click', () => {
    if (!startLayout) return;
    delete settings.starts[startLayout.key];
    syncStart();
    change('start');
  });

  syncPreset();
  return {settings, syncLaneDemo,
  syncSceneView: savedViews.sceneChanged,
  restore(saved, preset, guide) {
    const next = normalizeSettings(saved);
    if (preset === 'carpet') Object.assign(next, readCarpetCamera());
    for (const key of ['view', 'guide', 'marking', 'departureWarning']) Object.assign(settings[key], next[key]);
    for (const key of ['route', 'ego', 'follow', 'customCamera', 'beamOnly', 'sameDirectionOnly', 'colors', 'laneOpacity', 'starts', 'junction']) settings[key] = next[key];
    settings.preset = preset;
    if (!saved?.guide) Object.assign(settings.guide, guide);
    for (const [id, key] of controls) byId(id).checked = settings[key];
    for (const [id, key] of junctionControls) byId(id).checked = settings.junction[key];
    panel.hidden = !settings.customCamera;
    syncCameraRanges(preset === 'carpet');
    markingColors.forEach(sync => sync());
    syncCenterColor();
    markingWidth.sync();
    markingOpacity.forEach(control => control.sync());
    syncDepartureSettings();
    if (laneGroup) syncColor();
    if (startLayout) syncStart();
    syncGuide();
    syncPreset();
    savedViews.sync();
  },
  syncJunction(active) {
    junctionPanel.hidden = !active;
  },
  syncCenterMarking(color) {
    if (defaultCenterColor === color) return;
    defaultCenterColor = color;
    syncCenterColor();
  },
  showSceneLayers() {
    if (!settings.beamOnly || settings.preset !== 'carpet') return;
    byId('hud-beam-only').checked = settings.beamOnly = false;
  },
  usePresetCamera(view) {
    Object.assign(settings.view, view);
    cameraSliders.forEach(control => control.sync());
    byId('hud-camera').checked = settings.customCamera = true;
    panel.hidden = false;
  }, useSceneCamera() {
    const input = byId('hud-camera');
    if (!input.checked) return;
    input.checked = false;
    settings.customCamera = false;
    if (settings.preset === 'carpet') saveCarpetCamera(settings);
    panel.hidden = true;
    savedViews.sync();
    onSave();
  },
  applyRoadPreset(key, guide) {
    settings.preset = key;
    Object.assign(settings.guide, guide);
    syncGuide();
    syncPreset();
  }, syncGuide(supported) { guidePanel.hidden = !supported; }, syncStart(layout) {
    if (layout?.key === startLayout?.key && layout?.count === startLayout?.count && layout?.max === startLayout?.max &&
        layout?.defaultLane === startLayout?.defaultLane) return;
    startLayout = layout;
    startPanel.hidden = !layout;
    if (!layout) return;
    byId('hud-start-lane-row').hidden = !layout.count;
    const directionNote = ['junction', 'carpetJunction'].includes(layout.key) ? '从接近路口的位置算起，正值向前。' : '正值向前，负值向后。';
    byId('hud-start-note').textContent = `${directionNote}按 Enter 或离开输入框应用偏移。`;
    startDistance.min = layout.min;
    startDistance.max = layout.max;
    startLane.replaceChildren(...Array.from({length: layout.count ?? 0}, (_, i) => new Option(`第 ${i + 1} 车道（行驶方向）`, i)));
    syncStart();
  }, syncLanes(layout) {
    if (laneGroup === layout?.key && sameDirectionOnly === layout?.sameDirectionOnly) return;
    laneGroup = layout?.key;
    sameDirectionOnly = layout?.sameDirectionOnly;
    sameDirection.closest('label').hidden = !layout?.road;
    lanePanel.hidden = !layout;
    if (!layout) return;
    const previous = laneSelect.value;
    const options = layout.road
      ? layout.lanes.filter(lane => !sameDirectionOnly || !lane.opposite).map(lane =>
        new Option(`第 ${lane.number} 车道（${lane.opposite ? '对向' : '同向'}）`, lane.colorIndex))
      : Array.from({length: layout.count}, (_, i) => new Option(`第 ${i + 1} 车道${i === 0 ? '（最左）' : ''}`, i));
    laneSelect.replaceChildren(...options);
    if (options.some(option => option.value === previous)) laneSelect.value = previous;
    else if (layout.road) laneSelect.value = layout.lanes.find(lane => !lane.opposite).colorIndex;
    syncColor();
  }};
}
