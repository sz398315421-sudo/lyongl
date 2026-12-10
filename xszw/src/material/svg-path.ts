export async function importSvgPath(source: string) {
  if (source.length > 512 * 1024) throw new Error('SVG 文件需小于 512 KB。')
  const { SVGLoader } = await import('three/addons/loaders/SVGLoader.js')
  const parsed = new SVGLoader().parse(source)
  const lines = parsed.paths.flatMap(path => path.subPaths).slice(0, 128).map(path => {
    const points = path.getPoints(12).slice(0, 2048)
    const closed = path.autoClose || (points.length > 2 && points[0].distanceTo(points.at(-1)!) < 1e-5)
    if (closed && points[0].equals(points.at(-1)!)) points.pop()
    return { points, closed }
  }).filter(line => line.points.length >= 2)
  if (!lines.length) throw new Error('没有在 SVG 中找到可用路径。')
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const { points } of lines) for (const point of points) {
    left = Math.min(left, point.x)
    top = Math.min(top, point.y)
    right = Math.max(right, point.x)
    bottom = Math.max(bottom, point.y)
  }
  const scale = .85 / Math.max(1e-6, right - left, bottom - top)
  return { wrap: true, subpaths: lines.map(({ points, closed }) => ({ closed, points: points.map(({x, y}) => ({
    pos: [.5 + (x - (left + right) / 2) * scale, .5 + (y - (top + bottom) / 2) * scale],
  })) })) }
}
