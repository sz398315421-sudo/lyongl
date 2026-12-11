import { ArrowLeft, ArrowClockwise, BookmarkSimple, DownloadSimple, UploadSimple, SquaresFour, Waveform, Stack } from '@phosphor-icons/react'
import { GridNineIcon as GridNine } from '@phosphor-icons/react/GridNine'

export type StudioView = 'effects' | 'wave' | 'texture' | 'material' | 'saved'

export function StudioBrand() {
  return <div className="brand" aria-label="像素造物 v0.37">
    <span className="brand-mark" aria-hidden="true"><i/><i/><i/><i/></span><span>像素造物</span><span className="brand-version">v0.37</span>
  </div>
}

export function StudioRail({ active, hasSaved, onSelect }: {
  active: StudioView; hasSaved?: boolean; onSelect: (view: StudioView) => void
}) {
  const tools = [
    { id: 'effects', name: '图像', description: '图像效果', Icon: SquaresFour },
    { id: 'wave', name: '音波', description: '程序音波', Icon: Waveform },
    { id: 'texture', name: '纹理', description: '程序化纹理', Icon: GridNine },
    { id: 'material', name: '材质', description: '材质工作台', Icon: Stack },
    { id: 'saved', name: '收藏', description: '我的收藏', Icon: BookmarkSimple },
  ] as const
  return <nav className="rail" aria-label="工作台导航"><div className="rail-top">
    {tools.map(({ id, name, description, Icon }) =>
      <button key={id} className={`rail-button ${active === id ? 'active' : ''}`} aria-label={description}
        aria-current={active === id ? 'page' : undefined} title={description} onClick={() => onSelect(id)}>
        <Icon size={23} weight={active === id ? 'fill' : 'regular'}/><span>{name}</span>
        {id === 'saved' && hasSaved && <i className="saved-dot"/>}
      </button>)}
  </div></nav>
}

export function StudioActions({ onSave, onExport, onImport, onBackToSaved, onUpdate, updateDisabled = false, disabled = false }: {
  onSave: () => void; onExport: () => void; onImport?: () => void; onBackToSaved?: () => void; onUpdate?: () => void; updateDisabled?: boolean; disabled?: boolean
}) {
  const saveLabel = onUpdate ? '另存为新收藏' : '收藏作品'
  return <div className={`header-right studio-actions ${onUpdate ? 'editing-collection' : ''}`}>
    {onBackToSaved && <button type="button" className="button quiet back-to-saved" onClick={onBackToSaved}
      aria-label="返回收藏" title="返回收藏"><ArrowLeft size={17}/><span>返回收藏</span></button>}
    {onImport && <button className="button quiet import-project" onClick={onImport} aria-label="导入 JSON" title="导入 JSON"><UploadSimple size={17}/><span>导入 JSON</span></button>}
    {onUpdate && <button className="button quiet update-collection" onClick={onUpdate} disabled={disabled || updateDisabled}
      aria-label="更新收藏" title="更新收藏"><ArrowClockwise size={17}/><span>更新收藏</span></button>}
    <button className={`button quiet ${onUpdate ? 'save-copy' : 'save-top'}`} onClick={onSave} disabled={disabled}
      aria-label={saveLabel} title={saveLabel}><BookmarkSimple size={17}/><span>{saveLabel}</span></button>
    <button className="button primary export-top" onClick={onExport} disabled={disabled}
      aria-label="导出作品" title="导出作品"><DownloadSimple size={18}/><span>导出作品</span></button>
  </div>
}
