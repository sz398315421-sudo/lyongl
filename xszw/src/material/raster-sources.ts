import type { Graph } from './graph'
import type { MaterialMaps } from './render'

export async function rasterSources(graph: Graph, size: number): Promise<MaterialMaps> {
  const maps: MaterialMaps = {}
  const sources = Object.entries(graph.nodes).filter(([, n]) => ['image_import', 'type_text'].includes(n.kind))
  if (!sources.length) return maps
  const canvas = new OffscreenCanvas(size, size)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return maps
  for (const [id, node] of sources) {
    const param = (key: string) => node.params[key]?.value
    ctx.clearRect(0, 0, size, size)
    if (node.kind === 'image_import') {
      const image = param('image') as { embedded_base64?: string; path?: string } | undefined
      if (!image?.embedded_base64) {
        if (image?.path) throw new Error('此工程引用外部图像，请在图像导入节点重新选择文件。')
        continue
      }
      const bytes = Uint8Array.from(atob(image.embedded_base64), c => c.charCodeAt(0))
      const bitmap = await createImageBitmap(new Blob([bytes]))
      try { ctx.drawImage(bitmap, 0, 0, size, size) } finally { bitmap.close() }
    } else {
      const text = String(param('text') ?? '材质').slice(0, 512)
      const family = String(param('font_family') || 'sans-serif').replace(/[^\p{L}\p{N} _-]/gu, '')
      ctx.font = `${Math.max(1, Math.min(size * 4, Number(param('size') ?? .2) * size))}px ${family || 'sans-serif'}`
      ctx.textAlign = param('align') === 'Left' ? 'left' : param('align') === 'Right' ? 'right' : 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#fff'
      ctx.fillText(text, ctx.textAlign === 'left' ? size * .05 : ctx.textAlign === 'right' ? size * .95 : size / 2, size / 2, size * .9)
    }
    const pixels = ctx.getImageData(0, 0, size, size).data
    if (node.kind !== 'image_import' || param('grayscale')) for (let i = 0; i < pixels.length; i += 4) {
      const gray = (pixels[i] * .2126 + pixels[i + 1] * .7152 + pixels[i + 2] * .0722) * pixels[i + 3] / 255
      pixels[i] = pixels[i + 1] = pixels[i + 2] = gray
      pixels[i + 3] = 255
    }
    maps[id] = pixels
  }
  return maps
}
