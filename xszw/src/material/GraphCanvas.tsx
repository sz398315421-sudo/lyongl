import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { CornersOut, Minus, Plus } from '@phosphor-icons/react'
import { definitions, portLabels, type Graph, type Link } from './graph'

type Output = { id: number; port: string }
const cardWidth = 156
const portTop = 49
const portStep = 21

export function GraphCanvas({ graph, selected, onSelect, onMove, onConnect, onDisconnect, resetKey }: {
  graph: Graph
  selected: number | null
  onSelect: (id: number | null) => void
  onMove: (id: number, position: [number, number]) => void
  onConnect: (link: Link) => void
  onDisconnect: (link: Link) => void
  resetKey: number
}) {
  const viewport = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 })
  const [output, setOutput] = useState<Output | null>(null)
  const [moving, setMoving] = useState<{ id: number; position: [number, number] } | null>(null)
  const gesture = useRef<{ x: number; y: number; left: number; top: number; node?: number; moved: boolean } | null>(null)
  const nodes = Object.entries(graph.nodes)

  function fit() {
    const box = viewport.current
    if (!box) return
    const left = Math.min(0, ...nodes.map(([, node]) => node.position[0]))
    const top = Math.min(0, ...nodes.map(([, node]) => node.position[1]))
    const right = Math.max(cardWidth, ...nodes.map(([, node]) => node.position[0] + cardWidth))
    const bottom = Math.max(100, ...nodes.map(([, node]) => {
      const meta = definitions[node.kind]
      return node.position[1] + portTop + Math.max(meta.inputs.length, meta.outputs.length) * portStep
    }))
    const zoom = Math.max(.04, Math.min(1, (box.clientWidth - 48) / (right - left), (box.clientHeight - 36) / (bottom - top)))
    setView({ zoom, x: (box.clientWidth - (right - left) * zoom) / 2 - left * zoom, y: (box.clientHeight - (bottom - top) * zoom) / 2 - top * zoom })
  }

  useLayoutEffect(() => {
    fit()
    setOutput(null)
  // Fit on explicit project changes. Editing and dragging keep the current view.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey])

  function zoomBy(factor: number, x = (viewport.current?.clientWidth ?? 0) / 2, y = (viewport.current?.clientHeight ?? 0) / 2) {
    setView(prev => {
      const zoom = Math.min(2, Math.max(.04, prev.zoom * factor))
      return { zoom, x: x - (x - prev.x) * zoom / prev.zoom, y: y - (y - prev.y) * zoom / prev.zoom }
    })
  }

  function start(e: PointerEvent<HTMLElement>, id?: number) {
    if (e.button !== 0 && e.button !== 1) return
    const origin = id === undefined ? [view.x, view.y] : graph.nodes[id].position
    gesture.current = { x: e.clientX, y: e.clientY, left: origin[0], top: origin[1], node: id, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
    if (id !== undefined) {
      e.stopPropagation()
      onSelect(id)
    }
  }

  function update(e: PointerEvent<HTMLElement>) {
    const action = gesture.current
    if (!action) return
    const dx = e.clientX - action.x, dy = e.clientY - action.y
    if (!action.moved && Math.hypot(dx, dy) < 3) return
    action.moved = true
    if (action.node === undefined) setView(prev => ({ ...prev, x: action.left + dx, y: action.top + dy }))
    else setMoving({ id: action.node, position: [action.left + dx / view.zoom, action.top + dy / view.zoom] })
  }

  function finish(e: PointerEvent<HTMLElement>, cancelled = false) {
    const action = gesture.current
    if (!action) return
    gesture.current = null
    if (action.node !== undefined) {
      if (action.moved && !cancelled) onMove(action.node, [action.left + (e.clientX - action.x) / view.zoom, action.top + (e.clientY - action.y) / view.zoom])
      setMoving(null)
    } else if (!action.moved && !cancelled) { onSelect(null); setOutput(null) }
  }

  function position(id: number) {
    return moving?.id === id ? moving.position : graph.nodes[id].position
  }

  function connect(id: number, port: string) {
    if (output) {
      onConnect({ from_node: output.id, from_port: output.port, to_node: id, to_port: port })
      setOutput(null)
    } else {
      const link = graph.connections.find(link => link.to_node === id && link.to_port === port)
      if (link) onDisconnect(link)
    }
  }

  return <div className="mc-graph">
    <div className="mc-panel-bar">
      <h2>节点图</h2>
      <span className="mc-wire-hint">{output ? '请选择目标输入端口' : `${nodes.length} 个节点 · ${graph.connections.length} 条连线`}</span>
      <div className="mc-segment" aria-label="节点图缩放">
        <button type="button" aria-label="缩小节点图" onClick={() => zoomBy(.8)}><Minus size={15}/></button>
        <span>{Math.round(view.zoom * 100)}%</span>
        <button type="button" aria-label="放大节点图" onClick={() => zoomBy(1.25)}><Plus size={15}/></button>
        <button type="button" aria-label="适配节点图" title="适配节点图" onClick={fit}><CornersOut size={15}/></button>
      </div>
    </div>
    <div className="mc-graph-viewport" ref={viewport}
      onPointerDown={e => { if (e.target === e.currentTarget) start(e) }}
      onPointerMove={update} onPointerUp={finish} onPointerCancel={e => finish(e, true)}
      onWheel={e => {
        const rect = e.currentTarget.getBoundingClientRect()
        zoomBy(e.deltaY > 0 ? .85 : 1.18, e.clientX - rect.left, e.clientY - rect.top)
      }}>
      <div className="mc-graph-layer" style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.zoom})` }}>
        <svg className="mc-wires" aria-hidden="true">
          {graph.connections.map(link => {
            const a = graph.nodes[link.from_node], b = graph.nodes[link.to_node]
            const [x, y] = position(link.from_node), [tx, ty] = position(link.to_node)
            const fromX = x + cardWidth
            const fromY = y + portTop + definitions[a.kind].outputs.indexOf(link.from_port) * portStep
            const toY = ty + portTop + definitions[b.kind].inputs.indexOf(link.to_port) * portStep
            const bend = Math.max(30, Math.abs(tx - fromX) * .45)
            return <path key={`${link.to_node}:${link.to_port}`} className={selected === link.from_node || selected === link.to_node ? 'is-current' : ''} d={`M${fromX} ${fromY} C${fromX + bend} ${fromY} ${tx - bend} ${toY} ${tx} ${toY}`}/>
          })}
        </svg>
        {nodes.map(([key, node]) => {
          const id = Number(key), meta = definitions[node.kind]
          const [x, y] = position(id)
          return <div className={`mc-node ${selected === id ? 'is-selected' : ''} ${node.kind.startsWith('output_') ? 'is-output' : ''}`} key={key} style={{ left: x, top: y, width: cardWidth }}>
            <button className="mc-node-title" onPointerDown={e => start(e, id)} onClick={() => onSelect(id)} title={node.label || meta.label}><span>{node.label || meta.label}</span><small>{id}</small></button>
            <div className="mc-node-ports">
              <div>{meta.inputs.map(port => {
                const connected = graph.connections.some(link => link.to_node === id && link.to_port === port)
                return <button key={port} aria-label={`${meta.label} 输入 ${portLabels[port] ?? port}`} title={output ? '连接到此输入' : connected ? '断开连线' : '先选择输出端口'} className={connected ? 'connected' : ''} disabled={!connected && !output} onClick={() => connect(id, port)}><i/>{portLabels[port] ?? port}</button>
              })}</div>
              <div>{meta.outputs.map(port => <button key={port} aria-label={`${meta.label} 输出 ${portLabels[port] ?? port}`} title="选择输出端口" className={output?.id === id && output.port === port ? 'connected' : ''} onClick={() => setOutput(prev => prev?.id === id && prev.port === port ? null : { id, port })}>{portLabels[port] ?? port}<i/></button>)}</div>
            </div>
          </div>
        })}
      </div>
    </div>
  </div>
}
