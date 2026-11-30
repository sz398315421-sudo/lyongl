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
    id: '09', laneCount: 2, mode, vehicle: false, parkedCars: false, buildings: true, trees: true
  }, {deferRender: true});
  world.egoContact.visible = false;
  world.tailReflection.visible = false;
  world.roadGuidance.mesh.visible = false;
  renderer.shadowMap.needsUpdate = true;
  return world.scene;
}
