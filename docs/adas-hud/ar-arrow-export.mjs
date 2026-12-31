import {createArMedusaScene} from './ar-medusa-scene.mjs';
import {createArArrowScene} from './ar-arrow-scene.bundle.mjs?v=18';
import {initHudSceneExport} from './hud-scene-export.mjs';

export function initArArrowExport(button, capture) {
  initHudSceneExport(button, capture, {
    subject: '箭头或章鱼与粒子',
    fileName: clip => `HUD-AR箭头-${clip.name}`,
    createRenderer(canvas, snapshot, transparent) {
      const {model, clip, offsets, view, referenceMotion, flashEnabled, glowEnabled} = snapshot;
      return clip.medusa ? createArMedusaScene(canvas, model, {transparent}) : createArArrowScene(canvas, model, clip, {transparent, offsets, view, referenceMotion, flashEnabled, glowEnabled});
    }
  });
}
