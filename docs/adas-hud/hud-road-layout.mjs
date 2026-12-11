export function hudRoadLaneCount(selection) {
  return selection * 2;
}

export const maxHudRoadLanes = hudRoadLaneCount(6);

export function hudRoadLaneColorIndex(selection, index) {
  if (selection === 3) return (index + selection) % hudRoadLaneCount(selection);
  // Existing presets used the inner lanes of the expanded road.
  const previousHalf = selection / 2;
  const relative = index - (selection - previousHalf);
  if (relative < 0) return selection - relative - 1;
  return relative < selection ? relative : relative + previousHalf;
}

export function hudRoadEdgePaintWidth(selection) {
  return selection === 3 ? .17 : .13;
}

export function hudRoadTrafficContext(sameDirectionCenters, egoZ, hideOncoming) {
  const count = sameDirectionCenters.length;
  return {
    centers: [...sameDirectionCenters, ...sameDirectionCenters.map(x => -x)],
    directions: [...sameDirectionCenters.map(() => -1), ...sameDirectionCenters.map(() => 1)],
    initialPositions: sameDirectionCenters.flatMap((_, lane) => [
      {lane, z: egoZ - 36 - lane * 7}, {lane: count + lane, z: egoZ - 47 - lane * 7}
    ]),
    hideOncoming
  };
}
