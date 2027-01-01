/** @file 路线只接收输入与断言，带错别字的检查不能静默失效。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readTour, duration, difference, maxFrames, waitLimit } from '../tools/tour/plan.ts'

const run = (...steps) => readTour({ title: '末班船', locale: 'zh-CN', format: 'ultra.tour/1', steps })
test('步数包含条件等待的最大预算，读取后与编辑器数据分离', () => {
  const a = { keys: ['Down', 'Right'], until: { room: 'pier', nearby: '' } }
  const tour = run(
    { chapter: '码头', shot: '起点' },
    a,
    { keys: ['Z'] },
    { until: { line: '2' }, limit: 120 },
  )
  a.keys[0] = 'Left'
  a.until.room = 'store'
  assert.deepEqual(tour.steps.map(duration), [1, waitLimit, 1, 120])
  assert.deepEqual(tour.steps[1], { keys: ['Down', 'Right'], until: { room: 'pier', nearby: '' } })
  assert.equal(run({ frames: maxFrames }).steps[0].frames, maxFrames)
  assert.throws(() => run({ frames: maxFrames }, {}), /30/)
})
test('拒绝超长路线、混合操作和未知状态。报错带从一开始的步骤位置', () => {
  for (const step of [
    { keys: ['Z', 'Z'] },
    { keys: 'X' },
    { keys: ['ArrowDown'] },
    { frames: 0 },
    { frames: NaN },
    { limit: 1 },
    { limit: -2, until: { line: '1' } },
    { until: {} },
    { expect: { room: 2 } },
    { expect: { rom: 'pier' } },
    { frames: 5, until: { stage: 'wave' } },
    { script: 'test()' },
    { button: 'save', keys: ['C'] },
    { button: 'a' },
    { note: 'a' },
    { chapter: 'a\rb' },
    JSON.parse('{"expect":{"__proto__":"k"}}'),
  ])
    assert.throws(() => run({}, step), /steps\[2\]/)
  assert.throws(() => run(...Array(301).fill({ shot: '图' })), /300/)
  assert.throws(() => run(), /steps/)
  assert.throws(() => readTour({ ...run({}), sha256: 'a'.repeat(63) }), /sha256/)
  assert.throws(() => readTour({ ...run({}), locale: 'en&x=1' }), /locale/)
  assert.equal(
    readTour({ ...run({}), locale: 'zh-Hans-CN', sha256: 'e'.repeat(64) }).locale,
    'zh-Hans-CN',
  )
})
test('并列报告所有不符的状态，保留希望观察的空值', () => {
  assert.deepEqual(
    difference({ line: '2', stage: 'wave', nearby: '' }, { line: '2', stage: 'map', nearby: 'x' }),
    [
      { field: 'stage', expected: 'wave', actual: 'map' },
      { field: 'nearby', expected: '', actual: 'x' },
    ],
  )
})
test('斜走和预览切换可连续按住。只有相邻两步中都存在的键可延续', () => {
  const steps = [
    { keys: ['Z', 'Right'] },
    { keys: ['Z', 'Right', 'Up'], carry: ['Right', 'Z'] },
    { keys: ['Right', ']'], carry: ['Right'] },
    { keys: ['['] },
  ]
  assert.deepEqual(run(...steps).steps, steps)
  assert.throws(() => run(steps[1]), /steps\[1\].carry/)
  for (const bad of [
    { keys: ['Up'], carry: ['Right'] },
    { carry: ['Right'] },
    { keys: ['Up'], carry: ['Up'] },
    { keys: ['Z'], carry: ['Z', 'Z'] },
    { carry: ['Left'], button: 'menu' },
  ])
    assert.throws(() => run(steps[0], bad), /steps\[2\].carry/)
})
