/** @file 从自由事件映射到可组合时限条件。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventWindow } from '../src/engine/index.ts'

test('通用事件与指定实例并行命中。同一帧的大量重复不增加存档大小', () => {
  const a = { id: 'a', secret: '不保存' },
    b = { id: 'a' }
  const defs = [
    { id: 'all', topic: 'strike' },
    { id: 'self', topic: 'strike', target: a, duration: 0.2 },
    { id: 'zero', topic: 'strike', target: 0 },
  ]
  const w = new EventWindow(defs)
  assert.equal(w.record('ignored', a), 0)
  assert.equal(w.record('strike', b), 1)
  assert.deepEqual([...w.sample(0)], [['all', 0]])
  assert.equal(w.sample(0).size, 0)
  assert.equal(w.record('strike', 0), 2)
  assert.equal(w.sample(1).size, 2)
  defs[1].duration = 10
  for (let n = 0; n < 4096; n++) assert.equal(w.record('strike', a), 2)
  const pending = w.save()
  assert.deepEqual(pending, [
    { id: 'all', age: null },
    { id: 'self', age: null },
  ])
  const view = w.sample(10)
  assert.equal(view.get('self'), 0)
  assert.deepEqual(w.save(), [{ id: 'self', age: 0 }])
  assert.equal(w.sample(0.1).get('self'), 0.1)
  assert.equal(w.sample(0.1).size, 0)
  assert.equal(view.size, 2)
  assert.equal(w.restore(pending), true)
  assert.equal(w.sample(0).size, 2)
  w.clear()
  assert.deepEqual(w.save(), [])
})
test('按稳定标识恢复等待中的事实与已经消费的事实，拒绝错误快照并保持原状态', () => {
  const a = { id: 'door', topic: 'open', duration: 1 },
    b = { id: 'bell', topic: 'ring' }
  const w = new EventWindow([a, b])
  w.record('open')
  w.sample(0)
  w.sample(0.5)
  w.record('ring')
  const second = new EventWindow([b, a])
  const state = w.save()
  assert.ok(second.restore(state))
  const item = { id: 'door', age: 0.5 }
  for (const invalid of [
    0,
    null,
    [null],
    [item, item],
    [{ id: 'bell', age: 0 }],
    [{ id: 'missing', age: null }],
    ...[NaN, Infinity, 1, -1, undefined, '1'].map((age) => [{ ...item, age }]),
  ]) {
    assert.equal(second.restore(invalid), false)
    assert.deepEqual(second.save(), state)
  }
  assert.deepEqual(
    [...second.sample(0.25)],
    [
      ['door', 0.75],
      ['bell', 0],
    ],
  )
  assert.equal(second.sample(0.25).size, 0)
  assert.throws(() => new EventWindow([a, a]), /id/)
  assert.throws(() => new EventWindow([{ ...a, topic: '' }]), /topic/)
  assert.throws(() => new EventWindow([{ ...a, duration: -1 }]), /duration/)
  assert.throws(() => w.sample(NaN), /dt/)
})
test('以 60 Hz 运行十分钟刚好过期，中途再次触发会重置年龄', () => {
  const w = new EventWindow([{ id: 'a', topic: 's', duration: 600 }])
  w.record('s')
  w.sample(0)
  w.sample(572)
  w.record('s')
  assert.equal(w.sample(1 / 60).get('a'), 0)
  for (let i = 1; i < 36000; i++) assert.equal(w.sample(1 / 60).size, 1)
  assert.equal(w.sample(1 / 60).size, 0)
})
