import {carpetView} from './hud-camera-view.mjs';
import {hudPreferences, readHudLastSettings, readHudModuleSettings} from './hud-storage.mjs';

const key = 'carpet-camera-v1';
export const cameraLimits = {
  yaw: [-180, 180, 1], pitch: [4, 88, 1], distance: [4, 100, .5],
  fov: [20, 85, 1], ahead: [-10, 35, .5]
};

function read(key) {
  try { return JSON.parse(hudPreferences.getItem(key)); } catch { return null; }
}

function legacyCamera() {
  const last = readHudLastSettings()?.controls;
  const controls = [last, readHudModuleSettings('elevated').controls, readHudModuleSettings('carpet-junction').controls]
    .find(item => item?.preset === 'carpet' && item.customCamera && item.view);
  return controls ?? {view: read('arrival-icon-v2')?.view ?? read('arrival-icon-v1')?.view};
}

export function readCarpetCamera() {
  const saved = read(key) ?? legacyCamera();
  const view = {...carpetView};
  for (const [field, [min, max, step]] of Object.entries(cameraLimits)) {
    const value = saved.view?.[field];
    if (Number.isFinite(value)) view[field] = Math.max(min, Math.min(max, Math.round(value / step) * step));
  }
  return {view, customCamera: saved.customCamera !== false, follow: saved.follow !== false};
}

export function saveCarpetCamera({view, customCamera, follow}) {
  try { hudPreferences.setItem(key, JSON.stringify({view, customCamera, follow})); } catch {}
}

export function watchCarpetCamera(apply) {
  window.addEventListener('storage', event => {
    if (event.key === 'hud:' + key) apply(readCarpetCamera());
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) apply(readCarpetCamera());
  });
}
