import {screenFormats} from '../adas/screen-format.js';
import {maxSvgBytes} from './arrival-svg.mjs?v=2';

const type = 'ar-hud-project';
const version = 1;
export const maxHudProjectBytes = 2 * 1024 * 1024;
const own = Object.hasOwn;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const formatIds = screenFormats.map(format => format.id);
const moduleKeys = ['road', 'elevated', 'junction', 'signal', 'carpet-junction'];
const workspaceOptions = new Set([
  'aspect', 'scene', 'mode', 'lanes', 'view', 'position', 'lane', 'signal', 'carpet', 'turn', 'animation',
  'buildings', 'waterfront', 'trees', 'vehicle', 'roadworks', 'parkedCars',
  'model', 'paint', 'paintOpacity', 'finish', 'vehicleView', 'lighting', 'lightIntensity',
  'guidance', 'guideColor', 'traffic', 'trafficdensity', 'trafficspeed', 'trafficovertake', 'trafficgap', 'trafficvariation'
]);
const validWorkspaceScenes = ['01', '02', '03', '05', '08', '09', '12'];

export const hudProjectPages = Object.freeze({
  workspace: './',
  departure: './lane-departure.html',
  curve: './lane-departure.html?scene=curve',
  right: './ar-arrow.html',
  left: './ar-arrow.html?scene=left',
  'u-turn': './ar-arrow.html?scene=u-turn',
  arrival: './arrival-icon.html'
});

function workspaceSettings(value) {
  if (!record(value) || (value.controls != null && !record(value.controls))) return;
  if (value.query == null) return {controls: value.controls};
  if (typeof value.query !== 'string') return;
  const params = new URLSearchParams(value.query);
  if (!validWorkspaceScenes.includes(params.get('scene'))) return;
  const query = new URLSearchParams([...params].filter(([key]) => workspaceOptions.has(key))).toString();
  return {query, controls: value.controls};
}

function workspaceModules(value) {
  if (!record(value) || !record(value.modules)) return;
  const modules = {};
  for (const key of moduleKeys) {
    if (!own(value.modules, key)) continue;
    const setting = workspaceSettings(value.modules[key]);
    if (!setting?.query) return;
    modules[key] = setting;
  }
  const legacy = value.legacy == null ? undefined : workspaceSettings(value.legacy);
  if (value.legacy != null && !legacy) return;
  return {modules, legacy};
}

const formats = ['sr-screen-format', 'lane-format-departure-v1', 'lane-format-curve-v1',
  'ar-arrow-format-v1-right', 'ar-arrow-format-v1-left', 'ar-arrow-format-v1-u-turn'];
const strings = {
  ...Object.fromEntries(formats.map(key => [key, value => formatIds.includes(value)])),
  'sr-theme': value => ['light', 'dark'].includes(value),
  'sr-guidance-color': value => /^#[0-9a-f]{6}$/i.test(value),
  'lane-line-width-v1': value => Number.isFinite(Number(value)) && Number(value) > 0
};
const objects = [
  'carpet-camera-v1', 'preview-controls', 'sr-traffic', 'png-sequence',
  'lane-line-colors-v1', 'lane-camera-departure-v1', 'lane-camera-curve-v1', 'lane-departure-demo-v1',
  'ar-arrow-camera-v1', 'ar-arrow-position-v1', 'ar-arrow-position-v1-left', 'ar-arrow-position-v1-u-turn',
  'ar-arrow-guide-timing-v1', 'arrival-icon-v1', 'arrival-icon-v2'
];
const readers = {
  ...Object.fromEntries(objects.map(key => [key, value => record(value) ? value : undefined])),
  ...Object.fromEntries(Object.entries(strings).map(([key, valid]) => [key, value => typeof value === 'string' && valid(value) ? value : undefined])),
  'last-settings-v1': value => {
    const settings = workspaceSettings(value);
    return settings?.query ? settings : undefined;
  },
  'module-settings-v1': workspaceModules,
  'ar-arrow-guide-flash-v1': value => typeof value === 'boolean' ? value : undefined,
  'ar-arrow-glow-v1': value => typeof value === 'boolean' ? value : undefined,
  'arrival-icon-svg-v1': value => typeof value?.name === 'string' && typeof value.source === 'string' &&
    new Blob([value.source]).size <= maxSvgBytes ? {name: value.name, source: value.source} : undefined
};
const keys = Object.keys(readers);

export function hudProjectPage(pathname, search) {
  const name = pathname.split('/').at(-1);
  const scene = new URLSearchParams(search).get('scene');
  if (name === 'arrival-icon.html') return 'arrival';
  if (name === 'lane-departure.html') return scene === 'curve' ? 'curve' : 'departure';
  if (name === 'ar-arrow.html') return ['left', 'u-turn'].includes(scene) ? scene : 'right';
  return 'workspace';
}

export function collectHudProject(storage, page, currentSettings = {}) {
  const settings = {};
  for (const key of keys) {
    let value;
    try {
      if (own(currentSettings, key)) value = readers[key](currentSettings[key]);
      else {
        const raw = storage.getItem(key);
        if (raw == null) continue;
        value = readers[key](own(strings, key) ? raw : JSON.parse(raw));
      }
    }
    catch { continue; }
    if (value !== undefined) settings[key] = value;
  }
  return {type, version, page, settings};
}

export function parseHudProject(text, readCurrentSettings = () => ({})) {
  let project;
  try { project = JSON.parse(text); }
  catch { throw Error('JSON 格式不正确。'); }
  if (project?.type === 'ar-hud-arrival-preset') {
    if (project.version !== 1) throw Error('当前页面无法读取这个版本的图标预设。');
    const {aspect, view, appearance, svg} = project;
    if (!formatIds.includes(aspect) || !record(view) || !record(appearance) || svg === undefined) {
      throw Error('旧版图标预设缺少有效的设置。');
    }
    const settings = {...readCurrentSettings(), 'arrival-icon-v2': {aspect, view, appearance}};
    settings['carpet-camera-v1'] = {view, customCamera: true, follow: true};
    if (svg === null) delete settings['arrival-icon-svg-v1'];
    else settings['arrival-icon-svg-v1'] = svg;
    project = {type, version, page: 'arrival', settings};
  }
  if (project?.type !== type) throw Error('请选择「项目 JSON」导出的全局项目文件。');
  if (project.version !== version) throw Error('当前页面无法读取这个版本的项目文件。');
  if (!own(hudProjectPages, project.page) || !record(project.settings)) throw Error('项目缺少有效的模块设置。');
  const settings = {};
  for (const key of keys) {
    if (!own(project.settings, key)) continue;
    const value = readers[key](project.settings[key]);
    if (value === undefined) throw Error('项目中包含无效的模块设置。');
    settings[key] = value;
  }
  return {type, version, page: project.page, settings};
}

export function restoreHudProject(storage, {settings}) {
  const previous = keys.map(key => [key, storage.getItem(key)]);
  const applied = [];
  try {
    for (const [key, old] of previous) {
      const value = own(settings, key) ? own(strings, key) ? settings[key] : JSON.stringify(settings[key]) : null;
      if (value === old) continue;
      if (value === null) storage.removeItem(key);
      else storage.setItem(key, value);
      applied.push([key, old]);
    }
  } catch (error) {
    for (const [key, old] of applied.reverse()) {
      if (old === null) storage.removeItem(key);
      else storage.setItem(key, old);
    }
    throw error;
  }
}
