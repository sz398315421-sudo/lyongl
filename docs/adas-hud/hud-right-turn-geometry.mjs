export const rightTurnRadius = 6;
export const roadEdgeInset = .25;
export const junctionPaintWidth = .17;

export function crossroadsRightTurn(centerZ, width, laneWidth) {
  const laneX = (width - laneWidth) / 2;
  return {
    width, centerZ, laneX,
    turnZ: centerZ + laneX + rightTurnRadius,
    radius: rightTurnRadius, existingCrossing: true
  };
}

export function sampleRightTurnArc(turn, angle, offset = 0) {
  const radius = turn.radius - offset;
  return [turn.laneX + turn.radius - radius * Math.cos(angle), turn.turnZ - radius * Math.sin(angle)];
}

export function rightTurnGuideWidth(width, laneWidth, markingScale) {
  const clearLane = laneWidth - 2 * (roadEdgeInset + .16) - junctionPaintWidth * markingScale;
  return Math.min(width, clearLane);
}
