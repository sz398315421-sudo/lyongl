import { CaretRightIcon as CaretRight } from '@phosphor-icons/react/CaretRight'
import { CheckIcon as Check } from '@phosphor-icons/react/Check'
import { GridFourIcon as GridFour } from '@phosphor-icons/react/GridFour'
import { GridNineIcon as GridNine } from '@phosphor-icons/react/GridNine'
import { HexagonIcon as Hexagon } from '@phosphor-icons/react/Hexagon'
import { ImageSquareIcon as ImageSquare } from '@phosphor-icons/react/ImageSquare'
import { StackIcon as Stack } from '@phosphor-icons/react/Stack'
import { TriangleIcon as Triangle } from '@phosphor-icons/react/Triangle'
import { XIcon as X } from '@phosphor-icons/react/X'
import { memo, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { ImageView, TextureDocument } from './model'
import type { MotionPreview } from './motion'
import { groups, textureSamples } from './samples'
import type { TextureSample } from './samples'
import { TextureCanvas } from './TextureCanvas'

export type Category = (typeof groups)[number]['id']
const categoryIcons = { dots: GridNine, triangles: Triangle, compound: Stack, fusion: Hexagon, image: ImageSquare }

type PresetsProps = {
  selected: TextureSample
  documents: Readonly<Record<string, { current: TextureDocument }>>
  onSample: (sample: TextureSample) => void
}

function PreviewFootprint({ sample, doc, label, preview, view, repeats }: {
  sample: TextureSample; doc: TextureDocument; label?: string; preview?: MotionPreview; view?: ImageView; repeats?: 1 | 3
}) {
  return <div className={'texture-footprint' + (doc.transparent ? ' checker' : '')}
    style={{ '--footprint': doc.board.width / doc.board.height } as CSSProperties}>
    <TextureCanvas sample={sample} doc={doc} label={label} preview={preview} view={view} repeats={repeats}/>
  </div>
}

function PresetCard({ sample, doc, active, onSelect }: {
  sample: TextureSample; doc: TextureDocument; active: boolean; onSelect: () => void
}) {
  return <button type="button" className={'preset-card' + (active ? ' selected' : '')}
    aria-pressed={active} title={sample.description} onClick={onSelect}>
    <div className="preset-art texture-frame">
      <PreviewFootprint sample={sample} doc={doc}/>
      {active && <span className="preset-check"><Check size={12} weight="bold" aria-hidden="true"/></span>}
    </div>
    <strong>{sample.title}</strong>
  </button>
}

function PresetGrid({ category, selected, documents, onSample }: PresetsProps & { category: Category }) {
  return <div className="preset-grid">
    {textureSamples.filter(sample => sample.design.family === category).map(sample =>
      <PresetCard key={sample.id} sample={sample} doc={documents[sample.id]?.current ?? sample.document}
        active={selected.id === sample.id} onSelect={() => onSample(sample)}/>)}
  </div>
}

export const TextureLibrary = memo(function TextureLibrary({ mobileOpen, onClose, onGallery, onCategory, ...presets }: PresetsProps & {
  mobileOpen: boolean; onClose: () => void; onGallery: () => void; onCategory: (category: Category) => void
}) {
  const category = presets.selected.design.family
  return <aside className={'library texture-library' + (mobileOpen ? ' mobile-visible' : '')} id="texture-presets" aria-label="纹理预设">
    <div className="library-heading">
      <h1>预设</h1>
      <div className="texture-library-actions">
        <button type="button" className="icon-button" aria-label="打开预设画廊" title="预设画廊" onClick={onGallery}><GridFour size={18}/></button>
        <button type="button" className="icon-button mobile-close" aria-label="关闭纹理预设" onClick={onClose}><X size={19}/></button>
      </div>
    </div>
    <div className="effect-list" role="group" aria-label="纹理类别">
      {groups.map(group => {
        const Icon = categoryIcons[group.id], current = category === group.id
        return <button type="button" className={'effect-button' + (current ? ' selected' : '')}
          aria-pressed={current} key={group.id} onClick={() => onCategory(group.id)}>
          <span className="effect-symbol"><Icon size={20}/></span><span>{group.tab}</span>
          {current && <CaretRight size={13}/>}
        </button>
      })}
    </div>
    {category !== 'image' && <>
      <div className="library-section-heading"><h2>{groups.find(group => group.id === category)?.title}</h2></div>
      <PresetGrid {...presets} category={category}/>
    </>}
  </aside>
})

export function PresetGallery({ onClose, ...presets }: PresetsProps & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} className="texture-dialog texture-gallery-dialog" aria-labelledby="texture-gallery-title" onClose={onClose}>
    <header>
      <h2 id="texture-gallery-title">预设画廊</h2>
      <form method="dialog"><button className="icon-button" aria-label="关闭预设画廊" autoFocus><X size={19}/></button></form>
    </header>
    <div className="texture-gallery">
      {groups.filter(group => group.id !== 'image').map(group => <section className="texture-group" key={group.id} aria-labelledby={'texture-' + group.id}>
        <h3 id={'texture-' + group.id}>{group.title}</h3>
        <p>{group.note}</p>
        <PresetGrid {...presets} category={group.id}/>
      </section>)}
    </div>
  </dialog>
}

export function LargePreview({ sample, doc, preview, view, onClose }: {
  sample: TextureSample; doc: TextureDocument; preview?: MotionPreview; view?: ImageView; onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  const [tiled, setTiled] = useState(doc.seamless)
  return <dialog ref={dialog} className="texture-dialog" aria-labelledby="texture-dialog-title" onClose={onClose}>
    <header>
      <h2 id="texture-dialog-title">{sample.title}</h2>
      {doc.seamless && <div className="texture-preview-mode" role="group" aria-label="平铺预览模式">
        <button type="button" className="button quiet" aria-pressed={!tiled} onClick={() => setTiled(false)}>单张</button>
        <button type="button" className="button quiet" aria-pressed={tiled} onClick={() => setTiled(true)}>3 × 3 平铺</button>
      </div>}
      <form method="dialog"><button className="icon-button" aria-label="关闭大图预览" autoFocus><X size={19}/></button></form>
    </header>
    <div className="texture-dialog-art"><PreviewFootprint sample={sample} doc={doc} label={sample.title + (tiled ? '平铺预览' : '大图')} preview={preview} view={view} repeats={tiled ? 3 : 1}/></div>
  </dialog>
}
