import {junctionStartAcceleration, planJunctionMotion, sampleJunctionMotion} from './hud-junction-motion.mjs';

const speed = 14;
const brakingRate = 5;
const acceleration = 5;
const redWaitSeconds = 3;
const guideFadeSeconds = .45;
const guideExtendSeconds = .9;
const ambientRedSeconds = 2;
const ambientGreenSeconds = 6;

function easeGuide(progress) {
  const t = Math.max(0, Math.min(1, progress));
  return t * t * (3 - 2 * t);
}

export function sampleSignalCycle(seconds) {
  const elapsed = Math.max(0, seconds) % (ambientRedSeconds + ambientGreenSeconds);
  return {phase: 'cycle', lamp: elapsed < ambientRedSeconds ? 'red' : 'green'};
}

export function planSignalJunction(startZ, stopLineZ, vehicleLength, endZ, cycleStartSeconds = 0, fromRest = false) {
  const stopZ = stopLineZ + vehicleLength / 2 + .75;
  const approachDistance = Math.max(0, startZ - stopZ);
  const approach = planJunctionMotion(approachDistance, speed, fromRest ? junctionStartAcceleration : 0, brakingRate);
  const stopSeconds = approach.seconds;
  const greenSeconds = stopSeconds + redWaitSeconds;
  const departSeconds = greenSeconds + guideExtendSeconds;
  const exitDistance = Math.max(0, stopZ - endZ);
  const exit = planJunctionMotion(exitDistance, speed, acceleration);
  return {
    approach, exit, approachDistance, stopSeconds, greenSeconds, departSeconds, cycleStartSeconds,
    durationMs: Math.ceil((departSeconds + exit.seconds) * 1000),
    distanceMeters: approachDistance + exitDistance
  };
}

export function sampleSignalJunction(plan, elapsedMs) {
  const time = Math.max(0, Math.min(plan.durationMs, elapsedMs)) / 1000;
  if (time < plan.stopSeconds) {
    const approaching = time < plan.approach.brakeAt;
    return {
      distance: sampleJunctionMotion(plan.approach, time),
      lamp: approaching ? sampleSignalCycle(plan.cycleStartSeconds + time).lamp : 'red',
      phase: approaching ? 'approach' : 'braking',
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
  return {
    distance: plan.approachDistance + sampleJunctionMotion(plan.exit, time - plan.departSeconds),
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

export function createSignalJunctionTrip(world, endZ, cycleStartSeconds, fromRest) {
  if (!world.hudSignalJunction || world.state?.id !== '05' || !world.junctionDimensions) return null;
  return planSignalJunction(world.car.position.z, world.junctionDimensions.markingEnd,
    world.car.userData.vehicleSpec?.length ?? 4.85, endZ, cycleStartSeconds, fromRest);
}

export function signalJunctionLabel({phase, lamp, waitingSeconds}) {
  if (phase === 'waiting') return `停车等红灯 · ${waitingSeconds} 秒`;
  if (phase === 'braking') return '红灯 · 减速';
  if (phase === 'extending') return '绿灯 · 引导线伸展';
  if (phase === 'go') return '绿灯 · 通行';
  const color = lamp === 'green' ? '绿灯' : '红灯';
  if (phase === 'approach') return `${color} · 接近路口`;
  return lamp === 'green' ? '绿灯 · 放行' : '红灯 · 等候通行';
}
