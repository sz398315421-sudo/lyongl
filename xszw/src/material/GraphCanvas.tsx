import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { ArrowsIn, ArrowsOut, CornersOut, Minus, Plus } from '@phosphor-icons/react'
import { definitions, portLabels, socketLink, wireTargets, type Graph, type Link, type Socket } from './graph'

type Point = [number, number]
type Wire = { origin: Socket; cursor: Point; target?: Socket }
const cardWidth = 156
const portTop = 49.5
const portStep = 21

function nodeHeight(kind: string) {
  const meta = definitions[kind]
  return 44 + Math.max(meta.inputs.length, meta.outputs.length) * portStep
}

// Prefer left-to-right signal flow. Search nearby free rows before moving
// further away, so a new node never covers the ports of an existing one.
export function placeNode(graph: Graph, selected: number | null, kind: string): Point {
  const nodes = Object.values(graph.nodes)
  const current = selected === null ? undefined : graph.nodes[selected]
  const [x, y] = current?.position ?? [0, 0]
  const dx = !current ? 0 : !definitions[current.kind].outputs.length ? -230
    : !definitions[kind].inputs.length && !definitions[current.kind].inputs.length ? 0 : 230
  const left = Math.min(50000, Math.max(-50000, x + dx))
  for (let step = 0; step <= nodes.length * 2; step++) {
    const top = y + Math.ceil(step / 2) * (step % 2 ? 1 : -1) * (nodeHeight(kind) + 28)
    if (Math.abs(top) > 50000) continue
    if (!nodes.some(n => Math.abs(n.position[0] - left) < cardWidth + 22 &&
      top < n.position[1] + nodeHeight(n.kind) + 16 && top + nodeHeight(kind) + 16 > n.position[1])) return [left, top]
  }
  return [left, y]
}

function matches(a: Socket | null | undefined, b: Socket) {
  return a?.id === b.id && a.side === b.side && a.port === b.port
}

function curve([x, y]: Point, [tx, ty]: Point) {
  // Fold backward connections below the cards instead of hiding the
  // horizontal part behind two nodes on the same row.
  if (tx < x && Math.abs(ty - y) < 80) {
    const bottom = Math.max(y, ty) + 46
    return `M${x} ${y} C${x + 42} ${y} ${x + 42} ${bottom} ${x} ${bottom} L${tx} ${bottom} C${tx - 42} ${bottom} ${tx - 42} ${ty} ${tx} ${ty}`
  }
  const bend = Math.max(30, Math.abs(tx - x) * .45)
  return `M${x} ${y} C${x + bend} ${y} ${tx - bend} ${ty} ${tx} ${ty}`
}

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
  const [expanded, setExpanded] = useState(false)
  const [pending, setPending] = useState<Socket | null>(null)
  const [wire, setWire] = useState<Wire | null>(null)
  const [warning, setWarning] = useState('')
  const [moving, setMoving] = useState<{ id: number; position: [number, number] } | null>(null)
  const gesture = useRef<{ x: number; y: number; left: number; top: number; node?: number; moved: boolean; pointer: number; socket?: Socket } | null>(null)
  const nodes = Object.entries(graph.nodes)

  function fit() {
    const box = viewport.current
    if (!box) return
    if (!nodes.length) return
    const left = Math.min(...nodes.map(([, node]) => node.position[0]))
    const top = Math.min(...nodes.map(([, node]) => node.position[1]))
    const right = Math.max(...nodes.map(([, node]) => node.position[0] + cardWidth))
    const bottom = Math.max(...nodes.map(([, node]) => node.position[1] + nodeHeight(node.kind)))
    const zoom = Math.max(.04, Math.min(1, (box.clientWidth - 48) / (right - left), (box.clientHeight - 36) / (bottom - top)))
    setView({ zoom, x: (box.clientWidth - (right - left) * zoom) / 2 - left * zoom, y: (box.clientHeight - (bottom - top) * zoom) / 2 - top * zoom })
  }

  function cancel() {
    gesture.current = null
    setPending(null)
    setWire(null)
    setMoving(null)
    setWarning('')
  }

  useLayoutEffect(cancel, [graph, resetKey])
  useLayoutEffect(fit, [resetKey, expanded])
  useEffect(() => {
    const keyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') cancel() }
    window.addEventListener('keydown', keyDown)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('blur', cancel)
    }
  }, [])
  useEffect(() => {
    if (!warning) return
    const timer = window.setTimeout(() => setWarning(''), 2200)
    return () => clearTimeout(timer)
  }, [warning])

  function zoomBy(factor: number, x = (viewport.current?.clientWidth ?? 0) / 2, y = (viewport.current?.clientHeight ?? 0) / 2) {
    setView(prev => {
      const zoom = Math.min(2, Math.max(.04, prev.zoom * factor))
      return { zoom, x: x - (x - prev.x) * zoom / prev.zoom, y: y - (y - prev.y) * zoom / prev.zoom }
    })
  }

  function start(e: PointerEvent<HTMLElement>, id?: number, socket?: Socket) {
    if (gesture.current || (e.button !== 0 && (socket || e.button !== 1))) return
    setWarning('')
    const origin = id === undefined ? [view.x, view.y] : graph.nodes[id].position
    gesture.current = { x: e.clientX, y: e.clientY, left: origin[0], top: origin[1], node: id, moved: false, pointer: e.pointerId, socket }
    e.currentTarget.setPointerCapture(e.pointerId)
    if (id !== undefined) {
      e.stopPropagation()
      onSelect(id)
    }
  }

  function update(e: PointerEvent<HTMLElement>) {
    const action = gesture.current
    if (!action || action.pointer !== e.pointerId) return
    const dx = e.clientX - action.x, dy = e.clientY - action.y
    if (!action.moved && Math.hypot(dx, dy) < 3) return
    action.moved = true
    if (action.socket) {
      setPending(null)
      setWire(wireAt(e, action.socket))
    } else if (action.node === undefined) setView(prev => ({ ...prev, x: action.left + dx, y: action.top + dy }))
    else setMoving({ id: action.node, position: [action.left + dx / view.zoom, action.top + dy / view.zoom] })
  }

  function finish(e: PointerEvent<HTMLElement>, cancelled = false) {
    const action = gesture.current
    if (!action || action.pointer !== e.pointerId) return
    gesture.current = null
    if (cancelled) { cancel(); return }
    if (action.socket) {
      setWire(null)
      if (!action.moved && Math.hypot(e.clientX - action.x, e.clientY - action.y) < 3) clickPort(action.socket)
      else {
        setPending(null)
        const { target } = wireAt(e, action.socket)
        if (target) complete(action.socket, target)
      }
    } else if (action.node !== undefined) {
      if (action.moved) onMove(action.node, [action.left + (e.clientX - action.x) / view.zoom, action.top + (e.clientY - action.y) / view.zoom])
      setMoving(null)
    } else if (!action.moved) { onSelect(null); setPending(null) }
  }

  function position(id: number) {
    return moving?.id === id ? moving.position : graph.nodes[id].position
  }

  function anchor({ id, side, port }: Socket): Point {
    const [x, y] = position(id)
    const row = definitions[graph.nodes[id].kind][side].indexOf(port)
    return [x + (side === 'outputs' ? cardWidth : 0), y + portTop + row * portStep]
  }

  function wireAt(e: PointerEvent, origin: Socket): Wire {
    const box = viewport.current!
    const rect = box.getBoundingClientRect()
    const cursor: Point = [(e.clientX - rect.left - view.x) / view.zoom, (e.clientY - rect.top - view.y) / view.zoom]
    const hit = document.elementFromPoint(e.clientX, e.clientY)
    if (!hit || !box.contains(hit)) return { origin, cursor }
    // Pointer capture keeps delivering events to the source button. Hit-test
    // the entire destination label, then snap near the closest port in screen pixels.
    const button = hit.closest<HTMLElement>('[data-port]')
    if (button) {
      const target: Socket = { id: Number(button.dataset.node), port: button.dataset.port!, side: button.dataset.side as Socket['side'] }
      return { origin, cursor, target }
    }
    const side = origin.side === 'outputs' ? 'inputs' : 'outputs'
    let radius = (e.pointerType === 'touch' ? 20 : 12) / view.zoom
    let target: Socket | undefined
    for (const [key, node] of nodes) {
      for (const port of definitions[node.kind][side]) {
        const socket = { id: Number(key), side, port } satisfies Socket
        const [x, y] = anchor(socket)
        const distance = Math.hypot(cursor[0] - x, cursor[1] - y)
        if (distance < radius) { radius = distance; target = socket }
      }
    }
    return { origin, cursor, target }
  }

  function complete(from: Socket, to: Socket) {
    const problem = wireTargets(graph, from)(to)
    if (problem) { setWarning(problem); return }
    const link = socketLink(from, to)
    if (!graph.connections.some(l => l.to_node === link.to_node && l.to_port === link.to_port &&
      l.from_node === link.from_node && l.from_port === link.from_port)) onConnect(link)
  }

  function clickPort(socket: Socket) {
    setWarning('')
    if (pending && pending.side !== socket.side) {
      complete(pending, socket)
      setPending(null)
      return
    }
    const link = socket.side === 'inputs' && graph.connections.find(l => l.to_node === socket.id && l.to_port === socket.port)
    if (!pending && link) onDisconnect(link)
    else setPending(matches(pending, socket) ? null : socket)
  }

  function portButton(socket: Socket) {
    const { id, port, side } = socket
    const input = side === 'inputs'
    const label = port === 'b' && graph.nodes[id].kind === 'channel_pack' ? '蓝色' : portLabels[port] ?? port
    const connected = graph.connections.some(l => input ? l.to_node === id && l.to_port === port : l.from_node === id && l.from_port === port)
    const eligible = check && !check(socket)
    const target = matches(wire?.target, socket)
    const classes = [connected && 'connected', matches(origin, socket) && 'is-origin', eligible && 'is-eligible',
      target && (eligible ? 'is-target' : 'is-invalid')].filter(Boolean).join(' ')
    return <button key={port} data-port={port} data-node={id} data-side={side} className={classes}
      aria-label={`${definitions[graph.nodes[id].kind].label} ${input ? '输入' : '输出'} ${label}`}
      title={input && connected ? '拖动可换线，点击断开' : '拖动或点击端口连线'}
      onPointerDown={e => start(e, undefined, socket)}
      onClick={e => { if (e.detail === 0) clickPort(socket) }}>
      {input && <i/>}{label}{!input && <i/>}
    </button>
  }

  const origin = wire?.origin ?? pending
  const check = useMemo(() => origin && graph.nodes[origin.id] && wireTargets(graph, origin), [graph, origin])
  const problem = wire?.target && graph.nodes[wire.target.id] && check ? check(wire.target) : warning
  const destination = wire?.origin.side === 'inputs' ? wire.origin : wire?.target
  const replacing = destination && graph.connections.some(l => l.to_node === destination.id && l.to_port === destination.port)
  const hint = problem || (wire?.target ? (replacing ? '松开替换连线' : '松开连接')
    : origin ? (origin.side === 'outputs' ? '请选择输入端口' : '请选择输出端口')
    : `${nodes.length} 个节点 · ${graph.connections.length} 条连线`)
  const tip = wire?.target && graph.nodes[wire.target.id] && !problem ? anchor(wire.target) : wire?.cursor

  return <div className={`mc-graph ${expanded ? 'is-expanded' : ''}`}>
    <div className="mc-panel-bar">
      <h2>节点图</h2>
      <span className={`mc-wire-hint ${problem ? 'is-warning' : ''}`} role="status">{hint}
        {origin && !problem && <span> · {wire ? '在空白处松开可取消' : '点击空白处可取消'}</span>}
      </span>
      <div className="mc-segment" aria-label="节点图缩放">
        <button type="button" aria-label="缩小节点图" onClick={() => zoomBy(.8)}><Minus size={15}/></button>
        <span>{Math.round(view.zoom * 100)}%</span>
        <button type="button" aria-label="放大节点图" onClick={() => zoomBy(1.25)}><Plus size={15}/></button>
        <button type="button" aria-label="适配节点图" title="适配节点图" onClick={fit}><CornersOut size={15}/></button>
        <button type="button" aria-label={expanded ? '恢复材质预览' : '展开节点图'} title={expanded ? '恢复材质预览' : '展开节点图'} onClick={() => setExpanded(!expanded)}>
          {expanded ? <ArrowsIn size={15}/> : <ArrowsOut size={15}/>}
        </button>
      </div>
    </div>
    <div className={`mc-graph-viewport ${wire ? 'is-wiring' : ''}`} ref={viewport}
      onPointerDown={e => { if (e.target === e.currentTarget) start(e) }}
      onPointerMove={update} onPointerUp={finish} onPointerCancel={e => finish(e, true)} onLostPointerCapture={e => finish(e, true)}
      onWheel={e => {
        if (gesture.current) return
        const rect = e.currentTarget.getBoundingClientRect()
        zoomBy(e.deltaY > 0 ? .85 : 1.18, e.clientX - rect.left, e.clientY - rect.top)
      }}>
      <div className="mc-graph-layer" style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.zoom})` }}>
        <svg className="mc-wires" aria-hidden="true">
          {graph.connections.map(link => {
            const from = anchor({ id: link.from_node, port: link.from_port, side: 'outputs' })
            const to = anchor({ id: link.to_node, port: link.to_port, side: 'inputs' })
            return <path key={`${link.to_node}:${link.to_port}`} className={selected === link.from_node || selected === link.to_node ? 'is-current' : ''} d={curve(from, to)}/>
          })}
        </svg>
        {nodes.map(([key, node]) => {
          const id = Number(key), meta = definitions[node.kind]
          const [x, y] = position(id)
          return <div className={`mc-node ${selected === id ? 'is-selected' : ''} ${node.kind.startsWith('output_') ? 'is-output' : ''}`} key={key} style={{ left: x, top: y, width: cardWidth }}>
            <button className="mc-node-title" onPointerDown={e => start(e, id)} onClick={() => onSelect(id)} title={node.label || meta.label}><span>{node.label || meta.label}</span><small>{id}</small></button>
            <div className="mc-node-ports">
              <div>{meta.inputs.map(port => portButton({ id, port, side: 'inputs' }))}</div>
              <div>{meta.outputs.map(port => portButton({ id, port, side: 'outputs' }))}</div>
            </div>
          </div>
        })}
        {wire && tip && graph.nodes[wire.origin.id] && <svg className="mc-wires mc-live-wire" aria-hidden="true">
          <path className={problem ? 'is-invalid' : 'is-current'}
            d={wire.origin.side === 'outputs' ? curve(anchor(wire.origin), tip) : curve(tip, anchor(wire.origin))}/>
          <circle cx={tip[0]} cy={tip[1]} r={4 / view.zoom}/>
        </svg>}
      </div>
    </div>
  </div>
}
