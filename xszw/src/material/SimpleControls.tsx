import type { CSSProperties } from 'react'
import { ArrowCounterClockwise, Shuffle } from '@phosphor-icons/react'
import { definitions, type Graph } from './graph'
import { presetControls, effects, setValue, toggleEffect } from './simple-material'

type Stop = { position: number; color: number[] }

export function SimpleControls({ graph, preset, change, reset, endGesture }: {
  graph: Graph
  preset: string
  change: (graph: Graph, group?: string) => void
  reset: () => void
  endGesture: () => void
}) {
  function range(label: string, value: number, [min, max, step]: number[], update: (value: number) => void) {
    const display = step === 1 ? value + (label.endsWith('方向') ? '°' : '') : Math.round(value / max * 100) + '%'
    return <label key={label} className="mc-easy-range">
      <span>{label}{(label === '凹凸感' || label === '磨砂感') && <small>（仅三维）</small>}</span><span aria-hidden="true">{display}</span>
      <input style={{ '--amount': 100 * (value - min) / (max - min) + '%' } as CSSProperties} aria-label={label} type="range" min={min} max={max} step={step} value={value}
        aria-valuetext={display} onChange={e => update(e.target.valueAsNumber)}/>
    </label>
  }

  function randomize() {
    let next = graph
    for (const [id, node] of Object.entries(graph.nodes)) {
      if (definitions[node.kind].params.seed) next = setValue(next, Number(id), 'seed', Math.floor(Math.random() * 1000000))
    }
    change(next)
  }

  return <div onPointerUp={endGesture} onPointerCancel={endGesture} onKeyUp={endGesture} onBlur={endGesture}>
    <section className="control-section mc-easy-controls">
      <div className="mc-easy-actions">
        <button className="button quiet" onClick={randomize}><Shuffle size={15}/>换个纹理</button>
        <button className="button quiet" onClick={reset}><ArrowCounterClockwise size={15}/>恢复默认</button>
      </div>
      {presetControls(preset, graph).map(({ id, key, label, range: limits, options, gray, stop }) => {
        const node = graph.nodes[id]
        const value = (node.params[key] ?? definitions[node.kind].params[key]).value
        const write = (v: unknown) => change(setValue(graph, id, key, v), options ? undefined : label)
        if (options) return <label key={label} className="mc-param">{label}
          <select value={String(value)} onChange={e => write(e.target.value)}>
            {!Object.hasOwn(options, String(value)) && <option value={String(value)}>自定义</option>}
            {Object.entries(options).map(([v, text]) => <option key={v} value={v}>{text}</option>)}
          </select></label>
        if (limits) return range(label, gray ? (value as number[])[0] : Number(value), limits,
          n => write(gray ? [n, n, n, (value as number[])[3]] : n))
        const color = stop === undefined ? value as number[] : (value as Stop[])[stop].color
        const hex = '#' + color.slice(0, 3).map(c => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('')
        return <label className="mc-easy-color" key={label}>{label}
          <input type="color" aria-label={label} value={hex} onChange={e => {
            const rgb = [1,3,5].map(i => parseInt(e.target.value.slice(i, i + 2), 16) / 255).concat(color[3])
            write(stop === undefined ? rgb : (value as Stop[]).map((s, i) => i === stop ? { ...s, color: rgb } : s))
          }}/>
        </label>
      })}
    </section>
    <section className="control-section mc-easy-effects">
      <h3>叠加效果</h3>
      {effects.map(({ id, label }) => <div key={id}>
        <label><input type="checkbox" checked={!!graph.nodes[id]} onChange={() => change(toggleEffect(graph, id))}/>{label}</label>
        {graph.nodes[id] && range(label + '强度', Number(graph.nodes[id + 1].params.opacity?.value ?? 1), [0, 1, .01],
          v => change(setValue(graph, id + 1, 'opacity', v), label))}
      </div>)}
    </section>
  </div>
}
