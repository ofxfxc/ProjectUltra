import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World, walking } from '../src/engine/index.ts'
const room = { id: 'station', spawn: { x: 104, y: 130 }, solids: [{ x: 170, y: 100, w: 1, h: 60 }] }
const none = new Set()
const step = (w, dt, held = [], pressed = []) => w.step(dt, new Set(held), new Set(pressed))
test('默认对角速度归一。一次输入跨多个驱动子步只触发一次跳跃，队伍仍按实际轨迹跟随', () => {
  const { vx, vy } = walking(new Set(['right', 'down', 'back']))
  assert.ok(Math.abs(Math.hypot(vx, vy) - 210) < 1e-8)
  const w = new World([room], 2),
    edges = [],
    actual = []
  w.scene.on('world:drive', ({ data: d }) => {
    if (d.pressed.has('jump')) edges.push(d.dt)
    d.motion = { vx: 400, vy: 0, facing: 'left', running: true }
  })
  w.scene.on('world:motion', ({ data: d }) => actual.push(d))
  step(w, 0.3, [], ['jump'])
  assert.deepEqual(edges, [1 / 120])
  assert.equal(actual.length, 36)
  assert.ok(162 < w.hero.x && w.hero.x <= 163)
  assert.equal(actual.at(-1).dx, 0)
  assert.ok(Math.abs(actual.reduce((s, d) => s + d.dx, 0) + 104 - w.hero.x) < 1e-8)
  assert.equal(w.hero.dir, 'left')
  assert.ok(w.followers[0].x > 104 && w.followers[0].x < w.hero.x)
  const restored = new World([room], 2)
  assert.ok(restored.restore(w.save()))
  assert.equal(restored.hero.x, w.hero.x)
})
test('无效速度恢复原输入并有诊断。取消驱动仅停止当前子步，释放后移除', () => {
  const w = new World([room])
  const temp = w.scene.fork()
  temp.on('world:drive', ({ data: d }) => {
    d.motion.vx = NaN
  })
  step(w, 1 / 120, ['right'])
  assert.ok(w.hero.x > 104)
  assert.equal(w.events.diagnostics.issues[0].code, 'motion')
  const last = w.hero.x
  temp.on('world:drive', (e) => e.cancel())
  step(w, 0.1, ['right'])
  assert.equal(w.hero.x, last)
  temp.dispose()
  assert.ok(!w.events.listening('world:drive'))
  step(w, 0.1, ['right'])
  assert.ok(w.hero.x > last)
})
test('驱动期间换房不会把上个房间的位移带进新房。主动脱离和接触出口均清理控制器', () => {
  const end = { id: 'next', spawn: { x: 22, y: 95 } }
  for (const direct of [true, false]) {
    const w = new World([{ ...room, exits: [{ x: 111, y: 125, w: 1, h: 20, to: end.id }] }, end], 1)
    w.scene.on('world:drive', ({ data: d }) => {
      if (direct) w.travel(end.id)
      d.motion = { vx: 2750, vy: 0 }
    })
    w.step(0.25, none, none)
    assert.equal(w.room.id, end.id)
    assert.equal(w.hero.x, end.spawn.x)
    assert.equal(w.events.listening('world:drive'), false)
  }
})
test('开关事件跟踪不会导致额外细分或重复按键', () => {
  const w = new World([room])
  w.events.diagnostics.trace(1000)
  w.step(0.3, new Set(['left']), none)
  assert.equal(w.events.listening('world:drive'), false)
  assert.ok(Math.abs(w.hero.x - 65.6) < 1e-5)
})
