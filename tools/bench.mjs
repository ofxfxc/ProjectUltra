/** @file 可复现弹幕压力测试。固定种子、时间、更新次数。报告实际模拟与绘制成本分开。 */
import { performance } from 'node:perf_hooks'
import { scenario, simulate, summarize } from './stress.mjs'
import { strict as assert } from 'node:assert'

const counts = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [512, 2048, 4096]
const frames = 360

function measure(count) {
  const a = scenario(count)
  const samples = []
  for (let frame = -60; frame < frames; frame++) {
    const t = performance.now()
    simulate(a, frame)
    if (frame >= 0) samples.push(performance.now() - t)
  }
  assert.equal(a.bullets.length, count)
  assert.ok(Math.abs(a.time - 7) < 1e-6)
  return { bullets: count, ...summarize(samples) }
}
console.log(
  'CPU physics only · 120 Hz · two steps per frame · ' + frames + ' frames · ' + process.version,
)
console.table(counts.map(measure))
