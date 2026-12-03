import { BookmarkSimple, SquaresFour, Waveform } from '@phosphor-icons/react'

export type StudioView = 'effects' | 'wave' | 'saved'

export function StudioBrand() {
  return <div className="brand" aria-label="像素造物 v0.2">
    <span className="brand-mark" aria-hidden="true"><i/><i/><i/><i/></span><span>像素造物</span><span className="brand-version">v0.2</span>
  </div>
}

export function StudioRail({ active, hasSaved, onSelect }: {
  active: StudioView; hasSaved?: boolean; onSelect: (view: StudioView) => void
}) {
  const tools = [
    { id: 'effects', name: '创作', description: '效果预设', Icon: SquaresFour },
    { id: 'wave', name: '音波', description: '程序音波', Icon: Waveform },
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
