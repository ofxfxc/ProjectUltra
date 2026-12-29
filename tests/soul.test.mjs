import test from 'node:test'
import assert from 'node:assert/strict'
import { Arena } from '../src/engine/index.ts'

const empty = new Set()
const key = (...buttons) => new Set(buttons)
const step = 1 / 120
const opts = { duration: 10, box: { left: 0, right: 280, top: 0, bottom: 200 } }
const shot = { x: 140, y: 100, dx: 0, dy: 0, damage: 5 }
const near = (n, x) => assert.ok(Math.abs(n - x) < 1e-6, n + ' != ' + x)
const create = (mode, extra) => new Arena({ ...opts, mode, ...extra })

test('四向重力可改变落脚边并施加冲量，各方向均能跳离墙面', () => {
  const a = create('gravity')
  for (const [pull, axis, floor, sign] of [
    ['left', 'x', 4, 1],
    ['up', 'y', 4, 1],
    ['right', 'x', 276, -1],
    ['down', 'y', 196, -1],
  ]) {
    a.soul.redirect(pull, 550)
    a.update(0.7, empty)
    near(a[axis], floor)
    a.update(0.14, key('ok'))
    assert.ok((a[axis] - floor) * sign > 20)
  }
  assert.equal(a.jumps, 4)
})

test('射击连续碰撞，可叠加普通弹与蓄力释放，变形取消旧技能', () => {
  const a = create('shot')
  const target = a.emit({ ...shot, x: 222, durability: 5 })
  a.update(0.72, key('ok'))
  assert.equal(target.durability, 4)
  assert.equal(a.soul.powers.charge, 1)
  a.update(0.25, empty)
  assert.equal(a.bullets.length, 0)
  assert.equal(a.contacts[0].kind, 'break')
  assert.equal(a.soul.powers.activations, 2)
  a.update(0.11, key('ok'))
  a.setMode('rail')
  assert.equal(a.soul.powers.rounds.length, 0)
  assert.equal(a.soul.powers.charge, 0)
})

test('确认键短按在两个物理步之间仍然发射一次', () => {
  const a = create('shot')
  a.update(step / 2, key('ok'))
  a.update(step / 2, empty)
  assert.equal(a.soul.powers.rounds.length, 1)
})

test('四向盾牌首次精准防御、提前格挡、背击与不可防御弹', () => {
  const perfect = create('guard')
  perfect.emit({ ...shot, x: 206, dx: -420 })
  assert.deepEqual(perfect.update(0.5, key('right')), { damage: 0, tp: 2 })
  assert.deepEqual(
    perfect.contacts.map((e) => e.kind),
    ['perfect'],
  )
  const early = create('guard')
  early.emit({ ...shot, x: 246, dx: -240 })
  early.emit({ ...shot, x: 270, dx: -240 })
  assert.deepEqual(early.update(0.65, key('right')), { damage: 0, tp: 1 })
  assert.equal(early.graze.count, 0)
  const back = create('guard')
  back.emit({ ...shot, x: 15, dx: 280 })
  assert.equal(back.update(0.7, key('right')).damage, 5)
  const pierce = create('guard')
  pierce.emit({ ...shot, x: 260, dx: -260, blocks: false })
  assert.equal(pierce.update(0.7, key('right')).damage, 5)
})

test('八向盾牌识别斜向，连续格挡弹反弹后重新入射', () => {
  const a = create('guard', { guardSides: 8 })
  const b = a.emit({ ...shot, x: 190, y: 50, dx: -300, dy: 300, blocks: 2 })
  a.update(0.17, key('up', 'right'))
  assert.equal(a.contacts[0].kind, 'perfect')
  assert.equal(b.blocks, 1)
  assert.ok(b.rebound > 0)
  a.update(0.45, key('down', 'right'))
  assert.equal(a.contacts[0].kind, 'guard')
  assert.equal(a.bullets.length, 0)
})

test('冲刺只击碎声明为可破坏的墙，反击和冷却独立', () => {
  const a = create('dash')
  a.emit({ ...shot, dash: 'break', x: 116, shape: { type: 'rect', width: 12, height: 200 } })
  a.emit({ ...shot, dash: 'parry', x: 130 })
  a.emit({ ...shot, x: 147 })
  assert.equal(a.update(0.19, key('ok', 'down')).damage, 0)
  assert.equal(a.contacts[0].kind, 'break')
  assert.equal(a.soul.powers.activations, 1)
  a.update(0.2, key('ok'))
  assert.equal(a.soul.powers.activations, 1)
  a.update(0.11, key('ok'))
  assert.equal(a.soul.powers.activations, 2)
  const b = create('dash')
  b.emit({ ...shot, dash: 'parry', x: 120 })
  b.emit({ ...shot, x: 142 })
  assert.equal(b.update(0.16, key('ok')).damage, 5)
  assert.deepEqual(
    b.contacts.map((e) => e.kind),
    ['parry', 'hit'],
  )
})

test('光照依实际范围与累计照射秒数判定，接触前净化', () => {
  const a = create('light')
  const b = a.emit({ ...shot, x: 178, exposure: 0.25 })
  a.update(0.3, key('ok'))
  assert.ok(b.lit > 0 && b.lit < 0.25)
  a.update(0.2, key('ok'))
  assert.equal(a.contacts[0].kind, 'purify')
  assert.equal(a.bullets.length, 0)
})

test('横线换轨只执行一次，分叉路网必须在节点选择方向，随框缩放', () => {
  const a = create('rail', { lanes: 5 })
  a.update(0.2, key('up'))
  near(a.y, 68)
  a.update(0.2, key('up'))
  near(a.y, 68)
  a.update(0.15, empty, { x: 140, y: 185 })
  assert.ok(a.y > 130)
  const rails = {
    nodes: [
      { x: 0, y: 0.5 },
      { x: 0.5, y: 0.5 },
      { x: 0.5, y: 0 },
      { x: 0.5, y: 1 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
    ],
  }
  const g = create('rail', { rails, speed: 200 })
  g.update(0.3, key('right'))
  near(g.y, 100)
  near(g.x, 64)
  g.update(0.5, key('up'))
  near(g.x, 140)
  assert.ok(g.y < 100)
  g.update(0.7, key('up'))
  near(g.y, 4)
  g.reshape({ left: 40, top: 20 })
  g.update(step, empty)
  near(g.x, 160)
  near(g.y, 24)
  assert.throws(() => create('rail', { rails: { ...rails, edges: [[3, 5]] } }), RangeError)
})

test('多形态波次在不同刷新率下确定性一致', () => {
  function run(hz) {
    const a = create('shot', {
      pattern(arena) {
        if (arena.time >= 0.9 && arena.mode === 'shot') arena.setMode('dash')
        if (arena.time >= 1.55 && arena.mode === 'dash') arena.setMode('free')
      },
    })
    const held = key('up', 'ok', 'left')
    for (let i = 0; i < hz * 2; i++) a.update(1 / hz, held)
    return [a.mode, a.x, a.y, a.soul.powers.activations]
  }
  assert.deepEqual(run(30), run(144))
})
