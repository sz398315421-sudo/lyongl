import { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { drawTexture } from './engine'
import type { Field, ImageView, TextureDocument } from './model'
import type { MotionPreview } from './motion'
import type { TextureSample } from './samples'

export const TextureCanvas = memo(function TextureCanvas({ sample, doc, label, preview, heatmap, view, repeats = 1 }: {
  sample: TextureSample; doc: TextureDocument; label?: string; preview?: MotionPreview; heatmap?: Field; view?: ImageView; repeats?: 1 | 3
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const tile = useRef<HTMLCanvasElement>(null)
  const draw = useCallback(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx || !canvas.clientWidth) return
    const dpr = Math.min(3, window.devicePixelRatio || 1, 2560 / Math.max(canvas.clientWidth, canvas.clientHeight))
    const width = Math.round(canvas.clientWidth * dpr / repeats) * repeats
    const height = Math.round(canvas.clientHeight * dpr / repeats) * repeats
    if (!width || !height) return
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    if (repeats === 1) {
      drawTexture(ctx, sample.design, doc, doc.board, preview, heatmap, view)
      return
    }

    const unit = tile.current ??= document.createElement('canvas')
    const unitWidth = width / repeats, unitHeight = height / repeats
    if (unit.width !== unitWidth || unit.height !== unitHeight) {
      unit.width = unitWidth
      unit.height = unitHeight
    }
    const tileContext = unit.getContext('2d')
    if (!tileContext) return
    drawTexture(tileContext, sample.design, doc, doc.board, preview)
    ctx.clearRect(0, 0, width, height)
    for (let row = 0; row < repeats; row++) {
      for (let column = 0; column < repeats; column++) ctx.drawImage(unit, column * unitWidth, row * unitHeight)
    }
  }, [sample, doc, preview, heatmap, view, repeats])
  const latestDraw = useRef(draw)
  useLayoutEffect(() => {
    latestDraw.current = draw
    draw()
  }, [draw])
  useEffect(() => {
    const observer = new ResizeObserver(() => latestDraw.current())
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return <canvas ref={ref} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label || undefined}/>
})
