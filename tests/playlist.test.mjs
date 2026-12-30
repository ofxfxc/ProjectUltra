import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Playlist, playlistOrders } from '../src/engine/index.ts'
const trace = (list, n) => Array.from({ length: n }, (_, i) => list.at(i))
test('顺序、往返和静止，对齐图样的原下标。允许返回到之前的步骤', () => {
  const steps = ['A', 'B', 'C', 'D']
  assert.equal(trace(new Playlist(steps), 7).join(''), 'ABCDABC')
  assert.equal(trace(new Playlist(steps, 'pingPong'), 10).join(''), 'ABCDCBABCD')
  for (const order of playlistOrders) assert.deepEqual(trace(new Playlist([1], order), 3), [1, 1, 1])
  const p = new Playlist(steps, 'loop')
  steps.length = 0
  assert.equal(p.at(32), 'A')
  assert.ok(Object.isFrozen(p.entries))
  for (const n of [-1, NaN, 1.5, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => p.indexAt(n), RangeError)
  assert.throws(() => new Playlist([]), RangeError)
  assert.throws(() => new Playlist([3], 'bad'), RangeError)
  assert.throws(() => new Playlist([3], 'random', -1), RangeError)
})
test('洗牌逐轮用完，无跨轮相邻重复位置，随机访问、重新开始与连续读数一致', () => {
  for (const n of [2, 3, 4, 5, 12, 32]) {
    const keys = Array.from({ length: n }, (_, i) => i)
    const stream = new Playlist(keys, 'shuffle', 2077)
    const all = trace(stream, 96 * n)
    for (let i = 0; i < 96; i++) assert.equal(new Set(all.slice(i * n, i * n + n)).size, n)
    assert.ok(all.every((v, i) => !i || v !== all[i - 1]))
    const check = new Playlist(keys, 'shuffle', 2077)
    for (let i = all.length - 1; i >= 0; i--) assert.equal(check.at(i), all[i])
    for (const i of [72, 9, 18, 301, 4096]) assert.equal(check.at(i), stream.at(i))
  }
})
test('两份随机播放互不消耗，种子可重现，重复内容仍可按位置区分', () => {
  const entries = ['fire', 'ice', 'fire', 'light', 'leaf']
  for (const order of ['random', 'shuffle']) {
    const a = new Playlist(entries, order, 12)
    const b = new Playlist(entries, order, 12)
    const c = new Playlist(entries, order, 13)
    assert.deepEqual(trace(a, 80), trace(b, 80))
    assert.notDeepEqual(trace(a, 80), trace(c, 80))
    for (const i of [17, 3, 0, 1, 3, 90, 2 ** 40, Number.MAX_SAFE_INTEGER])
      assert.equal(a.at(i), entries[b.indexAt(i)])
  }
})
