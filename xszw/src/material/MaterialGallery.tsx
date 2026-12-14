import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, MagnifyingGlass, X } from '@phosphor-icons/react'
import { examples, type Graph } from './graph'
import { materialCategories, materialPresets } from './material-presets'
import type { Job, Result } from './material.worker'

const cache = new Map<string, string>()

function Swatches({ items, active, choose }: {
  items: typeof examples
  active?: string
  choose: (item: typeof examples[number]) => void
}) {
  const grid = useRef<HTMLDivElement>(null)
  const [, refresh] = useState(0)
  useEffect(() => {
    const worker = new Worker(new URL('./material.worker.ts', import.meta.url), { type: 'module' })
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 112
    const ctx = canvas.getContext('2d')
    // Render on demand, keeping off-screen presets out of the preview queue.
    const pending = new Set<number>()
    let busy = false
    function next() {
      if (busy || !pending.size) return
      const id = pending.values().next().value!
      pending.delete(id)
      busy = true
      worker.postMessage({ id, size: canvas.width, graph: items[id].graph } satisfies Job)
    }
    worker.onmessage = ({ data }: MessageEvent<Result>) => {
      if ('maps' in data && ctx && data.maps.base_color) {
        ctx.putImageData(new ImageData(data.maps.base_color, data.size, data.size), 0, 0)
        cache.set(items[data.id].id, canvas.toDataURL('image/webp', .93))
        refresh(v => v + 1)
      }
      busy = false
      next()
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const id = Number(entry.target.getAttribute('data-index'))
        if (entry.isIntersecting && !cache.has(items[id].id)) pending.add(id)
        else pending.delete(id)
      }
      next()
    }, { root: grid.current!.parentElement, rootMargin: '180px' })
    for (const el of grid.current!.children) observer.observe(el)
    return () => { observer.disconnect(); worker.terminate() }
  }, [items])

  return <div className="preset-grid mc-examples" ref={grid}>{items.map((item, i) =>
    <button data-index={i} key={item.id} className={`preset-card ${active === item.id ? 'selected' : ''}`}
      aria-pressed={active === item.id} onClick={() => choose(item)}>
      <div className="preset-art mc-swatch">{cache.has(item.id) && <img src={cache.get(item.id)} alt=""/>}
        {active === item.id && <span className="preset-check"><Check size={12} weight="bold"/></span>}
      </div>
      <strong>{item.name}</strong>
    </button>)}</div>
}

export function MaterialGallery({ simple, active, choose }: {
  simple: boolean
  active?: string
  choose: (item: { id: string; name: string; graph: Graph }) => void
}) {
  const [category, setCategory] = useState('全部')
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const items = useMemo(() => materialPresets.filter(item =>
    (category === '全部' || item.category === category) &&
    [item.name, item.category, item.id].some(text => text.includes(term))), [term, category])
  if (!simple) return <Swatches items={examples} active={active} choose={choose}/>
  return <>
    <div className="library-section-heading"><h2>选择材质</h2><span>{items.length} 款</span></div>
    <div className="mc-library-search"><MagnifyingGlass size={15}/>
      <input className="text-input" placeholder="搜索材质" aria-label="搜索材质" value={query}
        onChange={e => { setQuery(e.target.value); setCategory('全部') }}/>
      {query && <button aria-label="清空搜索" onClick={() => setQuery('')}><X size={14}/></button>}
    </div>
    <div className="mc-categories mc-material-types" role="group" aria-label="材质分类">
      {['全部', ...materialCategories].map(name => <button key={name} aria-pressed={category === name}
        onClick={() => { setCategory(name); setQuery('') }}>{name}</button>)}
    </div>
    <div key={category + term} className="mc-library-scroll">
      {items.length ? <Swatches items={items} active={active} choose={choose}/> : <p className="mc-node-message">没有找到匹配的材质</p>}
    </div>
  </>
}
