import type { GlassParams } from '@/types'

export const DEFAULT_GLASS_PARAMS: GlassParams = {
  mapSource: 'frosted', blur: 18, softness: 18, scale: 30, refraction: 42,
  grain: 12, angle: 0, tintColor: '#ffffff', tintIntensity: 4,
  saturation: 100, contrast: 100, sharpness: 0, seed: 17,
}

export function randomizeGlassParams(): GlassParams {
  const modes = ['frosted','ribbed','mosaic'] as const
  const colors = ['#ffffff','#d7eaff','#ffdbaf','#ffd8e9','#c5f3e7']
  return { ...DEFAULT_GLASS_PARAMS,
    mapSource: modes[Math.floor(Math.random()*modes.length)],
    blur: Math.round(Math.random()*30), softness: Math.round(Math.random()*75),
    scale: 18+Math.round(Math.random()*80), refraction: 20+Math.round(Math.random()*100),
    grain: Math.round(Math.random()*25), angle: Math.round(Math.random()*180),
    tintColor: colors[Math.floor(Math.random()*colors.length)], tintIntensity: Math.round(Math.random()*24),
    saturation: 75+Math.round(Math.random()*65), contrast: 90+Math.round(Math.random()*30),
    sharpness: Math.round(Math.random()*25), seed: Math.floor(Math.random()*10000),
  }
}

const textures = new Map<string, Promise<HTMLImageElement>>()
const readyTextures = new Map<string, HTMLImageElement>()
export function getGlassTexture(url?: string): HTMLImageElement | undefined { return url ? readyTextures.get(url) : undefined }
export function loadGlassTexture(url: string): Promise<HTMLImageElement> {
  const cached = textures.get(url)
  if (cached) return cached
  const promise = new Promise<HTMLImageElement>((resolve,reject) => {
    const image = new Image()
    image.onload = () => { readyTextures.set(url,image); resolve(image) }
    image.onerror = () => { textures.delete(url); reject(new Error('纹理读取失败，请换一张图片。')) }
    image.src = url
  })
  textures.set(url,promise)
  return promise
}
