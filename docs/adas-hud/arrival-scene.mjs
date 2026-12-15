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
      camera.position.set(position[0], position[1], position[2] - frame.travel);
      camera.lookAt(target[0], target[1], target[2] - frame.travel);
      const scene = showRoad && road ? road : black;
      if (marker.root.parent !== scene) scene.add(marker.root);
      marker.root.position.set(appearance.side === 'left' ? -5.0 : 5.0, 0, -35.5);
      marker.draw(frame, appearance);
      renderer.render(scene, camera);
    }
  };
}
