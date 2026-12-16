// Seconds on the shared playback / export clock.
const straight = .4;
const sweep = 1.2;
const hold = 1.5;
export const carpetTurnStart = straight + sweep + hold;
export const carpetTurnDuration = 4.4;

export function carpetApproach(distance) {
  // Leave .4 s to settle before two seconds of linear braking.
  const brakingSeconds = 2;
  const cruise = distance / (carpetTurnStart + carpetTurnDuration + .4 + brakingSeconds / 2);
  return {cruise, brakeDistance: cruise * brakingSeconds / 2};
}

export function carpetLaneGuide(seconds, laneTravel, carZ) {
  const t = Math.min(1, Math.max(0, (seconds - straight) / sweep));
  // Hold the bend relative to the car until steering starts. Then pin it to the road.
  const travelled = Math.max(0, laneTravel);
  return {travelled, startZ: carZ + travelled, preview: t * t * (3 - 2 * t)};
}
