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

test('传送与普通入口都重建有朝向的队伍。未知地点、墙内和剧情中途不改变原状态', () => {
  const spawn = { x: 400, y: 156 }
  const room = {
    id: 'hall',
    spawn,
    facing: 'left',
    follow: { formation: 'line', spacing: 30 },
    solids: [{ x: 10, y: 10, w: 30, h: 90 }],
    npcs: [{ id: 'gate', x: 370, y: 156, name: '门卫', lines: [{ text: '慢走' }] }],
  }
  const w = new World([{ id: 'lane', spawn }, room], 2)
  assert.ok(w.travel('hall'))
  assert.equal(w.hero.dir, 'left')
  assert.deepEqual(
    w.followers.map((h) => h.x),
    [430, 460],
  )
  const before = w.save()
  assert.ok(!w.travel('hall', { x: 11, y: 11 }))
  assert.ok(!w.travel('unknown'))
  assert.ok(!w.travel('hall', spawn, 'wrong'))
  assert.deepEqual(w.save(), before)
  w.step(0.01, new Set(), new Set(['ok']))
  assert.ok(w.dialogue)
  assert.ok(!w.travel('lane'))
  assert.ok(w.dialogue)
  w.step(0.01, new Set(), new Set(['ok']))
  assert.ok(w.travel('lane', { x: 275, y: 129 }, 'right'))
  assert.equal(w.hero.dir, 'right')
  assert.equal(w.hero.x, 275)
})

test('脚本队形按作用域组合，传感器与脚本读取投影；原脚印、队长和队员实例可以重新使用', () => {
  const w = new World([room], 2)
  const life = w.scene.fork()
  const [one, two] = w.followers,
    leader = w.hero
  const first = w.trail.map((p) => ({ ...p }))
  w.formation.patch(
    (members, world) =>
      members.map((p, i) => ({ ...p, x: world.hero.x, y: world.hero.y + (i + 1) * 21 })),
    life,
  )
  assert.deepEqual(
    w.followers.map(({ x, y }) => [x, y]),
    [
      [250, 221],
      [250, 242],
    ],
  )
  assert.deepEqual(w.trail, first)
  w.formation.patch(() => [], life)
  w.formation.patch((items) => items.map((p) => ({ ...p, x: NaN })), life)
  assert.equal(w.followers[0].y, 221)
  assert.equal(w.events.diagnostics.issues.filter((it) => it.site === 'world.formation').length, 2)
  life.dispose()
  assert.equal(w.formation.size, 0)
  w.regroup('down')
  assert.equal(w.hero, leader)
  assert.equal(w.hero.dir, 'right')
  assert.equal(w.followers[0], one)
  assert.equal(w.followers[1], two)
  assert.deepEqual(
    w.followers.map(({ x, y }) => [x, y]),
    [
      [250, 168],
      [250, 136],
    ],
  )
  assert.throws(() => w.regroup('forward'))
  const b = new World([room], 2)
  assert.ok(b.restore(w.save()))
  assert.deepEqual(b.followers, w.followers)
})
