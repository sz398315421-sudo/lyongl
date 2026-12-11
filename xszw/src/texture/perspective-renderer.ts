import { inverseProjector, quadProjector } from './perspective'
import type { Projector, Quad } from './perspective'

const vertexSource = `#version 300 es
void main() {
  vec2 position = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}`

const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D artwork;
uniform vec2 resolution;
uniform vec3 inverseX;
uniform vec3 inverseY;
uniform vec3 inverseW;
out vec4 color;
void main() {
  vec3 pixel = vec3(gl_FragCoord.x / resolution.x, 1.0 - gl_FragCoord.y / resolution.y, 1.0);
  float w = dot(inverseW, pixel);
  if (abs(w) < 0.0000001) discard;
  vec2 uv = vec2(dot(inverseX, pixel), dot(inverseY, pixel)) / w;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) discard;
  color = texture(artwork, uv);
}`

function makeGpuWarp() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null }
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  const x = gl.getUniformLocation(program, 'inverseX'), y = gl.getUniformLocation(program, 'inverseY')
  const w = gl.getUniformLocation(program, 'inverseW'), resolution = gl.getUniformLocation(program, 'resolution')
  const texture = gl.createTexture()
  if (!texture) return null
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.useProgram(program)
  const maximum = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
  return (ctx: CanvasRenderingContext2D, plane: HTMLCanvasElement, inverse: Projector) => {
    const { width, height } = ctx.canvas
    if (gl.isContextLost() || Math.max(width, height, plane.width, plane.height) > maximum) return false
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
    if (gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) return false
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(resolution, width, height)
    gl.uniform3f(x, inverse[0], inverse[1], inverse[2])
    gl.uniform3f(y, inverse[3], inverse[4], inverse[5])
    gl.uniform3f(w, inverse[6], inverse[7], inverse[8])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, plane)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (gl.getError() !== gl.NO_ERROR) return false
    ctx.drawImage(canvas, 0, 0)
    return true
  }
}

let warpOnGpu: ReturnType<typeof makeGpuWarp> | undefined
let fallback: CanvasRenderingContext2D | undefined

function warpIn2d(ctx: CanvasRenderingContext2D, plane: CanvasRenderingContext2D, quad: Quad, inverse: Projector) {
  const width = ctx.canvas.width, height = ctx.canvas.height
  const left = Math.max(0, Math.floor(Math.min(...quad.map(p => p.x)) * width))
  const top = Math.max(0, Math.floor(Math.min(...quad.map(p => p.y)) * height))
  const cols = Math.min(width, Math.ceil(Math.max(...quad.map(p => p.x)) * width)) - left
  const rows = Math.min(height, Math.ceil(Math.max(...quad.map(p => p.y)) * height)) - top
  if (cols <= 0 || rows <= 0) return
  fallback ??= document.createElement('canvas').getContext('2d')!
  if (fallback.canvas.width !== cols || fallback.canvas.height !== rows) { fallback.canvas.width = cols; fallback.canvas.height = rows }
  const output = fallback.createImageData(cols, rows)
  const { width: sw, height: sh } = plane.canvas
  const data = plane.getImageData(0, 0, sw, sh).data
  const [a, b, c, d, e, f, g, h, i] = inverse
  for (let y = 0; y < rows; y++) {
    const v = (top + y + .5) / height
    const px = b * v + c, py = e * v + f, pw = h * v + i
    for (let x = 0; x < cols; x++) {
      const u = (left + x + .5) / width, w = g * u + pw
      if (Math.abs(w) < 1e-8) continue
      const sx = (a * u + px) / w, sy = (d * u + py) / w
      if (sx < 0 || sx > 1 || sy < 0 || sy > 1) continue
      const tx = Math.max(0, Math.min(sw - 1, sx * sw - .5)), ty = Math.max(0, Math.min(sh - 1, sy * sh - .5))
      const ix = Math.floor(tx), iy = Math.floor(ty), fx = tx - ix, fy = ty - iy
      const s00 = (iy * sw + ix) * 4, s10 = ix === sw - 1 ? s00 : s00 + 4
      const s01 = iy === sh - 1 ? s00 : s00 + sw * 4, s11 = s01 + (s10 - s00)
      const a00 = (1 - fx) * (1 - fy) * data[s00 + 3], a10 = fx * (1 - fy) * data[s10 + 3]
      const a01 = (1 - fx) * fy * data[s01 + 3], a11 = fx * fy * data[s11 + 3]
      const alpha = a00 + a10 + a01 + a11
      if (!alpha) continue
      const offset = (y * cols + x) * 4
      for (let channel = 0; channel < 3; channel++) {
        output.data[offset + channel] = (a00 * data[s00 + channel] + a10 * data[s10 + channel]
          + a01 * data[s01 + channel] + a11 * data[s11 + channel]) / alpha
      }
      output.data[offset + 3] = alpha
    }
  }
  fallback.putImageData(output, 0, 0)
  ctx.drawImage(fallback.canvas, left, top)
}

export function drawPerspectivePlane(ctx: CanvasRenderingContext2D, plane: CanvasRenderingContext2D, quad: Quad) {
  const inverse = inverseProjector(quadProjector(quad))
  if (warpOnGpu === undefined) warpOnGpu = makeGpuWarp()
  if (!warpOnGpu?.(ctx, plane.canvas, inverse)) warpIn2d(ctx, plane, quad, inverse)
}
