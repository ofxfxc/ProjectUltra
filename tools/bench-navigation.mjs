/** @file 密集石柱地图里的追击路线。分别记录新建寻路数据与目标逐帧移动后的查询。 */
import { log } from './bench-output.mjs'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { Navigation } from '../src/engine/index.ts'
import { summarize } from './stress.mjs'

function sample(width) {
  const side = width / 2 - 1,
    area = width * 24
  const room = {
    bounds: { x: 0, y: 0, w: area, h: area },
    solids: Array.from({ length: side * side }, (_, i) => ({
      x: (i % side) * 48 + 24,
      y: Math.floor(i / side) * 48 + 24,
      w: 24,
      h: 24,
    })),
  }
  const a = { x: 12, y: 12 }
  const goal = { x: area - 12, y: area - 12 }
  const build = [],
    move = [],
    probe = []
  let count = 0,
    length = 0
  function verify(nav, path, end) {
    assert.ok(path.length > 1)
    let last = a
    for (const q of path) {
      assert.ok(nav.clear(last, q))
      last = q
    }
    assert.deepEqual(last, end)
  }
  for (let i = -5; i < 25; i++) {
    const t = performance.now()
    const nav = new Navigation(room)
    const path = nav.route(a, goal)
    const dt = performance.now() - t
    if (i >= 0) build.push(dt)
    verify(nav, path, goal)
    count = path.length
    length = path.reduce(
      (total, p, i) => total + Math.hypot(p.x - (path[i - 1] ?? a).x, p.y - (path[i - 1] ?? a).y),
      0,
    )
    for (let j = 0; j < 8; j++) {
      const end = { x: goal.x - j, y: goal.y + 1 }
      const start = performance.now()
      const adjusted = nav.route(a, end)
      const elapsed = performance.now() - start
      if (i >= 0) move.push(elapsed)
      verify(nav, adjusted, end)
    }
    const before = performance.now()
    let reached = 0
    for (let y = 12; y < area; y += 24)
      for (let x = 12; x < area; x += 24) if (nav.reachable(a, { x, y })) reached++
    const ms = performance.now() - before
    if (i >= 0) probe.push(ms)
    assert.equal(reached, width * width - room.solids.length)
  }
  const data = { width, walls: room.solids.length, steps: count, px: +length.toFixed(3) }
  return [
    ['build + route', build],
    ['move goal', move],
    ['all cell centers', probe],
  ].map(([action, samples]) => ({ ...data, action, n: samples.length, ...summarize(samples) }))
}
const rows = [12, 24, 36].flatMap(sample)
if (process.argv.includes('--csv')) {
  console.log(Object.keys(rows[0]).join(','))
  for (const row of rows) console.log(Object.values(row).join(','))
} else {
  log([process.version, process.platform, process.arch].join(' '), rows, { warmup: 5 })
}
