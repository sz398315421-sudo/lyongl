import { useState, type ReactNode } from 'react'
import { MagnifyingGlass, Plus, X } from '@phosphor-icons/react'
import { definitions, examples } from './graph'
import { nodeGroups } from './node-library'

const categories = ['全部', ...Object.keys(nodeGroups)]
const library = Object.entries(nodeGroups).map(([category, contents]) => ({
  category,
  items: Object.entries(contents).map(([kind, [cell, hint]]) => {
    const { label: fullName, name } = definitions[kind]
    const label = kind === 'output_orm' ? '合并通道输出' : fullName
    return { kind, cell, hint, label, search: [category, label, fullName, hint, name, kind].join(' ').toLowerCase() }
  }),
}))

export function NodeLibrary({ full, onAdd, children }: {
  full: boolean
  onAdd: (kind: string) => void
  children: ReactNode
}) {
  const [presets, setPresets] = useState(false)
  const [category, setCategory] = useState('全部')
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const groups = library
    .filter(group => category === '全部' || group.category === category)
    .map(group => ({ ...group, items: group.items.filter(item => item.search.includes(term)) }))
    .filter(group => group.items.length)

  return <>
    <div className="mc-library-switch" role="group" aria-label="材质资源">
      <button aria-pressed={!presets} onClick={() => setPresets(false)}>节点库<span>{Object.keys(definitions).length}</span></button>
      <button aria-pressed={presets} onClick={() => setPresets(true)}>预设<span>{examples.length}</span></button>
    </div>
    {presets ? <div className="mc-library-scroll">{children}</div> : <>
      <div className="mc-library-search">
        <MagnifyingGlass size={15}/>
        <input className="text-input" placeholder="搜索节点或用途" aria-label="搜索节点" value={query}
          onChange={e => { setQuery(e.target.value); setCategory('全部') }}/>
        {query && <button aria-label="清空搜索" onClick={() => setQuery('')}><X size={14}/></button>}
      </div>
      <div className="mc-categories" role="group" aria-label="节点分类">
        {categories.map(name => <button key={name} aria-pressed={name === category}
          onClick={() => { setCategory(name); setQuery('') }}>{name}</button>)}
      </div>
      {full && <p className="mc-node-message">已达到 100 个节点上限</p>}
      <div className="mc-library-scroll" key={category + term}>
        {!groups.length && <p className="mc-node-message">无匹配节点，试试其他关键词</p>}
        {groups.map(({ category, items }) => <section key={category} className="mc-node-group">
          <div className="library-section-heading"><h2>{category}</h2><span>{items.length}</span></div>
          {items.map(({ kind, cell, hint, label }) =>
            <button key={kind} className="mc-library-node" disabled={full}
              aria-label={`添加${label}节点`} title={`${label} · ${hint}`} onClick={() => onAdd(kind)}>
              <span className="mc-node-sample" aria-hidden="true" style={{ backgroundPosition: `${cell % 10 / 9 * 100}% ${Math.floor(cell / 10) / 7 * 100}%` }}/>
              <span><strong>{label}</strong><small>{hint}</small></span>
              <Plus size={14}/>
            </button>)}
        </section>)}
      </div>
    </>}
  </>
}
