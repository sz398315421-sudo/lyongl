export const junctionStartAcceleration = 3;

export function planJunctionMotion(distance, speedLimit, acceleration = 0, braking = 0) {
  const ramp = (acceleration ? 1 / acceleration : 0) + (braking ? 1 / braking : 0);
  const speed = ramp ? Math.min(speedLimit, Math.sqrt(2 * distance / ramp)) : speedLimit;
  const accelerationSeconds = acceleration ? speed / acceleration : 0;
  const brakingSeconds = braking ? speed / braking : 0;
  const rampDistance = speed * (accelerationSeconds + brakingSeconds) / 2;
  const cruiseSeconds = speed ? Math.max(0, distance - rampDistance) / speed : 0;
  const brakeAt = accelerationSeconds + cruiseSeconds;
  return {distance, speed, acceleration, braking, accelerationSeconds, brakeAt, seconds: brakeAt + brakingSeconds};
}

export function sampleJunctionMotion(plan, seconds) {
  if (seconds <= 0) return 0;
  if (seconds >= plan.seconds) return plan.distance;
  if (seconds < plan.accelerationSeconds) return plan.acceleration * seconds ** 2 / 2;
  if (seconds >= plan.brakeAt) return plan.distance - plan.braking * (plan.seconds - seconds) ** 2 / 2;
  return plan.speed * (seconds - plan.accelerationSeconds / 2);
}
