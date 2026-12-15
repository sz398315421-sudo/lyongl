import {laneWidth} from '../adas/road-assist.js';
import {startLayout} from './hud-start.mjs';
import {roadEdgeInset} from './hud-right-turn-geometry.mjs';
import {readHudModuleSettings} from './hud-storage.mjs';
import {Color, PerspectiveCamera, Scene, WebGLRenderer} from 'three';
import {createArrivalMarker} from './arrival-marker.mjs';
import {carpetView, hudCameraPose} from './hud-camera-view.mjs';

export {arrivalColor, arrivalThickness, defaultDepthColor} from './arrival-marker.mjs';

export function createArrivalScene(canvas, {transparent = false} = {}) {
  const renderer = new WebGLRenderer({canvas, antialias: true, alpha: transparent});
  const black = new Scene();
  if (!transparent) black.background = new Color(0x000000);
  const camera = new PerspectiveCamera(carpetView.fov, 1, .1, 1500);
  const marker = createArrivalMarker(transparent);
  const layout = startLayout('03', 3);
  const start = readHudModuleSettings(layout.key).controls?.starts?.[layout.key];
  const lane = Number.isInteger(start?.lane) && start.lane >= 0 && start.lane < layout.count ? start.lane : layout.defaultLane;
  const startX = layout.first + lane * laneWidth;
  const startZ = Number.isFinite(start?.distance) ? -Math.min(layout.max, Math.max(layout.min, start.distance)) : 0;
  const roadEdge = layout.count * laneWidth / 2 - roadEdgeInset;
  let pose = hudCameraPose(carpetView);
  let road;
  let roadRequest;
  let showRoad;

  return {
    setView(view) {
      pose = hudCameraPose(view);
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
    },
    setAppearance({color, showRoad: visible, originalColor, glowColor, depthColor}) {
      marker.setColor(color, originalColor, glowColor, depthColor);
      showRoad = visible;
    },
    setIcon(picture) {
      marker.setIcon(picture);
    },
    prepareRoad(mode) {
      roadRequest ??= import('./arrival-adas-road.mjs').then(({createArrivalRoad}) => {
        road = createArrivalRoad(canvas, renderer, mode);
      }).catch(error => {
        roadRequest = undefined;
        throw error;
      });
      return roadRequest;
    },
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
    resize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },
    draw(frame, appearance) {
      const {position, target} = pose;
      const reference = showRoad && road;
      const height = reference ? road.origin.y : 0;
      const z = startZ - frame.travel;
      camera.position.set(position[0] + startX, position[1] + height, position[2] + z);
      camera.lookAt(target[0] + startX, target[1] + height, target[2] + z);
      const scene = reference ? road.scene : black;
      if (marker.root.parent !== scene) scene.add(marker.root);
      marker.root.position.set(appearance.side === 'left' ? -roadEdge : roadEdge, height, startZ - frame.startDistance);
      marker.draw(frame, appearance);
      if (reference) road.draw(camera, marker.root, black.background);
      else renderer.render(scene, camera);
    }
  };
}
