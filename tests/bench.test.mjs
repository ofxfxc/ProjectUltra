import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { summarize } from '../tools/stress.mjs'

test('整页与弹幕测试使用同一最近秩定义，排序保留原始帧顺序', () => {
  const costs = Array.from({ length: 100 }, (_, i) => 100 - i)
  assert.deepEqual(summarize(costs), { meanMs: 50.5, p50Ms: 50, p95Ms: 95, p99Ms: 99 })
  assert.equal(costs[0], 100)
  assert.equal(summarize([3]).p99Ms, 3)
})
test('弹幕与事件压力测试在管道模式保留版本、每轮样本数和各项分位数', () => {
  for (const [name, frames, modes] of [
    ['bench', 360, [undefined]],
    ['bench-events', 300, ['idle', 'batch', 'each']],
  ]) {
    const raw = execFileSync(process.execPath, ['tools/' + name + '.mjs', '--json', '16'], {
      encoding: 'utf8',
    })
    const report = JSON.parse(raw)
    assert.equal(report.version, process.version)
    assert.equal(report.frames, frames)
    assert.equal(report.warmup, 60)
    assert.deepEqual(
      report.rows.map((r) => r.mode),
      modes,
    )
    for (const row of report.rows) {
      assert.equal(row.bullets, 16)
      assert.ok(row.p50Ms >= 0 && row.p95Ms >= row.p50Ms && row.p99Ms >= row.p95Ms)
    }
  }
})
