/** @file 真实键盘和触屏都可能在相邻画面间完成一次点击。封包按实际推进的帧数记录。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Controls, gameKey, physicalCode } from '../tools/tour/controls.ts'
import { Take } from '../tools/tour/take.ts'
import { maxFrames, keys, optionalKeys, readTour, tourVersion } from '../tools/tour/plan.ts'

const state = { room: 'mill', stage: 'wave' }
const info = { locale: 'zh-CN', title: '半空', sha256: '3'.repeat(64) }

test('录制仅映射游戏键位，组合快捷键和输入法事件均不消费', () => {
  assert.equal(new Set(keys.map(physicalCode)).size, keys.length)
  for (const k of keys) {
    const event = { code: physicalCode(k) }
    assert.equal(gameKey(event), optionalKeys.includes(k) ? undefined : k)
    assert.equal(gameKey(event, new Set([k])), k)
    assert.equal(gameKey({ ...event, ctrlKey: true }, new Set([k])), undefined)
  }
  assert.equal(gameKey({ code: 'KeyW' }), 'W')
  assert.equal(gameKey({ code: 'ArrowUp' }), 'Up')
  assert.equal(physicalCode('7'), 'Digit7')
  assert.equal(gameKey({ code: 'Digit7' }, new Set(['J'])), undefined)
  assert.equal(gameKey({ code: 'Backspace' }), 'Backspace')
  for (const props of [
    { code: 'KeyF' },
    { ctrlKey: true },
    { isComposing: true },
    { altKey: true },
    { metaKey: true },
  ])
    assert.equal(gameKey({ code: 'KeyZ', ...props }), undefined)
})
test('保留短按、重按、松开顺序，最后一个输入源抬手时才松开虚拟键', () => {
  const raw = new Controls()
  raw.press('k', 'Z')
  raw.release('k')
  raw.press('x', 'Right')
  assert.deepEqual(raw.sample(), { keys: ['Z', 'Right'] })
  raw.press('k', 'Z')
  raw.press('touch', 'Right')
  raw.release('x')
  assert.deepEqual(raw.sample(), { keys: ['Right', 'Z'], carry: ['Right'] })
  raw.press('k', 'Z')
  assert.deepEqual(raw.sample(), { keys: ['Right', 'Z'], carry: ['Right', 'Z'] })
  raw.release('touch')
  assert.deepEqual(raw.sample(), { keys: ['Z'], carry: ['Z'] })
  raw.clear()
  assert.deepEqual(raw.sample(), {})
  raw.press('touch', 'Z')
  assert.deepEqual(raw.sample(), { keys: ['Z'] })
})
test('等待与连续按键合并为一个操作。截在持续的 Z 当中，标记前后都不会重新触发', () => {
  const t = new Take()
  const z = { keys: ['Z'], carry: ['Z'] }
  t.add({ frames: 1 }, 1)
  t.add({ frames: 3 }, 4)
  t.add({ keys: ['Z'], frames: 2 }, 6)
  t.add({ ...z, frames: 2 }, 8)
  assert.throws(() => t.mark({ chapter: '!', shot: ' ' }, state))
  assert.equal(t.count, 2)
  const at = t.mark({ chapter: '光', shot: '开始', note: '拍子' }, state)
  assert.deepEqual([t.length, t.count, t.marked, t.shots, at], [8, 3, true, 1, 2])
  t.add({ ...z, frames: 2 }, 10)
  t.add({ keys: ['Z'], frames: 1 }, 11)
  t.add({ button: 'save', frames: 1 }, 12)
  const a = t.plan(info, state)
  assert.deepEqual(a.steps, [
    { frames: 4 },
    { keys: ['Z'], frames: 3 },
    { ...z, chapter: '光', shot: '开始', note: '拍子', expect: state },
    { ...z, frames: 2 },
    { keys: ['Z'] },
    { button: 'save', expect: state },
  ])
  t.rename(at, { shot: '火' })
  assert.equal(t.plan(info, state).steps[at].note, undefined)
  t.rename(at)
  assert.equal(t.shots, 0)
  assert.equal(t.plan(info, state).steps[at].chapter, '光')
  assert.equal(a.steps[at].shot, '开始')
  assert.throws(() => t.add({ frames: 1 }, 4))
  assert.throws(() => t.add({ frames: 1, ...z }, 13))
  assert.equal(t.length, 12)
})
test('从复演结果继续时固化条件等待的实际时长，不覆盖原稿', () => {
  const plan = readTour({
    ...info,
    format: tourVersion,
    steps: [
      { until: { stage: 'wave' }, limit: 55, shot: '片头' },
      { keys: ['Z'], frames: 4 },
    ],
  })
  const t = Take.from(plan, [26, 4])
  t.add({ frames: 2 }, 32)
  assert.equal(t.length, 32)
  assert.equal(t.shots, 1)
  assert.deepEqual(t.plan(info, state).steps[0], { shot: '片头', frames: 26 })
  assert.equal(plan.steps[0].limit, 55)
  assert.throws(() => Take.from(plan, [56]))
  assert.throws(() => Take.from(plan, [55, 4, 1]))
  const hold = new Take()
  hold.add({ frames: maxFrames }, maxFrames)
  assert.equal(hold.available({ frames: 1 }), false)
})
