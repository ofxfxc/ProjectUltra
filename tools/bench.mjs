/** @file 可复现弹幕压力测试。固定种子、时间、更新次数。报告实际模拟与绘制成本分开。 */
import { performance } from 'node:perf_hooks'
import { Arena, continuousGraze } from '../src/engine/index.ts'
import { strict as assert } from 'node:assert'

const box = { left: 12, top: 12, right: 756, bottom: 420 }
const counts = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [512, 2048, 4096]
const frames = 360

function measure(count) {
  const a = new Arena({
    box,
    duration: 20,
    seed: 4721,
    grazeRules: { ...continuousGraze, bonus: 0 },
    capacity: count,
  })
  for (let i = 0; i < count; i++) {
    const angle = a.random() * Math.PI * 2
    a.emit({
      x: 384 + 304 * Math.cos(angle),
      y: 216 + 142 * Math.sin(angle),
      dx: -42 * Math.sin(angle),
      dy: 42 * Math.cos(angle),
      turn: 1,
      kind: 'orb',
      radius: 3,
      damage: 1,
      persistent: true,
      shape: i % 16 === 0 ? { type: 'rect', width: 24, height: 6 } : undefined,
      spin: i % 16 === 0 ? 1.2 : 0,
    })
  }
  const samples = []
  const empty = new Set()
  for (let frame = -60; frame < frames; frame++) {
    const t = performance.now()
    a.update(1 / 60, empty, { x: 384 + 238 * Math.cos(frame / 60), y: 216 + 97 * Math.sin(frame / 60) })
    if (frame >= 0) samples.push(performance.now() - t)
  }
  assert.equal(a.bullets.length, count)
  assert.ok(Math.abs(a.time - 7) < 1e-6)
  samples.sort((a, b) => a - b)
  const ms = (n) => n.toFixed(3)
  return {
    bullets: count,
    meanMs: ms(samples.reduce((a, b) => a + b, 0) / samples.length),
    p50Ms: ms(samples[frames / 2]),
    p95Ms: ms(samples[Math.floor(frames * 0.95)]),
    p99Ms: ms(samples[Math.floor(frames * 0.99)]),
  }
}
console.log(
  'CPU physics only · 120 Hz · two steps per frame · ' + frames + ' frames · ' + process.version,
)
console.table(counts.map(measure))
