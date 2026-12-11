import { ArrowClockwiseIcon as Redo } from '@phosphor-icons/react/ArrowClockwise'
import { ArrowCounterClockwiseIcon as Undo } from '@phosphor-icons/react/ArrowCounterClockwise'
import { CaretDownIcon as CaretDown } from '@phosphor-icons/react/CaretDown'
import { CheckIcon as Check } from '@phosphor-icons/react/Check'
import { CircleHalfIcon as CircleHalf } from '@phosphor-icons/react/CircleHalf'
import { CornersOutIcon as CornersOut } from '@phosphor-icons/react/CornersOut'
import { EyeIcon as Eye } from '@phosphor-icons/react/Eye'
import { EyeSlashIcon as EyeSlash } from '@phosphor-icons/react/EyeSlash'
import { FrameCornersIcon as FrameCorners } from '@phosphor-icons/react/FrameCorners'
import { MinusIcon as Minus } from '@phosphor-icons/react/Minus'
import { PlusIcon as Plus } from '@phosphor-icons/react/Plus'
import { GridFourIcon as GridFour } from '@phosphor-icons/react/GridFour'
import { SidebarSimpleIcon as SidebarSimple } from '@phosphor-icons/react/SidebarSimple'
import { SlidersHorizontalIcon as Sliders } from '@phosphor-icons/react/SlidersHorizontal'
import { IconButton, NumberBox, Popover } from '../StudioControls'
import { sizes } from '../wave/model'
import { resizeBoard } from './model'
import type { ImageView, TextureDocument } from './model'
import type { OnEdit } from './TextureInspector'
import type { TextureSample } from './samples'

const backgrounds = [
  { label: '黑色', color: '#000000' },
  { label: '白色', color: '#ffffff' },
  { label: '透明', color: null },
] as const

export function TextureCanvasBar({ sample, doc, onEdit, canUndo, canRedo, onUndo, onRedo, panel, onPresets, onProperties, perspectiveActive, onPerspective }: {
  sample: TextureSample; doc: TextureDocument; onEdit: OnEdit
  canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void
  perspectiveActive: boolean; onPerspective?: () => void
  panel: 'presets' | 'properties' | null; onPresets: () => void; onProperties: () => void
}) {
  const { board } = doc
  const size = (width: number, height: number) => onEdit(doc => resizeBoard(doc, { width: Math.round(width), height: Math.round(height) }))
  return <div className="wave-mode texture-canvas-bar-shell">
    <div className="workspace-bar wave-workspace-bar texture-workspace-bar">
      <IconButton className="texture-open-library" label="打开纹理预设" aria-expanded={panel === 'presets'}
        aria-controls="texture-presets" onClick={onPresets}><SidebarSimple size={18}/></IconButton>
      <div className="breadcrumb texture-stage-title"><strong>{sample.title}</strong></div>
      <div className="header-tools">
        {onPerspective && <button type="button" className="top-control texture-perspective-tool"
          aria-label={perspectiveActive ? '完成透视编辑' : '在画板编辑透视'}
          aria-pressed={perspectiveActive} onClick={onPerspective}>
          {perspectiveActive ? <Check size={15}/> : <GridFour size={15}/>}<span>{perspectiveActive ? '完成' : '透视'}</span>
        </button>}
        <div className="history-buttons">
          <IconButton label="撤销" disabled={!canUndo} onClick={onUndo}><Undo size={16}/></IconButton>
          <IconButton label="重做" disabled={!canRedo} onClick={onRedo}><Redo size={16}/></IconButton>
        </div>
        <span className="vline"/>
        <Popover className="align-right texture-size-menu" trigger={(open, toggle) =>
          <button type="button" className="top-control" aria-label="设置画布尺寸" aria-expanded={open} onClick={toggle}>
            <FrameCorners size={15}/><span>{board.width} × {board.height}</span><CaretDown size={11}/>
          </button>}>
          {close => <div className="menu-list">
            <button type="button" className="menu-option" onClick={() => { size(sample.board.width, sample.board.height); close() }}>预设尺寸</button>
            {sizes.map(([width, height]) => <button type="button" key={width + 'x' + height} className="menu-option"
              onClick={() => { size(width, height); close() }}>
              <span>{width} × {height}</span>{width === board.width && height === board.height && <Check size={13}/>}
            </button>)}
            <div className="custom-size"><span>自定义画布</span><div className="size-inputs">
              <NumberBox label="画布宽度" min={64} max={8192} value={board.width} defaultValue={sample.board.width} onChange={width => size(width, board.height)}/><span>×</span>
              <NumberBox label="画布高度" min={64} max={8192} value={board.height} defaultValue={sample.board.height} onChange={height => size(board.width, height)}/>
            </div></div>
          </div>}
        </Popover>
        <Popover className="align-right" trigger={(open, toggle) =>
          <button type="button" className="top-control texture-background-trigger" aria-label="画布背景" aria-expanded={open} onClick={toggle}>
            <CircleHalf size={16}/><span>背景</span><CaretDown size={11}/>
          </button>}>
          {close => <div className="menu-list">
            {backgrounds.map(({ label, color }) => <button type="button" className="menu-option" key={label} onClick={() => {
              onEdit(doc => ({ ...doc, transparent: color === null, background: color ?? doc.background }))
              close()
            }}>{label}</button>)}
            <label className="menu-option">自定义背景色 <input type="color" aria-label="画布背景色" value={doc.background}
              onChange={e => { const background = e.currentTarget.value; onEdit(doc => ({ ...doc, transparent: false, background })) }}/></label>
          </div>}
        </Popover>
        <IconButton className="mobile-properties" label="打开纹理参数" aria-expanded={panel === 'properties'}
          aria-controls="texture-properties" onClick={onProperties}><Sliders size={18}/></IconButton>
      </div>
    </div>
  </div>
}

const views = { original: '原图', matrix: '矩阵', split: '对比' } as const
export function TextureCanvasTools({ zoom, onZoom, handles, onHandles, onPreview, seamless, view, hasImage, onView }: {
  zoom: number; onZoom: (v: number) => void; handles: boolean; onHandles: () => void; onPreview: () => void
  seamless: boolean; view: ImageView; hasImage: boolean; onView: (view: ImageView) => void
}) {
  return <div className="wave-mode texture-stage-tools">
    {hasImage && <div className="texture-image-views" role="group" aria-label="图片预览模式">
      {(Object.keys(views) as ImageView[]).map(id =>
        <button type="button" key={id} className={'icon-button' + (view === id ? ' active' : '')}
          aria-pressed={view === id} onClick={() => onView(id)}>{views[id]}</button>)}
    </div>}
    <div className="toolgroup">
      <IconButton label={handles ? '隐藏编辑手柄' : '显示编辑手柄'} aria-pressed={handles} onClick={onHandles}>
        {handles ? <Eye size={16}/> : <EyeSlash size={16}/>}
      </IconButton>
      <span className="vline"/>
      <IconButton label="缩小画布" disabled={zoom <= 25} onClick={() => onZoom(zoom - 25)}><Minus size={15}/></IconButton>
      <button type="button" className="zoom-readout" aria-label="重置画布缩放" title="适应画布" onClick={() => onZoom(100)}>{zoom}%</button>
      <IconButton label="放大画布" disabled={zoom >= 200} onClick={() => onZoom(zoom + 25)}><Plus size={15}/></IconButton>
      <span className="vline"/>
      <IconButton label={seamless ? '平铺预览' : '放大预览'} onClick={onPreview}><CornersOut size={17}/></IconButton>
    </div>
  </div>
}
