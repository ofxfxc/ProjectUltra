import test from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Encounter, continuousGraze } from '../src/engine/index.ts'

const empty = new Set()
const step = 1 / 120
const box = { left: 0, right: 200, top: 0, bottom: 200 }
const config = { box, duration: 5, grazeRules: continuousGraze }
const at = { x: 100, y: 100, dx: 0, dy: 0, damage: 4 }
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' != ' + b)

test('持续擦弹的首次音、TP 余额、描边、缩时和收尾保护独立结算', () => {
  const a = new Arena(config)
  a.emit({ ...at, x: 118, graze: 1.5 })
  assert.equal(a.update(step, empty).tp, 1)
  assert.equal(a.contacts[0].kind, 'graze')
  near(a.graze.saved, 1 / 30)
  assert.equal(a.graze.intensity(a.time), 1)
  assert.equal(a.update(1, empty).tp, 2)
  assert.equal(a.contacts.length, 0)
  near(a.graze.saved, 2 / 30)
  near(a.graze.intensity(a.time), (0.1 - step) * 5)
  assert.equal(a.graze.count, 1)
  a.bullets[0].alive = false
  a.update(0.25, empty)
  assert.equal(a.graze.intensity(a.time), 0)
  const b = new Arena(config)
  b.emit({ ...at, x: 113, bonus: 20 })
  b.update(step, empty)
  near(b.remaining * b.duration, 1 / 3)
  b.update(0.4, empty)
  near(b.time, step + 1 / 3)
  assert.equal(b.remaining, 0)
})

test('无敌时屏蔽持续擦弹，被命中弹不重复触发擦弹', () => {
  const a = new Arena({ ...config, invincibility: 0.2 })
  a.emit(at)
  a.emit({ ...at, x: 117 })
  assert.deepEqual(a.update(0.2, empty), { damage: 4, tp: 0 })
  assert.equal(a.contacts.length, 1)
  assert.equal(a.update(step, empty).tp, 2)
  assert.deepEqual(
    a.contacts.map((e) => e.kind),
    ['graze'],
  )
})

test('激光预告期不伤人，蓄力完成后按自身冷却再次命中并到期回收', () => {
  const a = new Arena(config)
  a.emit({
    ...at,
    shape: { type: 'capsule', length: 120 },
    angle: Math.PI / 3,
    warning: 0.5,
    lifetime: 0.8,
    persistent: true,
    invincibility: 0.12,
  })
  assert.equal(a.update(0.5, empty).damage, 0)
  assert.equal(a.update(0.4, empty).damage, 12)
  assert.equal(a.bullets.length, 0)
})

test('高速矩形扫掠与旋转激光不穿透，矩形角落使用真实圆角', () => {
  const shot = (bullet) => {
    const a = new Arena(config)
    a.emit({ ...at, ...bullet })
    return a.update(step, empty).damage
  }
  const rect = { type: 'rect', width: 20, height: 20 }
  assert.equal(shot({ x: 113, y: 113, shape: rect }), 0)
  assert.equal(shot({ x: 112, y: 113, shape: rect }), 4)
  assert.equal(shot({ x: -50, dx: 40000, shape: rect, angle: Math.PI / 4 }), 4)
  const beam = { type: 'capsule', length: 110 }
  assert.equal(shot({ x: 145, shape: beam, angle: Math.PI / 2 }), 0)
  assert.equal(shot({ x: 145, shape: beam, angle: -Math.PI / 2, spin: Math.PI / step }), 4)
  assert.equal(shot({ x: 164, shape: beam }), 4)
  assert.equal(shot({ x: 165, shape: beam }), 0)
})

test('青弹移动判定、橙弹静止判定，按住撞墙仍是静止', () => {
  for (const rule of ['moving', 'still']) {
    for (const held of [empty, new Set(['right'])]) {
      const a = new Arena(config)
      a.emit({ ...at, rule })
      assert.equal(a.update(step, held).damage, !!held.size === (rule === 'moving') ? 4 : 0)
    }
  }
  const a = new Arena({ ...config, start: { x: 196, y: 100 } })
  a.emit({ ...at, x: 196, rule: 'moving' })
  assert.equal(a.update(step, new Set(['right'])).damage, 0)
})

test('转场保持屏幕方向，框随时间变形并约束主角，取消补间不跳回旧位置', () => {
  const a = new Arena({ ...config, rotation: Math.PI / 2, speed: 100 })
  a.update(0.1, new Set(['right']))
  near(a.x, 100)
  near(a.y, 90)
  a.update(0.1, empty, { x: 100, y: 100 })
  near(a.x, 100)
  near(a.y, 100)
  a.reshape({ left: 150, rotation: 0 }, 1)
  a.update(0.5, empty)
  near(a.box.left, 75)
  a.reshape({ left: 150 }, 0.1)
  a.update(0.5, empty)
  near(a.x, 154)
  near(a.board.current.rotation, Math.PI / 4)
  assert.throws(() => a.reshape({ right: 151 }), RangeError)
})

test('回调分裂仅从下一物理步开始移动，活动弹上限和随机数分别属于战场', () => {
  const a = new Arena(config),
    b = new Arena(config)
  assert.deepEqual([a.random(), a.random()], [b.random(), b.random()])
  a.emit({ ...at, onEvent: (_event, _bullet, arena) => arena.emit({ ...at, x: 10, y: 15, dx: 100 }) })
  a.update(step, empty)
  assert.equal(a.bullets[0].x, 10)
  a.update(step, empty)
  near(a.bullets[0].x, 10 + step * 100)
  const c = new Arena({ ...config, capacity: 1 })
  c.emit(at)
  assert.throws(() => c.emit(at), RangeError)
  assert.throws(() => a.emit({ ...at, shape: { type: 'rect', width: Infinity, height: 1 } }), RangeError)
})

test('同一宿主步分开结算指定队员、全体、回复弹及主动结束', () => {
  const e = new Encounter(
    {
      enemies: [{ name: 'test', hp: 5, acts: [] }],
      waves: [
        () => ({
          ...config,
          invincibility: 0,
          pattern: (a) => {
            a.emit({ ...at, target: 1 })
            a.emit({ ...at, target: 'all' })
            a.emit({ ...at, rule: 'heal', target: 0, damage: 1, onEvent: () => a.finish() })
          },
        }),
      ],
    },
    [1, 2].map((i) => ({ name: String(i), attack: 1, hp: 20, skills: [] })),
  )
  e.choose(5)
  e.choose(5)
  e.step(0.1, empty, new Set(['ok']))
  e.step(1, empty, empty)
  assert.deepEqual(
    e.combat.party.map((h) => h.hp),
    [19, 16],
  )
  assert.equal(e.stage, 'command')
})

test('绘图追帧可重读最近的接触位置，单步音效队列和特效历史互相独立', () => {
  const a = new Arena({ box: { left: 0, right: 200, top: 0, bottom: 200 }, duration: 2 })
  for (let i = 0; i < 40; i++) a.emit({ x: 100, y: 100, dx: 0, dy: 0, rule: 'tp' })
  a.update(1 / 60, new Set())
  assert.equal(a.contacts.length, 40)
  assert.equal(a.recent.length, 24)
  assert.equal(a.recent[0].id, 17)
  a.update(1 / 60, new Set(['up']))
  assert.equal(a.contacts.length, 0)
  assert.equal(a.recent[0].soulY, 100)
  assert.ok(a.y < 100)
})
