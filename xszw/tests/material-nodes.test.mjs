import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Use the same TS and JSON resolution as the editor without starting HTTP.
const vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false } })
const { definitions, examples, wireTargets, socketLink } = await vite.ssrLoadModule('/src/material/graph.ts')
const { nodeGroups } = await vite.ssrLoadModule('/src/material/node-library.ts')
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
