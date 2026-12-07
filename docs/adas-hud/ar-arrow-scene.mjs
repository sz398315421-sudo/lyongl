import {CanvasTexture, MathUtils, PerspectiveCamera, Quaternion, Scene, Sprite, SpriteMaterial, Vector3, WebGLRenderer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {positionArrowMotion, referenceAspect, referenceViewScale, sampleArrowMotion, sampleGuideFlash, uTurnTiming} from './ar-arrow-motion.mjs';
import {carpetView, hudCameraPose} from './hud-camera-view.mjs';

const spinAxis = new Vector3(0, 0, 1);
const tiltAxis = new Vector3(1, 0, 0);
const forwardAxis = new Vector3(0, 0, -1);

function playReferenceMotion(data, arrows, reference, placeArrow, setOpacity) {
  const {frames, fps, modelScale, startAnchor, farAnchor} = data;
  const nextRotation = new Quaternion();
  const refRotation = new Quaternion();
  // The current model is Y-up; the saved Blender rotation expects Z-up.
  const modelBasis = new Quaternion().setFromAxisAngle(tiltAxis, Math.PI / 2);
  const zero = [0, 0, 0];
  const {lerp, smoothstep} = MathUtils;
  return (elapsed, {start = zero, far = zero} = {}, aspect) => {
    const step = Math.min(frames.length - 1, elapsed * fps / 1000);
    const frame = Math.floor(step);
    const current = frames[frame];
    const next = frames[Math.min(frame + 1, frames.length - 1)];
    const part = step - frame;
    const {turn: turnStart, peak, straightAgain} = uTurnTiming;
    const turn = smoothstep(elapsed, turnStart, peak - 800) * (1 - smoothstep(elapsed, peak + 400, straightAgain));
    const offsetX = lerp(start[0], far[0], turn) / 100 * aspect / referenceAspect;
    const offsetY = lerp(start[1], far[1], turn) / 100;
    const offsetDepth = lerp(start[2] ?? 0, far[2] ?? 0, turn);
    const anchorX = lerp(startAnchor[0], farAnchor[0], turn);
    const anchorY = lerp(startAnchor[1], farAnchor[1], turn);
    arrows.forEach((instance, index) => {
      const a = current[index];
      const b = next[index];
      const scale = lerp(a[7], b[7], part);
      const {arrow} = instance;
      setOpacity(instance, MathUtils.clamp(scale, 0, 1));
      if (!arrow.visible) return;
      const x = lerp(a[0], b[0], part);
      const y = lerp(a[1], b[1], part);
      const depth = lerp(a[2], b[2], part) + offsetDepth;
      const squeeze = offsetDepth / depth;
      placeArrow(arrow, x + (anchorX - x) * squeeze + offsetX, y + (anchorY - y) * squeeze + offsetY, depth);
      refRotation.fromArray(a, 3).slerp(nextRotation.fromArray(b, 3), part);
      arrow.quaternion.copy(reference.quaternion).multiply(refRotation).multiply(modelBasis);
      arrow.scale.setScalar(modelScale * scale);
    });
  };
}

function findArrowTip(model) {
  const tip = new Vector3(0, 0, Infinity);
  const point = new Vector3();
  model.updateMatrixWorld(true);
  model.traverse(mesh => {
    const positions = mesh.geometry?.getAttribute('position');
    if (!mesh.isMesh || !positions) return;
    for (let index = 0; index < positions.count; index++) {
      point.fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld);
      if (point.z < tip.z || (point.z === tip.z && point.y > tip.y)) tip.copy(point);
    }
  });
  return Number.isFinite(tip.z) ? tip : point.set(0, 0, 0);
}

export async function loadArArrow() {
  const url = new URL('./assets/ar-arrow/arrow.glb?v=2', import.meta.url);
  const {scene} = await new GLTFLoader().loadAsync(url.href);
  return scene;
}

export async function loadArArrowMotion() {
  const url = new URL('./assets/ar-arrow/u-turn-motion.json?v=3', import.meta.url);
  const response = await fetch(url);
  if (!response.ok) throw Error('无法加载掉头动画。');
  return response.json();
}

function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,.65)');
  gradient.addColorStop(.4, 'rgba(255,255,255,.25)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

export function createArArrowScene(canvas, model, clip, {transparent = false, offsets, view = carpetView, referenceMotion, flashEnabled = false, glowEnabled = false} = {}) {
  const renderer = new WebGLRenderer({canvas, antialias: true, alpha: true});
  renderer.setClearColor(0x000000, transparent ? 0 : 1);

  const scene = new Scene();
  // Author arrow placement once in the light-carpet view. An adjustable
  // camera observes those same world-space poses from a different angle.
  const reference = new PerspectiveCamera(carpetView.fov, referenceAspect, .1, 150);
  const {position, target} = hudCameraPose(carpetView);
  reference.position.set(...position);
  reference.lookAt(...target);
  reference.updateMatrixWorld(true);
  const camera = reference.clone();
  function setView(nextView) {
    const pose = hudCameraPose(nextView);
    camera.position.set(...pose.position);
    camera.lookAt(...pose.target);
    camera.fov = nextView.fov;
    camera.updateProjectionMatrix();
  }
  setView(view);
  const glowTexture = makeGlowTexture();
  let motion;
  const tiltRotation = new Quaternion();
  const spinRotation = new Quaternion();
  const rollRotation = new Quaternion();
  const tip = referenceMotion ? null : findArrowTip(model);
  const tipOffset = new Vector3();
  function addArrow() {
    const arrow = model.clone(true);
    const materials = [];
    arrow.traverse(object => {
      if (!object.isMesh) return;
      const clone = material => {
        const copy = material.clone();
        materials.push({material: copy, emissiveIntensity: copy.emissiveIntensity});
        return copy;
      };
      object.material = Array.isArray(object.material) ? object.material.map(clone) : clone(object.material);
    });
    const glow = new Sprite(new SpriteMaterial({map: glowTexture, color: 0x128bff, depthWrite: false, toneMapped: false}));
    glow.scale.set(3.2, 2.5, 1);
    glow.renderOrder = -1;
    arrow.add(glow);
    scene.add(arrow);
    return {arrow, materials, glow};
  }
  function setOpacity({arrow, materials, glow}, opacity, brightness = 1) {
    arrow.visible = opacity > 0;
    if (!arrow.visible) return;
    glow.visible = glowEnabled;
    glow.material.opacity = opacity * .55;
    for (const {material, emissiveIntensity} of materials) {
      material.opacity = opacity;
      material.transparent = opacity < 1;
      if (emissiveIntensity !== undefined) material.emissiveIntensity = emissiveIntensity * (glowEnabled ? 1.45 : brightness);
    }
  }

  function placeArrow(arrow, x, y, depth) {
    const span = 2 * depth * referenceViewScale;
    reference.localToWorld(arrow.position.set((x - .5) * span * referenceAspect, (.5 - y) * span, -depth));
  }
  const arrows = (referenceMotion?.frames[0] ?? clip.tracks).map(addArrow);
  const playback = referenceMotion ? playReferenceMotion(referenceMotion, arrows, reference, placeArrow, setOpacity) : null;
  function updateMotion() {
    if (!playback) motion = offsets ? positionArrowMotion(clip, offsets, camera.aspect) : clip;
  }
  updateMotion();

  return {
    setView,
    resize(width, height) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      updateMotion();
      renderer.setSize(width, height, false);
    },
    setOffsets(value) {
      offsets = value;
      updateMotion();
    },
    setClip(value) {
      clip = value;
      updateMotion();
    },
    setFlashEnabled(value) {
      flashEnabled = value;
    },
    setGlowEnabled(value) {
      glowEnabled = value;
    },
    draw(elapsed) {
      if (playback) playback(elapsed, offsets, camera.aspect);
      else sampleArrowMotion(motion, elapsed).forEach(({pose: [x, y, depth, heading, tilt, tipWeight, roll], opacity}, index) => {
        const instance = arrows[index];
        const {arrow} = instance;
        const brightness = flashEnabled && clip.guideFlash ? sampleGuideFlash(clip, elapsed, index) : 1;
        setOpacity(instance, opacity, brightness);
        if (!arrow.visible) return;
        placeArrow(arrow, x, y, depth);
        spinRotation.setFromAxisAngle(spinAxis, MathUtils.degToRad(-heading));
        tiltRotation.setFromAxisAngle(tiltAxis, MathUtils.degToRad(tilt));
        rollRotation.setFromAxisAngle(forwardAxis, MathUtils.degToRad(roll));
        arrow.quaternion.copy(reference.quaternion).multiply(spinRotation).multiply(tiltRotation).multiply(rollRotation);
        arrow.position.sub(tipOffset.copy(tip).applyQuaternion(arrow.quaternion).multiplyScalar(tipWeight));
      });
      renderer.render(scene, camera);
    },
    dispose() {
      for (const {materials, glow} of arrows) {
        materials.forEach(({material}) => material.dispose());
        glow.material.dispose();
      }
      glowTexture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
