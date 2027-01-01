import test from 'node:test'
import assert from 'node:assert/strict'
import { exceeded, limitUs, summarize, valid } from '../tools/tour/timings/stats.ts'
import { comparison, compareGroups, peaks, inspect } from '../tools/tour/timings/inspect.ts'
import { identity, sheet, traceOf, frames } from '../tools/tour/timings/trace.ts'
import { targets } from '../tools/tour/timings/stills.mjs'
import { digest, walk } from '../tools/tour/runner.mjs'
import { record } from '../tools/tour/output.mjs'
import { report } from '../tools/tour/timings/build.mjs'
import { maxFrames } from '../tools/tour/plan.ts'
const room = '@x',
  chapter = '=3+1',
  title = '</script><script>oops()</script>$&'
const sample = (frame, stage, state = 'idle') => ({ frame, state: { stage, state, room } })
const run = {
  locale: 'zh-CN',
  html: 'a'.repeat(64),
  browser: '153',
  title,
  frame: 5,
  changes: [
    sample(0, 'title'),
    sample(1, 'map'),
    sample(2, 'map', 'walk'),
    sample(3, 'battle'),
    sample(5, 'map'),
  ],
  steps: [
    {
      index: 1,
      from: 1,
      to: 2,
      step: { keys: ['Z'], chapter, until: { stage: 'map' }, limit: 15, shot: title },
    },
    { index: 2, from: 3, to: 4, step: { keys: ['Z'], carry: ['Z'], chapter } },
    { index: 3, from: 5, to: 5, step: { shot: 'stop' } },
    { index: 4, from: 6, to: 5, step: { button: 'save' } },
  ],
  shots: [
    { frame: 2, title, file: '001.png' },
    { frame: 5, title: 'stop', file: '002.png' },
  ],
}
const values = [0, 16666, 16667, 69000, 400]
const data = traceOf(run, values, digest(identity(run)), 34000)

test('最近秩分位数、超时预算、空数据、微秒取值和自选上限', () => {
  assert.equal(summarize([]), null)
  const seq = Array.from({ length: 100 }, (_, n) => 100 - n)
  const s = summarize(seq)
  assert.deepEqual(s, { count: 100, p50Us: 50, p95Us: 95, p99Us: 99, maxUs: 100, over: 0 })
  assert.equal(seq[0], 100)
  assert.equal(exceeded(s, 95), false)
  assert.equal(exceeded(s, 94), true)
  assert.equal(exceeded(null, 100), true)
  assert.equal(exceeded(null), false)
  assert.equal(data.summary.over, 2)
  assert.equal(limitUs('0.001'), 1)
  assert.equal(limitUs('8.6'), 8600)
  assert.equal(limitUs(), undefined)
  for (const v of ['1.0001', 'Infinity', '0', ' 8', '1e2', '15ms', '-1', '1.', '9999999999999999'])
    assert.throws(() => limitUs(v))
  for (const arr of [null, [], [-1], [1.5], new Array(1), [Infinity], [NaN], ['0']])
    assert.equal(valid(arr, 1), false)
})

test('逐帧取输入与帧末状态，短路的等待、首帧变更、未执行步骤和同名章节互不混淆', () => {
  const entries = [...frames(data)]
  assert.deepEqual(
    entries.map((r) => [r.frame, r.cost, r.mark.section, r.mark.keys, r.scene.stage]),
    [
      [1, 0, 1, 'Z', 'map'],
      [2, 16666, 1, 'Z', 'map'],
      [3, 16667, 2, '↳ Z', 'battle'],
      [4, 69000, 2, '↳ Z', 'battle'],
      [5, 400, 2, '—', 'map'],
    ],
  )
  for (const r of entries) {
    const { shot, ...value } = inspect(data, r.frame)
    assert.deepEqual(value, r)
    assert.equal(shot.frame, r.frame < 4 ? 2 : 5)
  }
  assert.throws(() => inspect(data, 0))
  assert.throws(() => inspect(data, 6))
  assert.throws(() => traceOf(run, [1], 'a'))
  assert.throws(() => traceOf({ ...run, steps: run.steps.slice(1) }, values, 'a'))
  assert.deepEqual(
    compareGroups(data, 'chapter', 'p95Us').map((r) => [r.count, r.peak]),
    [
      [3, 4],
      [2, 2],
    ],
  )
  const groups = compareGroups(data, 'stage', 'count', [1, 2, 3, 4, 5])
  assert.deepEqual(
    groups.map((r) => [r.name, r.peak, r.baseline.maxUs]),
    [
      ['map', 2, 5],
      ['battle', 4, 4],
    ],
  )
  const rows = sheet(data)
  assert.equal(rows.split('\r\n').length, 7)
  assert.ok(rows.includes('"\'=3+1"'))
  assert.ok(rows.includes('"\'@x"'))
  const zero = traceOf({ ...run, steps: [], frame: 0, shots: [], error: 'button' }, [], 'x')
  assert.equal(zero.summary, null)
  assert.equal(sheet(zero).split('\r\n').length, 2)
})

test('只有输入、画面状态和取图时机一致的完整记录可以对照，重新计算对方百分位', () => {
  const same = { ...data, summary: null, html: 'b'.repeat(64) }
  assert.deepEqual(comparison(data, same).summary, data.summary)
  for (const patch of [
    { trace: 'x' },
    { error: 'x' },
    { sampleUs: [1] },
    { sampleUs: [1, 2, 3, 4, -1] },
    { format: 'old' },
    { html: 'x' },
  ])
    assert.throws(() => comparison(data, { ...same, ...patch }))
  assert.throws(() => comparison({ ...data, error: 'x' }, data))
  assert.equal(identity({ ...run, title: 'n', html: 'x' }), identity(run))
  for (const edit of [
    (r) => r.steps[0].step.keys.push('X'),
    (r) => delete r.steps[1].step.carry,
    (r) => delete r.steps[0].step.shot,
    (r) => (r.changes[2].state.room = 'new'),
  ]) {
    const copy = structuredClone(run)
    edit(copy)
    assert.notEqual(identity(copy), identity(run))
  }
})

test('图表保留窄峰和末帧，补拍不会连拍或重复原图，30 分钟记录可索引', () => {
  assert.deepEqual(peaks([1, 20, 7, 8, 100], 2), [
    { frame: 2, cost: 20 },
    { frame: 5, cost: 100 },
  ])
  assert.deepEqual(peaks([9, 9], 1), [{ frame: 1, cost: 9 }])
  const costs = new Array(maxFrames).fill(1)
  costs[0] = 40
  costs[1] = 20
  costs[30] = 9
  costs[maxFrames - 1] = 22
  const full = traceOf(
    { ...run, frame: maxFrames, steps: [{ index: 1, from: 1, to: maxFrames, step: {} }] },
    costs,
    'x',
  )
  assert.equal(inspect(full, maxFrames).cost, 22)
  assert.equal(peaks(costs, 380).at(-1).frame, maxFrames)
  assert.deepEqual(targets(costs, [{ frame: 1 }], 3), [31, maxFrames])
  for (const n of [0, 25, 2.1]) assert.throws(() => targets(costs, [], n))
})

test('报告不执行用户文本，补拍失败与原报告分开；混用采样和录像时不启动浏览器', async () => {
  const files = {}
  await report(
    run,
    values,
    8000,
    (f, s) => {
      files[f] = s
    },
    { shots: [], diverged: true },
  )
  const page = files['timings.html']
  assert.ok(!page.includes(title) && page.includes('sha256-') && !page.includes('SCRIPT_HASH'))
  const raw = JSON.parse(page.match(/id="trace" type="application\/json">([^<]+)<\/script>/)[1])
  assert.equal(raw.title, title)
  assert.deepEqual(raw, JSON.parse(files['timings.json']))
  assert.equal(raw.diverged, true)
  assert.equal(raw.error, undefined)
  await assert.rejects(walk(null, null, null, { movie: {}, timings: [] }), /录像/)
  await assert.rejects(walk(null, null, null, { timings: [3] }), /列表/)
  await assert.rejects(record(null, null, null, null, { movie: true, limitUs: 500 }), /录像/)
  await assert.rejects(record(null, null, null, null, { peaks: 30 }), /peaks/)
})
