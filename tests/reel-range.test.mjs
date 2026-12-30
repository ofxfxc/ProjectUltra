import assert from 'node:assert/strict'
import test from 'node:test'
import { trimRange } from '../src/maker/editor/reel/range.ts'
import { Desk } from '../src/maker/editor/reel/desk.ts'

test('移动可吸附开始或结束端。两侧裁剪不能翻转，不影响另一端', () => {
  const v = { at: 40, duration: 180 }
  assert.deepEqual(trimRange(v, 'move', -67), { at: 0, duration: 180 })
  assert.deepEqual(trimRange(v, 'move', 82, [121, 301], 4), { at: 121, duration: 180 })
  assert.deepEqual(trimRange(v, 'move', 82, [300], 4), { at: 120, duration: 180 })
  assert.deepEqual(trimRange(v, 'move', 82, [300], 0), { at: 122, duration: 180 })
  assert.deepEqual(trimRange(v, 'first', 280), { at: 219, duration: 1 })
  assert.deepEqual(trimRange(v, 'last', -202), { at: 40, duration: 1 })
  for (let delta = -200000; delta < 200000; delta += 313) {
    for (const edge of ['first', 'last', 'move']) {
      const x = trimRange(v, edge, delta, [200, 205, 219, 221, 119996, 120007], 12)
      assert.ok(x.at >= 0 && x.duration >= 1 && x.at + x.duration <= 120000)
      if (edge === 'first') assert.equal(x.at + x.duration, 220)
      if (edge === 'last') assert.equal(x.at, 40)
      if (edge === 'move') assert.equal(x.duration, 180)
    }
  }
})
test('以轨道为单位编辑和撤销，不改传入的工作稿。空轨道表示移除过场', () => {
  const source = { tracks: [{ kind: 'plate', at: 10, duration: 2400 }] }
  const d = new Desk(source)
  d.copy()
  d.update((row) => (row.at = 80), 'move')
  d.update((row) => (row.at = 50), 'move')
  assert.equal(d.selected.at, 50)
  assert.equal(d.undo(), true)
  assert.equal(d.selected.at, 10)
  assert.equal(d.undo(true), true)
  assert.equal(d.shift(-1), true)
  assert.equal(d.index, 0)
  assert.equal(d.selected.at, 50)
  assert.equal(d.duration, 2450)
  assert.throws(() => d.update((row) => (row.duration = 0)))
  assert.equal(d.duration, 2450)
  assert.equal(d.remove(), true)
  assert.equal(d.remove(), true)
  assert.equal(d.result(), undefined)
  assert.equal(source.tracks[0].at, 10)
  assert.equal(d.add('sprite', 120000), false)
  assert.ok(d.add('plate', 120000))
  assert.equal(d.duration, 120000)
  assert.equal(d.selected.duration, 1)
})
