import { ArrowLeft, BookmarkSimple, DownloadSimple, UploadSimple, SquaresFour, Waveform, Stack } from '@phosphor-icons/react'
import { GridNineIcon as GridNine } from '@phosphor-icons/react/GridNine'

export type StudioView = 'effects' | 'wave' | 'texture' | 'material' | 'saved'

export function StudioBrand() {
  return <div className="brand" aria-label="像素造物 v0.4">
    <span className="brand-mark" aria-hidden="true"><i/><i/><i/><i/></span><span>像素造物</span><span className="brand-version">v0.4</span>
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

export function StudioActions({ onSave, onExport, onImport, onBackToSaved, disabled = false }: {
  onSave: () => void; onExport: () => void; onImport?: () => void; onBackToSaved?: () => void; disabled?: boolean
}) {
  return <div className="header-right studio-actions">
    {onBackToSaved && <button type="button" className="button quiet back-to-saved" onClick={onBackToSaved}
      aria-label="返回收藏" title="返回收藏"><ArrowLeft size={17}/><span>返回收藏</span></button>}
    {onImport && <button className="button quiet import-project" onClick={onImport}><UploadSimple size={17}/>导入 JSON</button>}
    <button className="button quiet save-top" onClick={onSave} disabled={disabled}><BookmarkSimple size={17}/>收藏作品</button>
    <button className="button primary" onClick={onExport} disabled={disabled}><DownloadSimple size={18}/>导出作品</button>
  </div>
}
