import { clamp, rgb } from './model'
import type { Params } from './model'

type Palette = Required<Pick<Params, 'stops' | 'coreColor' | 'bodyColor' | 'edgeColor' | 'haloColor' | 'paletteMain'>>

export function normalizePaletteHex(value: string) {
  const digits = value.trim().toLowerCase().replace(/^#/, '')
  if (/^[0-9a-f]{6}$/.test(digits)) return '#' + digits
  if (/^[0-9a-f]{3}$/.test(digits)) return '#' + [...digits].map(digit => digit.repeat(2)).join('')
}

const linearize = (channel: number) => channel <= 0.04045
  ? channel / 12.92
  : ((channel + 0.055) / 1.055) ** 2.4

const encode = (channel: number) => channel <= 0.0031308
  ? channel * 12.92
  : 1.055 * channel ** (1 / 2.4) - 0.055

// Oklab conversion matrices from Björn Ottosson's public-domain reference.
// https://bottosson.github.io/posts/oklab/#converting-from-linear-srgb-to-oklab
function toOklch(hex: string) {
  const [r, g, b] = rgb(hex).map(linearize)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const lightness = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
  const yellow = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
  const chroma = Math.hypot(a, yellow)
  return { lightness, chroma: chroma < 0.002 ? 0 : chroma, hue: Math.atan2(yellow, a) }
}

function fromOklch(lightness: number, chroma: number, hue: number) {
  const cos = Math.cos(hue)
  const sin = Math.sin(hue)
  const channels = (c: number) => {
    const a = c * cos
    const b = c * sin
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s = (lightness - 0.0894841775 * a - 1.2914855480 * b) ** 3
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
    ]
  }
  const inGamut = (values: number[]) => values.every(value => value >= 0 && value <= 1)
  let values = channels(chroma)
  if (!inGamut(values)) {
    // Bring saturated shades into sRGB without shifting their hue or lightness.
    let low = 0, high = chroma
    for (let i = 0; i < 12; i++) {
      const mid = (low + high) / 2
      if (inGamut(channels(mid))) low = mid
      else high = mid
    }
    values = channels(low)
  }
  return '#' + values.map(value => Math.round(encode(clamp(value)) * 255).toString(16).padStart(2, '0')).join('')
}

export function analogousPalette(main: string): Palette {
  const { lightness, chroma, hue } = toOklch(main)
  const tone = (light: number, saturation: number, degrees: number) =>
    fromOklch(light, chroma * saturation, hue + degrees * Math.PI / 180)

  const edgeColor = tone(clamp(lightness - 0.19, 0.20, 0.70), 0.82, -23)
  const coreColor = tone(clamp(lightness + 0.24, 0.72, 0.97), 0.45, -7)
  const haloColor = tone(clamp(lightness - 0.02, 0.43, 0.82), 1.08, 14)
  const stops = [
    { position: 0, color: edgeColor, alpha: 1 },
    { position: 0.24, color: tone(clamp(lightness + 0.07, 0.37, 0.92), 0.92, -13), alpha: 1 },
    { position: 0.5, color: main, alpha: 1 },
    { position: 0.76, color: tone(clamp(lightness + 0.04, 0.33, 0.89), 0.99, 13), alpha: 1 },
    { position: 1, color: tone(clamp(lightness - 0.12, 0.23, 0.75), 0.87, 23), alpha: 1 },
  ]
  return { stops, coreColor, bodyColor: main, edgeColor, haloColor, paletteMain: main }
}
