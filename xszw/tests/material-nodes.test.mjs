import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Use the same TS and JSON resolution as the editor without starting HTTP.
const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false } })
const { definitions, examples, wireTargets, socketLink, parseGraph } = await vite.ssrLoadModule('/src/material/graph.ts')
const { nodeGroups } = await vite.ssrLoadModule('/src/material/node-library.ts')
const { controls, toggleEffect, simplePreset, setValue } = await vite.ssrLoadModule('/src/material/simple-material.ts')
const { materialPresets, materialCategories } = await vite.ssrLoadModule('/src/material/material-presets.ts')
const { renderGraph } = await vite.ssrLoadModule('/src/material/render.ts')
await vite.close()

const input = (id, port = 'input') => ({ id, port, side: 'inputs' })
const output = (id, port = 'output') => ({ id, port, side: 'outputs' })

test('every node has one category, a distinct preview and a Chinese hint', () => {
  const entries = Object.values(nodeGroups).flatMap(group => Object.entries(group))
  assert.deepEqual(entries.map(([kind]) => kind).sort(), Object.keys(definitions).sort())
  const cells = new Set()
  for (const [kind, [cell, hint]] of entries) {
    assert.ok(Number.isInteger(cell) && cell >= 0 && cell < 80 && !cells.has(cell), kind)
    cells.add(cell)
    assert.match(hint, /\p{Script=Han}/u)
  }
})

test('existing project links can be dragged in either direction', () => {
  for (const { graph } of examples) {
    for (const link of graph.connections) {
      const a = output(link.from_node, link.from_port)
      const b = input(link.to_node, link.to_port)
      assert.equal(wireTargets(graph, a)(b), '')
      assert.equal(wireTargets(graph, b)(a), '')
      assert.deepEqual(socketLink(a, b), link)
      assert.deepEqual(socketLink(b, a), link)
    }
  }
})

test('prevent same-side connections, self-links and indirect cycles while allowing replacement', () => {
  const graph = {
    nodes: Array.from({ length: 4 }, () => ({ kind: 'invert' })),
    connections: [socketLink(output(0), input(1)), socketLink(output(1), input(2))],
  }
  assert.ok(wireTargets(graph, output(0))(output(1)))
  assert.ok(wireTargets(graph, input(0))(input(1)))
  assert.ok(wireTargets(graph, output(0))(input(0)))
  assert.ok(wireTargets(graph, output(2))(input(0)))
  assert.ok(wireTargets(graph, input(0))(output(2)))
  assert.equal(wireTargets(graph, input(1))(output(3)), '')
  assert.equal(wireTargets(graph, output(0))(input(2)), '')
})

test('vector paths and preview masks use distinct ports', () => {
  const graph = { nodes: [{ kind: 'path' }, { kind: 'path_simplify' }, { kind: 'invert' }], connections: [] }
  const vector = wireTargets(graph, output(0, 'path'))
  const pixels = wireTargets(graph, output(0, 'preview_mask'))
  assert.equal(vector(input(1)), '')
  assert.ok(pixels(input(1)))
  assert.ok(vector(input(2)))
  assert.equal(pixels(input(2)), '')
})

test('simple presets and effects round-trip as editable material graphs', () => {
  for (const { id, graph } of examples) {
    assert.equal(simplePreset(graph)?.id, id)
    for (const field of controls[id]) {
      const node = graph.nodes[field.id]
      assert.ok(definitions[node.kind].params[field.key] || node.params[field.key], field.label)
    }
    const before = renderGraph(graph, 64).base_color
    let edited = graph
    for (const key of [104, 100, 102, 100, 104, 102]) {
      edited = parseGraph(JSON.stringify(toggleEffect(edited, key)))
      assert.equal(simplePreset(edited)?.id, id)
      if (edited.nodes[key]) {
        const after = renderGraph(edited, 64).base_color
        assert.ok(before.some((v, i) => v !== after[i]), id)
      }
    }
    assert.deepEqual(renderGraph(edited, 64).base_color, before)
    assert.equal(simplePreset({ ...graph, connections: graph.connections.slice(1) }), undefined)
  }
})

test('simple slider updates the same graph without mutating the preset', () => {
  const graph = examples[0].graph
  const edited = setValue(graph, 0, 'columns', 12)
  assert.equal(graph.nodes[0].params.columns.value, 4)
  assert.equal(edited.nodes[0].params.columns.value, 12)
  assert.equal(edited.connections, graph.connections)
  assert.equal(simplePreset(edited)?.id, 'bricks')
})

test('all simple presets render distinct maps and retain their identity after editing and saving', () => {
  const hashes = new Set()
  const ids = new Set()
  for (const category of materialCategories) {
    assert.ok(materialPresets.filter(p => p.category === category).length >= 6)
  }
  for (const preset of materialPresets) {
    const { graph, id, family } = preset
    assert.ok(!ids.has(id), id)
    ids.add(id)
    const maps = renderGraph(graph, 48)
    assert.equal(maps.base_color.length, 48 * 48 * 4)
    const hash = Buffer.from(maps.base_color).toString('base64')
    assert.ok(!hashes.has(hash), id)
    hashes.add(hash)
    const restored = parseGraph(JSON.stringify(toggleEffect(graph, 102)))
    assert.equal(simplePreset(restored)?.id, family)
    assert.equal(restored.xszw_preset ?? family, id)
  }
})
