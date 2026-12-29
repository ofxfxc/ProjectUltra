import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena } from '../src/engine/arena.ts'

const box = { left: 10, top: 20, right: 210, bottom: 160 }
const none = new Set()
const step = 1 / 120
const options = { box, duration: 3, speed: 120 }
const near = (n, expected) => assert.ok(Math.abs(n - expected) < 1e-8, n + ' ≠ ' + expected)

test('自由移动对角线归一化、按住 back 减速、整个碰撞圆留在框内', () => {
  const a = new Arena({ ...options, radius: 6 })
  a.update(0.25, new Set(['up', 'left']))
  near(Math.hypot(a.x - 110, a.y - 90), 30)
  const x = a.x
  a.update(0.25, new Set(['right', 'back']))
  near(a.x - x, 15)
  a.update(1, new Set(['right', 'down']))
  a.update(1, new Set(['right', 'down']))
  assert.deepEqual([a.x, a.y], [204, 154])
})

test('指针优先于方向键，限速并精确停靠目标', () => {
  const a = new Arena(options)
  const go = () => a.update(0.25, new Set(['right']), { x: 70, y: 60 })
  go()
  near(Math.hypot(a.x - 110, a.y - 90), 30)
  go()
  assert.deepEqual([a.x, a.y], [70, 60])
  a.update(1, none, { x: -500, y: 60 })
  assert.deepEqual([a.x, a.y], [14, 60])
})

test('重力模式短按跳跃，不连跳，落地后可再次起跳', () => {
  const a = new Arena({ ...options, mode: 'gravity' })
  assert.equal(a.y, 156)
  a.update(step / 2, new Set(['up']))
  a.update(step / 2, none)
  assert.ok(a.y < 156)
  const jump = new Set(['ok'])
  a.update(0.2, jump, { x: 100, y: 150 })
  near(a.x, 100)
  assert.ok(a.y < 120)
  a.update(1, jump)
  assert.equal(a.y, 156)
  a.update(0.1, none)
  a.update(0.1, jump)
  assert.ok(a.y < 156)
})

test('高速穿越仍命中，无敌期内免除伤害，期满后恢复判定', () => {
  const a = new Arena({ ...options, invincibility: 0.1 })
  const shoot = () => a.emit({ x: 10, y: 90, dx: 30000, dy: 0, damage: 3 })
  shoot()
  shoot()
  assert.deepEqual(a.update(step, none), { damage: 3, tp: 0 })
  assert.ok(a.shield > 0)
  assert.equal(a.bullets.length, 0)
  shoot()
  assert.equal(a.update(0.1 - step, none).damage, 0)
  near(a.shield, 0)
  shoot()
  assert.equal(a.update(step, none).damage, 3)
})

test('同一弹体仅奖励一次，贴边擦弹与直接命中区分计数', () => {
  const a = new Arena({ ...options, grazeRadius: 6, grazeTP: 4 })
  const shot = { x: 95, y: 90, dx: 0, dy: 0 }
  const b = a.emit(shot)
  a.emit({ ...shot, x: 94 })
  assert.deepEqual(a.update(0.1, none), { damage: 0, tp: 4 })
  assert.equal(b.grazed, true)
  assert.deepEqual(a.update(0.1, none), { damage: 0, tp: 0 })
  a.emit({ ...shot, x: 119 })
  assert.deepEqual(a.update(step, none), { damage: 1, tp: 0 })
  assert.equal(a.tp, 4)
})

test('框外发射的加速弹可进入战斗框，离场后自动回收', () => {
  const a = new Arena(options)
  const b = a.emit({ x: -20, y: 32, dx: 0, dy: 0, ax: 160, kind: 'comet' })
  a.update(1, none)
  assert.equal(a.bullets[0].kind, 'comet')
  near(b.x, 60)
  near(b.dx, 160)
  near(b.age, 1)
  a.update(1, none)
  assert.equal(a.bullets.length, 0)
})

test('同一脚本在不同更新频率下的发射、伤害、TP、剩余时间一致，末步按时限截断', () => {
  function run(hz) {
    let shots = 0,
      elapsed = 0,
      damage = 0
    const a = new Arena({
      ...options,
      duration: 1.003,
      invincibility: 0.4,
      pattern(arena, dt) {
        if (arena.time >= shots * 0.25) {
          arena.emit({ x: 110, y: shots % 2 === 0 ? 90 : 77, dx: 0, dy: 0 })
          shots++
        }
        elapsed += dt
      },
    })
    for (let i = 0; i < hz; i++) damage += a.update(1 / hz, none).damage
    assert.ok(a.remaining > 0)
    damage += a.update(2, none).damage
    assert.equal(a.remaining, 0)
    assert.equal(a.time, 1.003)
    near(elapsed, 1.003)
    assert.deepEqual(a.update(5, new Set(['down'])), { damage: 0, tp: 0 })
    assert.equal(a.y, 90)
    return { damage, shots, tp: a.tp }
  }
  for (const hz of [1, 30, 60, 120, 144, 240]) assert.deepEqual(run(hz), { damage: 3, shots: 5, tp: 4 })
})

test('拒绝异常尺寸、时间及非有限的弹体参数', () => {
  assert.throws(() => new Arena({ ...options, radius: 71 }), RangeError)
  assert.throws(() => new Arena({ ...options, duration: Infinity }), RangeError)
  const a = new Arena(options)
  assert.throws(() => a.update(-1, none), RangeError)
  assert.throws(() => a.emit({ x: 5, y: 5, dx: NaN, dy: 2 }), RangeError)
})
