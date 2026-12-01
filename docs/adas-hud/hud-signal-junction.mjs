const speed = 14;
const brakingRate = 5;
const acceleration = 5;
const redWaitSeconds = 3;
const guideFadeSeconds = .45;
const guideExtendSeconds = .9;

function easeGuide(progress) {
  const t = Math.max(0, Math.min(1, progress));
  return t * t * (3 - 2 * t);
}

export function planSignalJunction(startZ, stopLineZ, vehicleLength, endZ) {
  const stopZ = stopLineZ + vehicleLength / 2 + .75;
  const approachDistance = Math.max(0, startZ - stopZ);
  const approachSpeed = Math.min(speed, Math.sqrt(2 * brakingRate * approachDistance));
  const brakingSeconds = approachSpeed / brakingRate;
  const brakingDistance = approachSpeed * brakingSeconds / 2;
  const cruiseSeconds = approachSpeed ? Math.max(0, approachDistance - brakingDistance) / approachSpeed : 0;
  const stopSeconds = cruiseSeconds + brakingSeconds;
  const greenSeconds = stopSeconds + redWaitSeconds;
  const departSeconds = greenSeconds + guideExtendSeconds;
  const exitDistance = Math.max(0, stopZ - endZ);
  const exitSpeed = Math.min(speed, Math.sqrt(2 * acceleration * exitDistance));
  const accelerationSeconds = exitSpeed / acceleration;
  const accelerationDistance = exitSpeed * accelerationSeconds / 2;
  const exitSeconds = exitSpeed ? Math.max(0, exitDistance - accelerationDistance) / exitSpeed : 0;
  return {
    approachDistance, approachSpeed, cruiseSeconds, stopSeconds, greenSeconds, departSeconds,
    exitDistance, exitSpeed, accelerationSeconds, accelerationDistance,
    durationMs: Math.ceil((departSeconds + accelerationSeconds + exitSeconds) * 1000),
    distanceMeters: approachDistance + exitDistance
  };
}

export function sampleSignalJunction(plan, elapsedMs) {
  const time = Math.max(0, Math.min(plan.durationMs, elapsedMs)) / 1000;
  if (time < plan.stopSeconds) {
    const braking = Math.max(0, time - plan.cruiseSeconds);
    return {
      distance: plan.approachSpeed * time - brakingRate * braking ** 2 / 2,
      lamp: 'red', phase: braking ? 'braking' : 'approach',
      guideOpacity: easeGuide((plan.stopSeconds - time) / guideFadeSeconds)
    };
  }
  if (time < plan.greenSeconds) {
    return {
      distance: plan.approachDistance,
      lamp: 'red', phase: 'waiting', waitingSeconds: Math.min(redWaitSeconds, Math.ceil(plan.greenSeconds - time))
    };
  }
  if (time < plan.departSeconds) {
    return {
      distance: plan.approachDistance, lamp: 'green', phase: 'extending',
      guideProgress: easeGuide((time - plan.greenSeconds) / guideExtendSeconds)
    };
  }
  const moving = time - plan.departSeconds;
  const distance = moving <= plan.accelerationSeconds ? acceleration * moving ** 2 / 2 :
    plan.accelerationDistance + plan.exitSpeed * (moving - plan.accelerationSeconds);
  return {
    distance: plan.approachDistance + Math.min(distance, plan.exitDistance),
    lamp: 'green', phase: 'go'
  };
}

export function signalGuideRange({carZ, stopLineZ, bodyStart, near, far}, frame) {
  if (frame?.phase === 'go') return {near, far, opacity: 1};
  if (frame?.phase === 'waiting') return {near, far: near, opacity: 0};
  if (frame?.phase === 'extending') {
    const progress = frame.guideProgress;
    return {
      near: bodyStart + (near - bodyStart) * progress,
      far: bodyStart + (far - bodyStart) * progress,
      opacity: 1
    };
  }
  return {near, far: Math.min(far, carZ - stopLineZ), opacity: frame?.guideOpacity ?? 1};
}

export function createSignalJunctionTrip(world, endZ) {
  if (!world.hudSignalJunction || world.state?.id !== '05' || !world.junctionDimensions) return null;
  return planSignalJunction(world.car.position.z, world.junctionDimensions.markingEnd,
    world.car.userData.vehicleSpec?.length ?? 4.85, endZ);
}

export function signalJunctionLabel({phase, waitingSeconds}) {
  if (phase === 'waiting') return `停车等红灯 · ${waitingSeconds} 秒`;
  if (phase === 'braking') return '红灯 · 减速';
  if (phase === 'extending') return '绿灯 · 引导线伸展';
  return phase === 'go' ? '绿灯 · 通行' : '红灯 · 接近路口';
}
