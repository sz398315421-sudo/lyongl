export const defaultStartDistance = 35.5;
export const arrivalDuration = 8000;
export const arrivalStages = Object.freeze([
  {id: 'approach', label: '驶向目的地', start: 0, preview: 0},
  {id: 'nearby', label: '即将到达', start: 2200, preview: 2900},
  {id: 'arrived', label: '已到达', start: 6000, preview: 7100}
]);

const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => value * value * (3 - 2 * value);

export function sampleArrival(elapsed, reducedMotion = false, {flash = true, jump = true, startDistance = defaultStartDistance} = {}, stopTime = arrivalStages[2].start) {
  const time = Math.max(0, Math.min(arrivalDuration, elapsed));
  const nearbyTime = time - arrivalStages[1].start;
  const arrivedTime = elapsed - stopTime;
  const stage = arrivedTime >= 0 ? arrivalStages[2] : nearbyTime >= 0 ? arrivalStages[1] : arrivalStages[0];
  const travel = Math.min(1, time / arrivalStages[2].start);
  // Ramp down at the stop so the camera-to-destination distance has no snap at arrival.
  const move = travel * (2 - travel);
  const envelope = reducedMotion ? 0 : smooth(clamp(-arrivedTime / 450));
  const pulse = flash ? Math.sin(Math.PI * (Math.max(0, elapsed) + 520) / 1450) ** 2 * envelope : 0;
  const bounce = jump ? .52 * Math.sin(Math.PI * Math.max(0, elapsed) / 1200) ** 2 * envelope : 0;
  const confirmation = reducedMotion ? Number(arrivedTime >= 0) : smooth(clamp(arrivedTime / 390));
  // Keep a little extra clearance at the shortest starting distances.
  const stopDistance = Math.min(10.5, Math.max(4, startDistance / 2));
  return {stage, startDistance, travel: move * (startDistance - stopDistance), pulse, bounce, confirmation};
}
