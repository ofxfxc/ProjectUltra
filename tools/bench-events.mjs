/** @file 比较同一波弹幕在空闲、批量与逐弹监听下的物理开销。只报告实测结果，不设硬件相关的合格线。 */
import { performance } from 'node:perf_hooks'
import { strict as assert } from 'node:assert'
import { scenario, simulate, summarize } from './stress.mjs'
const counts = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [512, 2048, 4096]
const frames = 300
function measure(bullets, mode) {
  const a = scenario(bullets)
  let seen = 0
  if (mode === 'batch')
    a.scope.on('arena:step', (e) => {
      for (const b of e.data.arena.bullets) if (b.alive) seen++
    })
  if (mode === 'each')
    a.scope.on('bullet:tick', (e) => {
      if (e.data.bullet.alive) seen++
    })
  const samples = []
  for (let frame = -60; frame < frames; frame++) {
    const t = performance.now()
    simulate(a, frame)
    if (frame >= 0) samples.push(performance.now() - t)
  }
  assert.equal(a.bullets.length, bullets)
  assert.equal(seen, mode === 'idle' ? 0 : (frames + 60) * 2 * bullets)
  a.scope.dispose()
  return { bullets, mode, ...summarize(samples) }
}
const rows = []
for (const n of counts) for (const mode of ['idle', 'batch', 'each']) rows.push(measure(n, mode))
console.log(
  'Node',
  process.version,
  '· CPU physics only · 120 Hz · two steps per frame ·',
  frames,
  'frames',
)
console.table(rows)
