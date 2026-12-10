import { fitWithin } from '../canvas-settings'

export type ImageSource = {
  name: string
  width: number
  height: number
  surface: HTMLCanvasElement
}

export const imageFormats = '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'

export async function loadImageSource(file: File): Promise<ImageSource> {
  if (!file.size || file.size > 20 * 1024 * 1024) throw new Error('请选择不超过 20 MB 的 JPG、PNG 或 WebP 图片。')
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => header[i] === byte)
  const webp = String.fromCharCode(...header.subarray(0, 4)) === 'RIFF'
    && String.fromCharCode(...header.subarray(8, 12)) === 'WEBP'
  if (!jpeg && !png && !webp) throw new Error('请选择有效的 JPG、PNG 或 WebP 图片。')
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) }
  catch { throw new Error('图片无法解码，请换一张图片。') }

  try {
    const { width, height } = bitmap
    const size = fitWithin({ width, height }, 1536)
    const surface = document.createElement('canvas')
    surface.width = size.width
    surface.height = size.height
    const ctx = surface.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, surface.width, surface.height)
    return { name: file.name, width, height, surface }
  } finally {
    bitmap.close()
  }
}
