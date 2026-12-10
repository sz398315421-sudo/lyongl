import { zlibSync } from 'fflate'

const text = new TextEncoder()
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  let crc = n
  for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  return crc
})

function concatenate(parts: Uint8Array[]) {
  const output = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let offset = 0
  for (const part of parts) {
    output.set(part, offset)
    offset += part.length
  }
  return output
}

function pngChunk(type: string, data: Uint8Array) {
  const chunk = new Uint8Array(data.length + 12)
  const view = new DataView(chunk.buffer)
  view.setUint32(0, data.length)
  chunk.set(text.encode(type), 4)
  chunk.set(data, 8)
  let crc = 0xffffffff
  for (let i = 4; i < chunk.length - 4; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ chunk[i]) & 255]
  view.setUint32(chunk.length - 4, crc ^ 0xffffffff)
  return chunk
}

export function encodePng16(pixels: Float32Array, size: number) {
  const header = new Uint8Array(13)
  const headerView = new DataView(header.buffer)
  headerView.setUint32(0, size)
  headerView.setUint32(4, size)
  header[8] = 16
  header[9] = 6
  const stride = size * 8 + 1
  const rows = new Uint8Array(stride * size)
  for (let y = 0, i = 0; y < size; y++) {
    rows[y * stride] = 1
    let at = y * stride + 1
    for (let x = 0; x < size * 4; x++, i++, at += 2) {
      const value = Math.round(clamp(pixels[i]) * 65535)
      const left = x >= 4 ? Math.round(clamp(pixels[i - 4]) * 65535) : 0
      rows[at] = (value >>> 8) - (left >>> 8)
      rows[at + 1] = (value & 255) - (left & 255)
    }
  }
  return concatenate([
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    pngChunk('IHDR', header), pngChunk('IDAT', zlibSync(rows, { level: 3 })), pngChunk('IEND', new Uint8Array()),
  ])
}

function exrAttribute(name: string, type: string, value: Uint8Array) {
  const length = new Uint8Array(4)
  new DataView(length.buffer).setUint32(0, value.length, true)
  return concatenate([text.encode(name + '\0' + type + '\0'), length, value])
}

export function encodeExr(pixels: Float32Array, size: number) {
  const prefix = new Uint8Array(8)
  new DataView(prefix.buffer).setUint32(0, 20000630, true)
  prefix[4] = 2
  const dataWindow = new Uint8Array(16)
  const windowView = new DataView(dataWindow.buffer)
  windowView.setInt32(8, size - 1, true)
  windowView.setInt32(12, size - 1, true)
  const one = Uint8Array.of(0, 0, 128, 63)
  const channels = concatenate([
    ...['A', 'B', 'G', 'R'].map(name => Uint8Array.of(name.charCodeAt(0), 0, 2, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0)),
    Uint8Array.of(0),
  ])
  const header = concatenate([
    prefix, exrAttribute('channels', 'chlist', channels), exrAttribute('compression', 'compression', Uint8Array.of(0)),
    exrAttribute('dataWindow', 'box2i', dataWindow), exrAttribute('displayWindow', 'box2i', dataWindow),
    exrAttribute('lineOrder', 'lineOrder', Uint8Array.of(0)), exrAttribute('pixelAspectRatio', 'float', one),
    exrAttribute('screenWindowCenter', 'v2f', new Uint8Array(8)), exrAttribute('screenWindowWidth', 'float', one), Uint8Array.of(0),
  ])
  const payload = size * 16
  const first = header.length + size * 8
  const output = new Uint8Array(first + size * (payload + 8))
  output.set(header)
  const view = new DataView(output.buffer)
  for (let y = 0; y < size; y++) {
    let offset = first + y * (payload + 8)
    view.setBigUint64(header.length + y * 8, BigInt(offset), true)
    view.setInt32(offset, y, true)
    view.setUint32(offset + 4, payload, true)
    offset += 8
    for (let channel = 3; channel >= 0; channel--) for (let x = 0; x < size; x++, offset += 4) {
      view.setFloat32(offset, pixels[(y * size + x) * 4 + channel], true)
    }
  }
  return output
}
