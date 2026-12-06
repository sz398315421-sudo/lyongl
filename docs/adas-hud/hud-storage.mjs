const lastSettingsKey = 'last-settings-v1';
const moduleSettingsKey = 'module-settings-v1';
const sceneOptions = ['lanes', 'view', 'guidance', 'guideColor', 'animation', 'turn',
  'traffic', 'trafficdensity', 'trafficspeed', 'trafficovertake', 'trafficgap', 'trafficvariation'];
const sharedOptions = ['aspect', 'mode', 'model', 'paint', 'paintOpacity', 'finish', 'vehicleView', 'lighting', 'lightIntensity'];
const canWrite = () => !globalThis.document?.documentElement.dataset.hudProjectImporting;

export const hudPreferences = {
  getItem(key) { return localStorage.getItem(`hud:${key}`); },
  setItem(key, value) { if (canWrite()) localStorage.setItem(`hud:${key}`, value); },
  removeItem(key) { localStorage.removeItem(`hud:${key}`); }
};

export const hudSnapshots = {
  getItem(key) { return sessionStorage.getItem(`hud:${key}`); },
  setItem(key, value) { if (canWrite()) sessionStorage.setItem(`hud:${key}`, value); }
};

export function readHudLastSettings() {
  try {
    const saved = JSON.parse(hudPreferences.getItem(lastSettingsKey));
    if (typeof saved?.query === 'string' && new URLSearchParams(saved.query).has('scene')) return saved;
  } catch {}
  return null;
}

export function hudModuleKey(search) {
  const query = new URLSearchParams(search);
  const scene = query.get('scene');
  if (scene === '03') return 'elevated';
  if (scene !== '05' && scene !== '08') return 'road';
  if (query.get('carpet') === '1') return 'carpet-junction';
  return query.get('signal') === '1' ? 'signal' : 'junction';
}

function readModules() {
  try { return JSON.parse(hudPreferences.getItem(moduleSettingsKey)) || {}; }
  catch { return {}; }
}

function legacySettings() {
  const last = readHudLastSettings();
  if (last?.controls) return last;
  try { return {...last, controls: JSON.parse(hudPreferences.getItem('preview-controls'))}; }
  catch { return last ?? {}; }
}

export function readHudModuleSettings(key) {
  const store = readModules();
  const saved = store.modules?.[key];
  if (saved) return saved;
  const legacy = store.legacy ?? legacySettings();
  if (hudModuleKey(legacy.query) === key) return legacy;
  const {starts, colors, laneOpacity, junction} = legacy.controls ?? {};
  return {controls: {starts, colors, laneOpacity, junction}};
}

export function restoreHudStartup() {
  const saved = readHudLastSettings();
  const url = new URL(location.href);
  if (!location.search) {
    if (!saved) return;
    url.search = saved.query;
  } else {
    const query = url.searchParams;
    if (!query.has('scene') || [...query.keys()].some(key => !['scene', 'signal', 'carpet'].includes(key))) return;
    const scope = readHudModuleSettings(hudModuleKey(query));
    for (const [options, settings] of [[sceneOptions, scope], [sharedOptions, saved]]) {
      const values = new URLSearchParams(settings?.query);
      for (const key of options) if (values.has(key)) query.set(key, values.get(key));
    }
  }
  history.replaceState(history.state, '', url);
}

export function saveHudLastSettings(query, controls) {
  try {
    const store = readModules();
    const settings = {query, controls};
    store.legacy ??= legacySettings();
    store.modules = {...store.modules, [hudModuleKey(query)]: settings};
    hudPreferences.setItem(moduleSettingsKey, JSON.stringify(store));
    hudPreferences.setItem(lastSettingsKey, JSON.stringify(settings));
  } catch {}
}

export function clearHudPreviewSnapshot() {
  try {
    for (const version of [10, 12]) sessionStorage.removeItem(`hud:drivescene-preview-v${version}`);
  } catch {}
}
