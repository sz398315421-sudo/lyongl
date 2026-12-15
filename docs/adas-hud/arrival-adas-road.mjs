import {withHudLayers} from './hud-layers.mjs';
import {BoxGeometry, Mesh, MeshBasicMaterial} from 'three';
import {World} from '../adas/world.js';

export function createArrivalRoad(canvas, renderer, mode) {
  // World uses a vehicle footprint to calculate its own default framing.
  // The footprint stays hidden and the HUD camera renders this road.
  const footprint = new Mesh(new BoxGeometry(1.9, 1.5, 4.85), new MeshBasicMaterial());
  footprint.userData.vehicleSpec = {length: 4.85, wheels: []};
  const world = new World(canvas, footprint, {
    renderer, width: canvas.width, height: canvas.height, aspectRatio: canvas.width / canvas.height
  });
  world.update({
    id: '03', laneCount: 3, mode, vehicle: false, parkedCars: false, buildings: false, trees: false
  }, {deferRender: true});
  world.egoContact.visible = false;
  world.tailReflection.visible = false;
  world.roadGuidance.mesh.visible = false;
  renderer.shadowMap.needsUpdate = true;
  world.hudSettings = {ego: false};
  return {
    scene: world.scene,
    origin: world.car.position.clone(),
    draw(camera, marker, background) {
      withHudLayers(world, () => renderer.render(world.scene, camera), background, marker);
    }
  };
}
