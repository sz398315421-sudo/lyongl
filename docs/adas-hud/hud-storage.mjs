const lastSettingsKey = 'last-settings-v1';
const moduleSettingsKey = 'module-settings-v1';

export const hudPreferences = {
  getItem(key) { return localStorage.getItem(`hud:${key}`); },
  setItem(key, value) { localStorage.setItem(`hud:${key}`, value); }
};

export const hudSnapshots = {
  getItem(key) { return sessionStorage.getItem(`hud:${key}`); },
  setItem(key, value) { sessionStorage.setItem(`hud:${key}`, value); }
};

export function hudModuleKey(search) {
  const query = new URLSearchParams(search);
  const scene = query.get('scene');
  if (scene === '03') return 'elevated';
  if (scene === '05' || scene === '08') return query.get('signal') === '1' ? 'signal' : 'junction';
  return 'road';
}

function readModules() {
  try { return JSON.parse(hudPreferences.getItem(moduleSettingsKey)) || {}; }
  catch { return {}; }
}

function readLegacySettings() {
  const last = readHudLastSettings();
  if (last?.controls) return last;
  try { return {...last, controls: JSON.parse(hudPreferences.getItem('preview-controls'))}; }
  catch { return last ?? {}; }
}

export function readHudModuleSettings(key) {
  const store = readModules();
  const saved = store.modules?.[key];
  if (saved) return saved;
  const legacy = store.legacy ?? readLegacySettings();
  if (hudModuleKey(legacy.query) === key) return legacy;
  // The older preferences combined positions and lane styling for every scene.
  const {starts, colors, laneOpacity, junction} = legacy?.controls ?? {};
  return {controls: {starts, colors, laneOpacity, junction}};
}

export function readHudLastSettings() {
  try {
    const saved = JSON.parse(hudPreferences.getItem(lastSettingsKey));
    if (typeof saved?.query === 'string' && new URLSearchParams(saved.query).has('scene')) return saved;
  } catch {}
  return null;
}

export function restoreHudStartup() {
  if (location.search) return;
  const saved = readHudLastSettings();
  if (!saved) return;
  const url = new URL(location.href);
  url.search = saved.query;
  history.replaceState(history.state, '', url);
}

export function saveHudLastSettings(query, controls) {
  try {
    const store = readModules();
    const settings = {query, controls};
    store.legacy ??= readLegacySettings();
    store.modules = {...store.modules, [hudModuleKey(query)]: settings};
    hudPreferences.setItem(moduleSettingsKey, JSON.stringify(store));
    hudPreferences.setItem(lastSettingsKey, JSON.stringify(settings));
  } catch {}
}
