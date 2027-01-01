/** @file 导出素材前核对原始操作和状态变化，不以字幕或截图顺序推测步骤。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { referenceCheck } from '../tools/tour/reference.ts'
const html = 'a'.repeat(64),
  sha256 = 'b'.repeat(64)
function create() {
  const state = { room: 'loft', language: 'ja', stage: 'speech' }
  const plan = {
    sha256: html,
    locale: 'ja',
    steps: [
      { keys: ['Z'], frames: 3, shot: 'Begin' },
      { keys: ['Z'], carry: ['Z'], until: { stage: 'wave' }, limit: 180 },
      { frames: 2 },
    ],
  }
  const steps = plan.steps.map((step, i) => ({
    step,
    index: i + 1,
    from: [1, 4, 21][i],
    to: [3, 20, 22][i],
    state: i ? { ...state, stage: 'wave' } : state,
  }))
  const run = {
    html,
    locale: 'ja',
    steps,
    shots: [{ index: 1, frame: 3, sha256, file: '001.png' }],
    changes: [
      { frame: 0, state },
      { frame: 5, state: { ...state, stage: 'log' } },
      { frame: 20, state: steps[1].state },
    ],
  }
  return { plan, run, manifest: 'c'.repeat(64) }
}
test('允许更换标题、选图和截取开头，核对未被选中的旧标记，证明只含已实测部分', () => {
  const src = create(),
    plan = structuredClone(src.plan)
  plan.steps.pop()
  delete plan.steps[0].shot
  plan.steps[1].shot = 'Now'
  const proof = referenceCheck(src, plan, html)
  const { steps, changes } = src.run
  assert.ok(proof.captures(1))
  assert.ok(!proof.captures(2))
  assert.equal(proof.check(steps[0], changes.slice(0, 1)), undefined)
  assert.equal(proof.image(1, sha256), undefined)
  assert.equal(proof.check(steps[1], changes), undefined)
  const result = proof.report({
    frame: 20,
    steps: steps.slice(0, 2),
    shots: [{ index: 2, frame: 20, file: '001.png', sha256 }],
  })
  assert.equal(result.checked, 1)
  assert.equal(result.changes, 3)
  assert.equal(result.steps, 2)
  assert.equal(result.planned, 3)
  assert.equal(result.images[0].original, null)
  assert.throws(() => proof.report({ ...src.run, error: 'stop' }), /核对/)
})
test('玩家文件、语言、按键、连按方式、时长和事件约束都不能通过剪辑改动', () => {
  const src = create()
  for (const mutate of [
    (p) => (p.locale = 'fr'),
    (p) => (p.sha256 = 'z'),
    (p) => (p.steps[0].keys = ['A']),
    (p) => (p.steps[1].carry = []),
    (p) => (p.steps[0].frames = 22),
    (p) => (p.steps[1].until.stage = 'command'),
    (p) => p.steps[1].limit++,
    (p) => (p.steps[2].expect = { language: 'ja' }),
    (p) => p.steps.push({ frames: 2 }),
  ]) {
    const plan = structuredClone(src.plan)
    mutate(plan)
    assert.throws(() => referenceCheck(src, plan, html), /参考相册/)
  }
})
test('发现短暂状态变化、新帧、丢帧、末状态改变和 PNG 不符时定位第一个问题', () => {
  const src = create()
  const { changes, steps } = src.run
  const start = () => {
    const p = referenceCheck(src, src.plan, html)
    assert.equal(p.check(steps[0], changes.slice(0, 1)), undefined)
    return p
  }
  assert.match(start().check({ ...steps[1], to: 19 }, changes), /结束帧 20/)
  assert.match(start().check(steps[1], [changes[0], changes[2]]), /帧 5/)
  assert.match(
    start().check(steps[1], [changes[0], { frame: 4, state: steps[1].state }, ...changes.slice(1)]),
    /帧 4/,
  )
  assert.match(
    start().check(steps[1], [changes[0], { frame: 5, state: steps[1].state }, changes[2]]),
    /帧 5 · stage/,
  )
  assert.match(
    start().check({ ...steps[1], state: { ...steps[1].state, room: 'outside' } }, changes),
    /末帧.*room/,
  )
  assert.match(start().image(1, 'different'), /001.png/)
  assert.throws(() => start().report(src.run), /核对/)
})
