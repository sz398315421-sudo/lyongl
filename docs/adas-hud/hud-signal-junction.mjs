const speed = 14;
const brakingRate = 5;
const acceleration = 5;
const redWaitSeconds = 3;

export function planSignalJunction(startZ, stopLineZ, vehicleLength, endZ) {
  const stopZ = stopLineZ + vehicleLength / 2 + .75;
  const approachDistance = Math.max(0, startZ - stopZ);
  const approachSpeed = Math.min(speed, Math.sqrt(2 * brakingRate * approachDistance));
  const brakingSeconds = approachSpeed / brakingRate;
  const brakingDistance = approachSpeed * brakingSeconds / 2;
  const cruiseSeconds = approachSpeed ? Math.max(0, approachDistance - brakingDistance) / approachSpeed : 0;
  const stopSeconds = cruiseSeconds + brakingSeconds;
  const greenSeconds = stopSeconds + redWaitSeconds;
  const exitDistance = Math.max(0, stopZ - endZ);
  const exitSpeed = Math.min(speed, Math.sqrt(2 * acceleration * exitDistance));
  const accelerationSeconds = exitSpeed / acceleration;
  const accelerationDistance = exitSpeed * accelerationSeconds / 2;
  const exitSeconds = exitSpeed ? Math.max(0, exitDistance - accelerationDistance) / exitSpeed : 0;
  return {
    approachDistance, approachSpeed, cruiseSeconds, stopSeconds, greenSeconds,
    exitDistance, exitSpeed, accelerationSeconds, accelerationDistance,
    durationMs: Math.ceil((greenSeconds + accelerationSeconds + exitSeconds) * 1000),
    distanceMeters: approachDistance + exitDistance
  };
}

export function sampleSignalJunction(plan, elapsedMs) {
  const time = Math.max(0, Math.min(plan.durationMs, elapsedMs)) / 1000;
  if (time < plan.stopSeconds) {
    const braking = Math.max(0, time - plan.cruiseSeconds);
    return {
      distance: plan.approachSpeed * time - brakingRate * braking ** 2 / 2,
      lamp: 'red', phase: braking ? 'braking' : 'approach'
    };
  }
  if (time < plan.greenSeconds) {
    return {
      distance: plan.approachDistance,
      lamp: 'red', phase: 'waiting', waitingSeconds: Math.min(redWaitSeconds, Math.ceil(plan.greenSeconds - time))
    };
  }
  const moving = time - plan.greenSeconds;
  const distance = moving <= plan.accelerationSeconds ? acceleration * moving ** 2 / 2 :
    plan.accelerationDistance + plan.exitSpeed * (moving - plan.accelerationSeconds);
  return {
    distance: plan.approachDistance + Math.min(distance, plan.exitDistance),
    lamp: 'green', phase: 'go'
  };
}

export function createSignalJunctionTrip(world, endZ) {
  if (!world.hudSignalJunction || world.state?.id !== '05' || !world.junctionDimensions) return null;
  return planSignalJunction(world.car.position.z, world.junctionDimensions.markingEnd,
    world.car.userData.vehicleSpec?.length ?? 4.85, endZ);
}

export function signalJunctionLabel({phase, waitingSeconds}) {
  if (phase === 'waiting') return `停车等红灯 · ${waitingSeconds} 秒`;
  if (phase === 'braking') return '红灯 · 减速';
  return phase === 'go' ? '绿灯 · 通行' : '红灯 · 接近路口';
}
