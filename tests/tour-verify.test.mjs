/** @file 已完成、未执行和有画面但没有断言的路线须能分开。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fields } from '../tools/tour/plan.ts'
import { review, checkRows, tables } from '../tools/tour/verify/summary.ts'
import { verify } from '../tools/tour/verify/build.mjs'
const sha256 = 'e'.repeat(64)
const plan = {
  sha256,
  steps: [
    { until: { stage: 'map' }, expect: { room: 'pier' }, chapter: 'start' },
    { expect: { stage: 'won' } },
    { expect: { room: 'end' } },
  ],
}
const state = { ...Object.fromEntries(fields.map((k) => [k, ''])), stage: 'map', room: 'pier' }
const run = {
  html: sha256,
  title: '=1+2',
  locale: 'en',
  frame: 55,
  state,
  changes: [
    { frame: 0, state },
    { frame: 20, state: { ...state, room: 'bridge' } },
    { frame: 25, state },
  ],
  error: '@stopped',
  steps: [
    { index: 1, from: 1, to: 33, state, step: plan.steps[0] },
    { index: 2, from: 34, to: 55, state, step: plan.steps[1], error: '@stopped' },
  ],
  shots: [{ index: 2, file: '001.png', frame: 55, title: 'failed', sha256 }],
}
test('按整步核对等待和结束条件，中断后的步骤明确标为未执行', () => {
  const row = review('04', plan, run)
  assert.deepEqual([row.passed, row.checks, row.status, row.chapters], [1, 3, 'failed', 1])
  assert.deepEqual(row.rooms, ['pier', 'bridge'])
  assert.deepEqual(row.stages, ['map'])
  assert.equal(row.shots[0].stopped, true)
  assert.equal(row.shots[0].chapter, 'start')
  assert.equal(row.shots[0].step, 2)
  const checks = checkRows('04', plan, run)
  assert.deepEqual(
    checks.map((r) => r[2]),
    ['passed', 'stopped', 'skipped'],
  )
  assert.deepEqual(JSON.parse(checks[0][6]), { stage: 'map', room: 'pier' })
  assert.deepEqual(checks[2].slice(6), ['', ''])
  const out = tables({ routes: [row] }, checks)
  assert.ok(out.routes.includes("'=1+2"))
  assert.ok(out.checks.includes("'@stopped"))
})
test('拒绝不完整记录、不同文件和来自输入的图片路径', () => {
  assert.throws(() => review('04', plan, { ...run, error: undefined }))
  assert.throws(() => review('04', plan, { ...run, html: 'd'.repeat(64) }))
  assert.throws(() => review('../', plan, run))
  assert.throws(() =>
    review('04', plan, { ...run, shots: [{ ...run.shots[0], file: '../../image.png' }] }),
  )
  assert.throws(() => review('04', plan, { ...run, shots: [{ ...run.shots[0], frame: 56 }] }))
})
test('拒绝把无输入或错版玩家文件当作验证成功', async () => {
  await assert.rejects(() => verify(null, Buffer.from('mock'), [], '.'), /路线/)
  await assert.rejects(
    () =>
      verify(
        null,
        Buffer.from('mock'),
        [{ format: 'ultra.tour\/1', title: 'a', locale: 'en', ...plan }],
        '.',
      ),
    /SHA-256/,
  )
  await assert.rejects(
    () => verify(null, Buffer.from('mock'), [], '.', { movie: true, words: true }),
    /分别/,
  )
})
