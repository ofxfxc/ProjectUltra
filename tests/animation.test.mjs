import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Animator, curve } from '../src/engine/index.ts'

const poses = {
  walk: {
    repeat: 'loop',
    pingPong: true,
    frames: [
      { value: 'left', duration: 0.08, cue: 'step' },
      { value: 'mid', duration: 0.12 },
      { value: 'right', duration: 0.08, cue: 'step' },
    ],
  },
  guard: { frames: [{ value: 'shield', duration: 0.15, cue: 'clang' }], next: 'idle' },
  idle: { frames: [{ value: 'breathe', duration: 0.45 }] },
}
test('动画多帧追赶、往返顺序、事件时间与跨状态过渡不依赖刷新率', () => {
  const a = new Animator(poses, 'walk')
  assert.deepEqual(
    a.update(0).map((e) => e.cue),
    ['step'],
  )
  assert.deepEqual(a.update(0), [])
  const events = a.update(0.41)
  assert.deepEqual(
    events.map((e) => e.frame),
    [2, 0],
  )
  assert.ok(Math.abs(events[1].at - 0.4) < 1e-6)
  a.queue('guard')
  a.play('walk')
  const more = a.update(0.6)
  assert.deepEqual(
    more.map((e) => e.cue),
    ['step', 'clang'],
  )
  assert.equal(a.name, 'idle')
  assert.ok(Math.abs(a.progress - 0.06 / 0.45) < 1e-6)
  a.update(1)
  assert.equal(a.done, true)
  assert.equal(a.value, 'breathe')
  assert.equal(a.progress, 1)
  a.queue('walk')
  assert.equal(a.value, 'left')
})
test('保存并恢复进行中的动画，不二次派发声音。无效游标不可破坏原状态', () => {
  const a = new Animator(poses, 'walk')
  a.update(0.23)
  a.queue('guard')
  const b = new Animator(poses, 'guard')
  const point = structuredClone(a.save())
  assert.ok(b.restore(point))
  for (const changed of [
    { step: -1 },
    { queued: 'x' },
    { elapsed: 0.99 },
    { name: 'x' },
    { cycles: NaN },
    { done: true },
  ]) {
    assert.equal(b.restore({ ...point, ...changed }), false)
    assert.deepEqual(b.save(), point)
  }
  assert.deepEqual(b.update(1.1), a.update(1.1))
  assert.equal(b.done, true)
  assert.ok(b.restore(a.save()))
  assert.throws(() => a.play('x'))
  assert.throws(() => a.update(NaN))
  assert.throws(() => new Animator(poses, 'walk').update(Number.MAX_VALUE), RangeError)
  assert.throws(() => new Animator({ x: { frames: [] } }, 'x'))
  assert.throws(() => new Animator({ x: { frames: poses.idle.frames, next: 'y' } }, 'x'))
})
test('镜头和攻击共用的曲线在边界上稳定插值', () => {
  const f = curve([0, 0, 'out'], [1, 4, 'hold'], [2, -1, 'in'], [3, 3])
  assert.deepEqual([-1, 0, 0.5, 1.99, 2, 2.5, 3.1].map(f), [0, 0, 3, 4, -1, 0, 3])
  assert.throws(() => curve([1, 0], [1, 1]), RangeError)
})
