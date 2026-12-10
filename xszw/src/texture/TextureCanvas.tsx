import { memo, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { drawTexture } from './engine'
import type { Field, ImageView, TextureDocument } from './model'
import type { MotionPreview } from './motion'
import type { TextureSample } from './samples'

export const TextureCanvas = memo(function TextureCanvas({ sample, doc, label, preview, heatmap, view }: {
  sample: TextureSample; doc: TextureDocument; label?: string; preview?: MotionPreview; heatmap?: Field; view?: ImageView
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const draw = useCallback(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx || !canvas.clientWidth) return
    const dpr = Math.min(3, window.devicePixelRatio || 1, 2560 / Math.max(canvas.clientWidth, canvas.clientHeight))
    const width = Math.round(canvas.clientWidth * dpr)
    const height = Math.round(canvas.clientHeight * dpr)
    if (!width || !height) return
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    drawTexture(ctx, sample.design, doc, doc.board, preview, heatmap, view)
  }, [sample, doc, preview, heatmap, view])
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
