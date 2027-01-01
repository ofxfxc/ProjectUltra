/** @file 核对真实刷新间隔的配对、边界、回放身份与格式兼容。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { cadenceStats, isCadence } from '../tools/tour/timings/cadence.ts'
import { adjacent } from '../tools/tour/timings/panel.ts'
import { comparison } from '../tools/tour/timings/inspect.ts'
import { report } from '../tools/tour/timings/build.mjs'
import { walk } from '../tools/tour/runner.mjs'
import { record } from '../tools/tour/output.mjs'

const gaps = { gapUs: [0, 16600, 25000, 16600, 283300, 16700, 33400], boundaries: [1, 4, 5] }
const costs = [100, 300, 300, 272000, 6200, 7400, 100]
const run = {
  html: 'a'.repeat(64),
  title: 'Test',
  locale: 'zh-CN',
  steps: [
    [1, 3],
    [4, 4],
    [5, 7],
  ].map(([from, to], n) => ({ index: n + 1, from, to, step: {} })),
  changes: [{ frame: 0, state: { room: 'a', stage: 'map', state: 'idle' } }],
  shots: [],
  frame: costs.length,
}
async function output(cadence) {
  const files = {}
  const stats = await report(
    run,
    costs,
    7000,
    (name, bytes) => {
      files[name] = bytes
    },
    { shots: [] },
    cadence,
  )
  return { stats, sheet: files['frames.csv'], data: JSON.parse(files['timings.json']) }
}

test('统计所有相邻间隔，精确 25 ms 不超限，跨批的长间隔仍计入全程', () => {
  assert.ok(isCadence(gaps, 7))
  const { all, inside, cross } = cadenceStats(gaps)
  assert.deepEqual(all, {
    count: 6,
    averageHz: 15.3,
    p50Us: 16700,
    p95Us: 283300,
    p99Us: 283300,
    maxUs: 283300,
    peak: 5,
    slow: [5, 7],
  })
  assert.equal(inside.count + cross.count, all.count)
  assert.deepEqual(inside.slow, [7])
  assert.equal(inside.p50Us, 16700)
  assert.equal(cross.peak, 5)
  assert.deepEqual(cross.slow, [5])
  assert.deepEqual(adjacent(all.slow, 5), { earlier: undefined, later: 7 })
  assert.deepEqual(adjacent(all.slow, 6), { earlier: 5, later: 7 })
  assert.deepEqual(adjacent(all.slow, 7), { earlier: 5, later: undefined })
  assert.deepEqual(adjacent([], 3), { earlier: undefined, later: undefined })
  const none = { all: null, inside: null, cross: null }
  assert.deepEqual(cadenceStats({ gapUs: [], boundaries: [] }), none)
  assert.deepEqual(cadenceStats({ gapUs: [0], boundaries: [1] }), none)
  const pair = cadenceStats({ gapUs: [0, 0], boundaries: [1, 2] })
  assert.equal(pair.inside, null)
  assert.equal(pair.all.averageHz, null)
  assert.equal(pair.cross.peak, 2)
})
test('无需浏览器即可拒绝首个间隔错位、超长批次、空槽和共用数组', async () => {
  const empty = { gapUs: [], boundaries: [] }
  assert.ok(isCadence(empty, 0))
  assert.equal(isCadence({ gapUs: [], boundaries: [1] }, 0), false)
  const gapUs = Array(91).fill(0)
  assert.ok(isCadence({ gapUs, boundaries: [1, 91] }, 91))
  assert.equal(isCadence({ gapUs, boundaries: [1] }, 91), false)
  assert.equal(isCadence({ gapUs: [...gapUs, 0], boundaries: [1, 92] }, 92), false)
  for (const a of [
    null,
    '',
    [],
    { gapUs: new Array(7), boundaries: [1] },
    { ...gaps, gapUs: costs },
    { ...gaps, gapUs: gaps.gapUs.slice(1) },
  ])
    assert.equal(isCadence(a, 7), false)
  for (const boundaries of [[], [0], [1, 1], [1, 8], [1, 3, 2], [1, 2.5], ['1']])
    await assert.rejects(output({ ...gaps, boundaries }), /刷新间隔/)
  await assert.rejects(walk(null, null, null, { cadence: empty }), /独立/)
  await assert.rejects(walk(null, null, null, { timings: empty.gapUs, cadence: empty }), /独立/)
  await assert.rejects(
    walk(null, null, null, { timings: [], cadence: { ...empty, gapUs: empty.boundaries } }),
    /独立/,
  )
  await assert.rejects(record(null, null, null, null, { movie: true, pace: true }), /录像/)
})
test('刷新节奏不改变回调阈值。首帧 CSV 不捏造间隔，批次和采样模式必须一致', async () => {
  const plain = await output(),
    paced = await output(gaps)
  assert.notEqual(paced.data.trace, plain.data.trace)
  assert.deepEqual(paced.stats, plain.stats)
  assert.deepEqual(paced.data.cadence, gaps)
  assert.equal(plain.data.cadence, undefined)
  assert.doesNotMatch(plain.sheet, /raf_interval_us/)
  const lines = paced.sheet.split('\r\n')
  assert.match(lines[0], /"raf_interval_us","batch_start"$/)
  assert.match(lines[1], /,"","1"$/)
  assert.match(lines[2], /,"16600","0"$/)
  assert.match(lines[5], /,"283300","1"$/)
  const b = { ...paced.data, intervals: null }
  assert.deepEqual(comparison(paced.data, b).intervals, cadenceStats(gaps))
  for (const cadence of [
    undefined,
    null,
    { ...gaps, boundaries: [1, 3, 5] },
    { ...gaps, boundaries: [1, 3] },
    { gapUs: [], boundaries: [] },
  ]) {
    assert.throws(() => comparison(paced.data, { ...b, cadence }))
  }
  assert.throws(() => comparison(plain.data, { ...plain.data, cadence: gaps }))
})
