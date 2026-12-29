import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena } from '../src/engine/index.ts'
const step = 1 / 120
const options = {
  mode: 'gravity',
  radius: 5,
  box: { left: 0, right: 200, top: 0, bottom: 200 },
  duration: 8,
}
const none = new Set()
const key = (...k) => new Set(k)
const shelf = { x: 100, y: 150, id: 'low', length: 70 }
const arena = (platforms = [shelf], more = {}) => new Arena({ ...options, platforms, ...more })
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' vs ' + b)
test('可以从下方跳上单向平台，再跳一次，向下穿过；禁止下穿的平台则始终承托', () => {
  for (const drop of [true, false]) {
    const a = arena([{ ...shelf, drop }])
    a.update(0.35, key('ok'))
    assert.ok(a.y < 145)
    a.update(0.4, none)
    near(a.y, 145)
    assert.equal(a.soul.gravity.support, 'low')
    a.update(0.1, key('up'))
    assert.equal(a.jumps, 2)
    assert.equal(a.soul.gravity.grounded, false)
    a.update(0.8, none)
    near(a.y, 145)
    a.update(0.55, key('down'))
    near(a.y, drop ? 195 : 145)
  }
})
test('移动平台托起灵魂的同时水平载客，跨刷新率一致，隐藏时不会在空中多跳', () => {
  const ledge = { ...shelf, offset: (t) => (t < 1.5 ? { x: 30 * t, y: -20 * t } : undefined) }
  const replay = (hz) => {
    const a = arena([ledge], { start: { x: 100, y: 145 } })
    for (let i = 0; i < hz; i++) a.update(1 / hz, none)
    assert.equal(a.soul.gravity.support, 'low')
    near(a.x, 130)
    near(a.y, 125)
    a.update(0.55, none)
    assert.equal(a.soul.gravity.grounded, false)
    a.update(0.05, key('ok'))
    assert.equal(a.jumps, 0)
    return [a.x, a.y]
  }
  assert.deepEqual(replay(30), replay(144))
})
test('侧向或反向重力高速落地只碰到第一个表面，转向后解除原支撑', () => {
  for (const [pull, keyName, coord, sign] of [
    ['up', 'down', 'y', -1],
    ['left', 'right', 'x', -1],
    ['right', 'left', 'x', 1],
    ['down', 'up', 'y', 1],
  ]) {
    const ledges = [60, 35].map((n) => ({
      ...shelf,
      x: 100,
      y: 100,
      [coord]: 100 + sign * n,
      id: String(n),
      pull,
    }))
    const a = arena(ledges, { start: { x: 100, y: 100 } })
    a.soul.redirect(pull, 10500)
    a.update(step, none)
    near(a[coord], 100 + sign * 30)
    assert.equal(a.soul.gravity.support, '35')
    a.update(step, key(keyName))
    assert.equal(a.jumps, 1)
    a.soul.redirect(keyName)
    assert.equal(a.soul.gravity.support, undefined)
  }
})
test('跳跃容错允许离开边沿后短时间起跳或落地前预输入。松键短跳明显低于长跳', () => {
  const ledge = { ...shelf, length: 15 }
  const a = arena([ledge], { start: { x: 100, y: 145 }, jumpWindow: 0.1 })
  a.update(0.106, key('right'))
  assert.equal(a.soul.gravity.grounded, false)
  a.update(0.05, key('ok'))
  assert.equal(a.jumps, 1)
  a.update(step, none)
  a.update(step, key('ok'))
  assert.equal(a.jumps, 1)
  const b = arena([], { start: { x: 100, y: 190 }, jumpWindow: 0.15 })
  b.update(0.14, key('ok'))
  assert.equal(b.jumps, 1)
  const low = arena([], { shortHop: true })
  const high = arena([], { shortHop: true })
  low.update(step, key('ok'))
  low.update(0.2 - step, none)
  high.update(0.2, key('ok'))
  assert.ok(low.y > high.y + 20)
})
test('无效平台、轨迹、重力配置在首次使用时报告错误', () => {
  for (const value of [
    { jumpWindow: -1 },
    { pull: 'forward' },
    { gravity: NaN },
    { jumpSpeed: Infinity },
  ])
    assert.throws(() => arena([], value), RangeError)
  for (const p of [
    shelf,
    { ...shelf, id: 'a', offset: () => ({ x: Infinity, y: 0 }) },
    { ...shelf, id: 'b', length: -1 },
  ])
    assert.throws(() => arena([p, shelf]), RangeError)
})

test('升降台实操：穿过预警区，在中间平台起跳，两侧各拾取一次，全程无伤', async () => {
  const { lift } = await import('../src/example/railway/platforms.ts')
  const a = new Arena(lift())
  let pickups = 0
  for (let frame = 0; frame < 480; frame++) {
    const held = key()
    if (
      [
        [39, 65],
        [86, 119],
        [228, 257],
        [309, 341],
      ].some(([at, to]) => frame >= at && frame < to)
    )
      held.add('ok')
    if (frame >= 88 && frame < 122) held.add('left')
    if (frame >= 228 && frame < 308) held.add('right')
    const { damage } = a.update(1 / 60, held)
    assert.equal(damage, 0)
    for (const e of a.contacts) if (e.kind === 'pickup') pickups++
  }
  assert.equal(pickups, 2)
  assert.equal(a.remaining, 0)
})
