import {Matrix4, Quaternion, Vector3} from 'three';
import {carpetView, hudCameraPose} from './hud-camera-view.mjs';

export function createHudCamera(world, settings) {
  const {camera} = world;
  const renderedPosition = new Vector3();
  const renderedAim = new Vector3();
  const inverse = new Quaternion();
  const rotation = new Quaternion();
  const translation = new Vector3();
  const transform = new Matrix4();
  const untransform = new Matrix4();
  const reflection = new Matrix4();
  const waterReflection = new Matrix4();
  let anchor;
  const carpetLaneChange = () => settings.preset === 'carpet' && world.roadGuidePath?.kind === 'hud-right-pass' &&
    !world.roadGuidePath.rightTurn;

  function lock(pose) {
    const car = world.car;
    anchor = {
      root: world.root, car: car.position.clone(), heading: car.quaternion.clone(),
      position: (pose?.position ?? camera.position).clone(), orientation: (pose?.quaternion ?? camera.quaternion).clone(),
      aim: (pose?.aim ?? world.cameraAim).clone(), offset: [pose?.offset.x ?? camera.view?.offsetX ?? 0, pose?.offset.y ?? camera.view?.offsetY ?? 0],
      width: world.frameWidth
    };
    if (pose) {
      anchor.car.copy(pose.carPosition);
      anchor.heading.copy(pose.carQuaternion);
    }
  }

  function applyView(view) {
    const {position, target} = hudCameraPose(view);
    const heading = anchor?.heading ?? (carpetLaneChange() ? world.hudPlayback?.basePose?.carQuaternion : null) ?? world.car.quaternion;
    const car = anchor?.car ?? world.car.position;
    renderedAim.set(...target).applyQuaternion(heading).add(car);
    renderedPosition.set(...position).applyQuaternion(heading).add(car);
    camera.position.copy(renderedPosition);
    camera.lookAt(renderedAim);
    camera.fov = view.fov;
    camera.clearViewOffset();
  }

  function withView(draw) {
    const view = settings.customCamera ? settings.view : settings.preset === 'carpet' ? carpetView : null;
    if (!world.root || !anchor && !view) return draw();
    const savedPosition = camera.position.clone(), savedOrientation = camera.quaternion.clone();
    const savedFov = camera.fov, savedView = camera.view ? {...camera.view} : null;
    const savedAim = world.cameraAim.clone();
    const transformed = [];

    try {
      if (anchor) {
        const car = world.car;
        inverse.copy(car.quaternion).invert();
        if (carpetLaneChange()) rotation.identity();
        else rotation.copy(anchor.heading).multiply(inverse);
        translation.copy(car.position).applyQuaternion(rotation).negate().add(anchor.car);
        transform.makeRotationFromQuaternion(rotation).setPosition(translation);
        untransform.copy(transform).invert();

        for (const object of [world.root, car, world.roadGuidance.mesh, world.traffic?.group, world.hudPresetTraffic, world.hudJunctionStopLine, world.hudArrival.root, world.egoContact, world.tailReflection, world.sun, world.sun.target, world.fill]) {
          if (!object) continue;
          transformed.push([object, object.position.clone(), object.quaternion.clone()]);
          object.position.applyMatrix4(transform);
          object.quaternion.premultiply(rotation);
        }

        // Keep the reflection coordinates in the source road frame.
        reflection.copy(world.reflectionMatrix.value);
        waterReflection.copy(world.waterReflectionMatrix.value);
        world.reflectionMatrix.value.multiply(untransform);
        world.waterReflectionMatrix.value.multiply(untransform);

        camera.position.copy(anchor.position);
        camera.quaternion.copy(anchor.orientation);
        renderedAim.copy(anchor.aim);
        camera.setViewOffset(world.frameWidth, world.frameHeight, anchor.offset[0] * world.frameWidth / anchor.width, anchor.offset[1], world.frameWidth, world.frameHeight);
      } else {
        renderedAim.copy(savedAim);
      }

      if (view) applyView(view);
      world.cameraAim.copy(renderedAim);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      return draw();
    } finally {
      for (const [object, position, quaternion] of transformed) {
        object.position.copy(position);
        object.quaternion.copy(quaternion);
        object.updateMatrixWorld(true);
      }
      if (anchor) {
        world.reflectionMatrix.value.copy(reflection);
        world.waterReflectionMatrix.value.copy(waterReflection);
      }
      world.cameraAim.copy(savedAim);
      camera.position.copy(savedPosition);
      camera.quaternion.copy(savedOrientation);
      camera.fov = savedFov;
      camera.view = savedView;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
    }
  }

  return {
    withView,
    sync(followPlayback, origin) {
      if (!settings.follow || !followPlayback) anchor = null;
      else if (world.root && anchor?.root !== world.root) lock(origin);
    },
    reset() { anchor = null; }
  };
}
