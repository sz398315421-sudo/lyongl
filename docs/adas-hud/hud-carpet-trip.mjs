import {carpetApproach, carpetTurnStart, carpetTurnDuration} from './hud-carpet-lane.mjs';
import {junctionStartAcceleration, planJunctionMotion, sampleJunctionMotion} from './hud-junction-motion.mjs';
import {laneWidth, roadLaneState} from '../adas/road-assist.js';
import {crossroadsRightTurn, roadEdgeInset} from './hud-right-turn-geometry.mjs';

export function carpetRoute(world, origin) {
  const controls = world.hudSettings.route;
  const junction = world.hudCarpetJunction;
  const lanes = roadLaneState(world, origin);
  const change = !junction && controls.change;
  const direction = change ? (lanes.index === 0 ? 'right' : lanes.index === 2 ? 'left' : controls.direction) : null;
  const target = lanes.index + (direction === 'left' ? -1 : direction === 'right' ? 1 : 0);
  const {startDistance, side} = world.hudArrival.appearance;
  const stop = Math.min(controls.stop, startDistance - 1);
  const rightTurn = junction ? crossroadsRightTurn(world.junctionDimensions.centerZ, world.junctionDimensions.width, laneWidth) : null;
  const cornerEnd = rightTurn ? origin.z - rightTurn.turnZ + rightTurn.radius * Math.PI / 2 : 0;
  const approach = Math.max(startDistance - stop, !controls.arrive ? 1 : change ? 22 : rightTurn ? 8 : 1);
  const distance = cornerEnd + approach;
  const offset = (side === 'left' ? -1 : 1) * ((rightTurn ? rightTurn.width / 2 : laneWidth * 1.5) - roadEdgeInset);
  const marker = rightTurn
    ? [rightTurn.laneX + rightTurn.radius + approach + stop, origin.y, rightTurn.centerZ + offset]
    : [offset, origin.y, origin.z - approach - stop];
  return {direction, target, from: lanes.index, rightTurn, distance, marker, stop, approach, cornerEnd};
}

export function createCarpetTrip(world, base) {
  const route = carpetRoute(world, base.carPosition);
  const {direction, from, target, distance, rightTurn, cornerEnd} = route;
  // Cruise through the lane change or turn, then brake on the final straight.
  const straightBrake = Math.min(distance / 6, (distance - cornerEnd) * .75);
  const {cruise, brakeDistance} = direction ? carpetApproach(distance) :
    {cruise: Math.min(14, (distance + straightBrake) / 7), brakeDistance: straightBrake};
  const launch = rightTurn && world.hudSettings.junction.carpetFromRest;
  const arrival = planJunctionMotion(distance, cruise, launch ? junctionStartAcceleration : 0,
    cruise ** 2 / (2 * brakeDistance));
  const trip = {hudRightPass: true, arrival, distance, rightTurn,
    durationMs: Math.ceil((arrival.seconds + 2) * 1000)};
  if (!rightTurn) {
    trip.carpetLane = Boolean(direction);
    trip.turnStart = direction ? carpetTurnStart : 0;
    const lead = arrival.speed * trip.turnStart;
    trip.laneChange = {
      startX: base.carPosition.x, startZ: base.carPosition.z - lead, targetX: (target - 1) * laneWidth,
      distance: direction ? arrival.speed * carpetTurnDuration : distance, fromLane: from + 1, toLane: target + 1, direction: direction ?? 'straight'
    };
  }
  return trip;
}

export function arrivalTravel(trip, time) {
  return sampleJunctionMotion(trip.arrival, time);
}
