import { CheckIcon as Check } from '@phosphor-icons/react/Check'
import { DownloadSimpleIcon as Download } from '@phosphor-icons/react/DownloadSimple'
import { XIcon as X } from '@phosphor-icons/react/X'
import { useEffect, useRef, useState } from 'react'
import { fitWithin } from '../canvas-settings'
import { download } from '../download'
import { drawTexture } from './engine'
import { makeTextureProject } from './project'
import type { TextureDocument } from './model'
import type { MotionPreview } from './motion'
import type { TextureSample } from './samples'

function render(sample: TextureSample, doc: TextureDocument, preview?: MotionPreview, thumbnail = false) {
  const board = thumbnail ? fitWithin(doc.board, 256) : doc.board
  if (board.width * board.height > 36_000_000) throw new Error('PNG 最大支持 3600 万像素，请调小画布尺寸。')
  const canvas = document.createElement('canvas')
  canvas.width = board.width
  canvas.height = board.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建导出画布。')
  drawTexture(ctx, sample.design, doc, doc.board, preview)
  return canvas
}

export function textureThumbnail(sample: TextureSample, doc: TextureDocument) {
  return render(sample, doc, undefined, true).toDataURL('image/webp', .86)
}

async function exportTexture(sample: TextureSample, doc: TextureDocument, type: 'PNG' | 'JSON', preview?: MotionPreview) {
  const name = sample.title
  if (type === 'JSON') {
    download(new Blob([JSON.stringify(makeTextureProject(sample, doc), null, 2)], { type: 'application/json' }), name + '.json')
    return
  }
  const canvas = render(sample, doc, preview)
  const png = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('无法生成 PNG，请调小画布尺寸。')), 'image/png')
  })
  download(png, name + '.png')
}

export function TextureExport({ sample, doc, preview, onClose, onDone }: {
  sample: TextureSample; doc: TextureDocument; preview?: MotionPreview
  onClose: () => void; onDone: (format: string) => void
}) {
  const [format, setFormat] = useState<'PNG' | 'JSON'>('PNG')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])

  async function save() {
    setBusy(true)
    setError('')
    try {
      await exportTexture(sample, doc, format, preview)
      onDone(format)
      onClose()
    } catch (error) { setError((error as Error).message) }
    finally { setBusy(false) }
  }

  return <dialog ref={dialog} className="texture-dialog texture-export-dialog" aria-labelledby="texture-export-title"
    onCancel={e => { if (busy) e.preventDefault() }} onClose={onClose}>
    <header><h2 id="texture-export-title">导出作品</h2>
      <button type="button" className="icon-button" aria-label="关闭导出窗口" disabled={busy} onClick={onClose}><X size={20}/></button>
    </header>
    <form onSubmit={event => { event.preventDefault(); void save() }}>
      <fieldset disabled={busy}>
        <legend className="field-label">导出格式</legend>
        <div className="format-grid">{(['PNG', 'JSON'] as const).map(item => <button type="button" key={item} aria-pressed={item === format}
          className={item === format ? 'selected' : ''} onClick={() => setFormat(item)}>
          <strong>{item}</strong>{item === format && <Check size={15}/>}
        </button>)}</div>
      </fieldset>
      <p className="texture-hint">{format === 'PNG' ? doc.board.width + ' × ' + doc.board.height + (doc.seamless ? ' 像素 · 无缝平铺单元' : ' 像素 · 当前纹理帧') : '保留参数、关键帧和已上传的图片。'}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <footer><button type="button" className="button quiet" disabled={busy} onClick={onClose}>取消</button>
        <button type="submit" className="button primary" disabled={busy}><Download size={17}/>{busy ? '导出中…' : '下载 ' + format}</button></footer>
    </form>
  </dialog>
}
