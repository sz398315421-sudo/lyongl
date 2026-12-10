const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
const contourEdges = [
  [], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2],
  [2, 3], [0, 2], [0, 1, 2, 3], [1, 2], [1, 3], [0, 1], [0, 3], []
];
const linearColor = Array.from({length: 256}, (_, byte) => {
  const value = byte / 255;
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
});
const clamp = value => Math.max(0, Math.min(1, value));

// Trace the raster's alpha contour, including the edges of transparent holes.
// The wall has unit depth so the renderer can change thickness without rebuilding it.
export function svgSideWalls({data, width, height}, worldWidth, worldHeight) {
  let peak = 0;
  for (let i = 3; i < data.length; i += 4) peak = Math.max(peak, data[i]);
  const threshold = Math.min(96, Math.max(2, peak / 2));
  const positions = [], colors = [];
  const pixels = new Array(4), alpha = new Array(4);

  for (let y = -1; y < height; y++) {
    for (let x = -1; x < width; x++) {
      let mask = 0, solid = 0;
      for (let i = 0; i < 4; i++) {
        const px = x + corners[i][0], py = y + corners[i][1];
        pixels[i] = (py * width + px) * 4;
        alpha[i] = px < 0 || py < 0 || px >= width || py >= height ? 0 : data[pixels[i] + 3];
        if (alpha[i] > alpha[solid]) solid = i;
        if (alpha[i] >= threshold) mask |= 1 << i;
      }
      const edges = contourEdges[mask];
      if (!edges.length) continue;
      const colorIndex = pixels[solid];
      const color = [linearColor[data[colorIndex]], linearColor[data[colorIndex + 1]], linearColor[data[colorIndex + 2]]];
      const point = edge => {
        const next = (edge + 1) % 4;
        const t = (threshold - alpha[edge]) / (alpha[next] - alpha[edge]);
        const [ax, ay] = corners[edge], [bx, by] = corners[next];
        return [
          (clamp((x + .5 + ax + (bx - ax) * t) / width) - .5) * worldWidth,
          (.5 - clamp((y + .5 + ay + (by - ay) * t) / height)) * worldHeight
        ];
      };
      for (let i = 0; i < edges.length; i += 2) {
        const a = point(edges[i]), b = point(edges[i + 1]);
        positions.push(...a, -.5, ...b, -.5, ...a, .5, ...a, .5, ...b, -.5, ...b, .5);
        for (let j = 0; j < 6; j++) colors.push(...color);
      }
    }
  }
  return {positions, colors};
}
