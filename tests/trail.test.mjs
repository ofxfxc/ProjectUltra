import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World } from '../src/engine/index.ts'
import { walkable } from '../src/engine/world/terrain.ts'
const room = {
  id: 'room',
  spawn: { x: 250, y: 200 },
  facing: 'right',
  follow: { formation: 'line', delay: 0.25 },
}
const step = (w, dt, ...keys) => w.step(dt, new Set(keys), new Set())
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b)

test('队形位于可走区域。跟随者按队长走过的位置切换奔跑、转身和停止', () => {
  const w = new World([room], 2)
  assert.deepEqual(
    w.followers.map((f) => f.x),
    [218, 186],
  )
  step(w, 0.2, 'right', 'back')
  assert.equal(w.hero.running, true)
  assert.equal(w.followers[0].running, false)
  near(w.followers[0].x, 250 - 0.05 * 128)
  step(w, 0.1, 'down', 'back')
  assert.equal(w.followers[0].dir, 'right')
  assert.equal(w.followers[0].running, true)
  assert.equal(w.followers[1].running, false)
  near(w.followers[0].x, 260.5)
  step(w, 0.16, 'down', 'back')
  assert.equal(w.followers[0].dir, 'down')
  near(w.followers[0].y, 202.1)
  step(w, 1)
  assert.ok(w.followers.every((f) => f.walk < 0 && !f.running))
})

test('同一折线路径按不同帧率重放或在转弯时读档，位置与方向一致', () => {
  const run = (hz, restore) => {
    let w = new World([room], 2)
    for (const keys of [['right', 'up'], ['right', 'back'], ['down', 'back'], ['left']]) {
      for (let i = 0; i < hz / 5; i++) step(w, 1 / hz, ...keys)
      if (restore) {
        const saved = w.save()
        w = new World([room], 2)
        assert.ok(w.restore(JSON.parse(JSON.stringify(saved))))
      }
    }
    return [w.hero, ...w.followers]
  }
  const a = run(30, false),
    b = run(120, true)
  a.forEach((actor, i) => {
    near(actor.x, b[i].x)
    near(actor.y, b[i].y)
    assert.equal(actor.dir, b[i].dir)
  })
})

test('直路压缩、受阻出生、旧轨迹兼容及损坏存档校验', () => {
  const w = new World([room], 2)
  for (let i = 0; i < 100; i++) step(w, 1 / 60, 'right')
  assert.ok(w.save().trail.length <= 2)
  const narrow = { ...room, solids: [{ x: 210, y: 160, w: 20, h: 80 }] }
  const b = new World([narrow], 2)
  for (const f of b.followers) assert.ok(walkable(narrow, f))
  assert.notEqual(b.followers[0].y, b.followers[1].y)
  const old = w.save()
  old.trail = old.trail.map(({ x, y }) => ({ x, y }))
  assert.ok(w.restore(old))
  assert.equal(w.followers[0].dir, 'right')
  const wrong = w.save()
  wrong.trail[0].running = 'yes'
  assert.ok(!w.restore(wrong))
})
