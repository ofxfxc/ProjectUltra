import test from 'node:test'
import assert from 'node:assert/strict'
import { PlatformParty, PlatformMotion, World } from '../src/engine/index.ts'

const set = (...names) => new Set(names)
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, a + ' vs ' + b)
function trip(room = {}, options = {}, count = 2, party = {}) {
  const w = new World(
    [
      {
        id: 'rail',
        spawn: { x: 120, y: 300 },
        bounds: { x: 0, y: 0, w: 400, h: 300 },
        facing: 'right',
        follow: { formation: 'line', spacing: 38 },
        ...room,
      },
    ],
    count,
  )
  const p = new PlatformMotion(w, { gravity: 790, jumpSpeed: 370, ...options })
  const team = new PlatformParty(p, { spacing: 38, delay: 0.12, ...party })
  const step = (n, ...keys) => {
    for (let i = 0; i < n; i++) w.step(1 / 120, set(...keys), i ? set() : set(...keys))
  }
  return { w, p, team, step }
}

test('间隔起跳，停步后依次落地。窄台自动缩短站距，退出时还原原先的脚印', () => {
  const { w, step, p, team } = trip({}, { platforms: [{ id: 'rail', x: 120, y: 245, length: 60 }] })
  const positions = () => w.followers.map((f) => f.y)
  step(35)
  assert.deepEqual(positions(), [300, 300])
  step(10, 'up')
  assert.ok(w.hero.y < 300)
  assert.deepEqual(positions(), [300, 300])
  step(10, 'up')
  assert.ok(w.followers[0].y < 300 && w.followers[1].y === 300)
  step(140, 'up')
  assert.equal(p.support, 'rail')
  assert.deepEqual(positions(), [242, 242])
  assert.deepEqual(
    w.followers.map((f) => f.x),
    [105, 90],
  )
  step(120, 'down')
  assert.deepEqual(positions(), [300, 300])
  assert.deepEqual(
    w.followers.map((f) => f.x),
    [82, 44],
  )
  team.dispose()
  assert.equal(w.formation.size, 0)
  assert.equal(p.scope.disposed, false)
  assert.deepEqual(w.events.diagnostics.issues, [])
})

test('升降平台载着队伍移动，同伴不会悬在旧位置或卡在一侧尽头', () => {
  const { w, p, step } = trip(
    { spawn: { x: 123, y: 187 } },
    {
      platforms: [
        {
          id: 'lift',
          x: 120,
          y: 190,
          length: 198,
          offset: (t) => ({ x: 37 * t, y: 30 * Math.sin(t * 4) }),
        },
      ],
    },
  )
  for (let j = 0; j < 12; j++) {
    step(20)
    if (j < 2) continue
    assert.equal(p.support, 'lift')
    for (const [i, f] of w.followers.entries()) {
      near(f.y, w.hero.y)
      near(f.x, w.hero.x - 38 * (i + 1))
    }
  }
  assert.equal(w.events.diagnostics.issues.length, 0)
})
test('横向重力、空中改向、按地形重新选侧、最小时间步的历史上限', () => {
  const { w, p, step } = trip(
    { spawn: { x: 292, y: 142 }, solids: [{ x: 80, y: 0, w: 26, h: 300 }] },
    { pull: 'left' },
  )
  step(168)
  near(w.hero.x, 113)
  for (const f of w.followers) near(f.x, w.hero.x)
  assert.equal(Math.abs(w.followers[1].y - w.hero.y), 76)
  p.redirect('up')
  step(164)
  for (const f of w.followers) near(f.y, 0)
  p.redirect('down')
  step(180)
  for (const f of w.followers) near(f.y, 300)
  for (let i = 0; i < 2400; i++) w.step(0.0001, set(), set())
  assert.ok(w.save().components['companions/rail'].samples.length < 260)
  p.dispose()
  assert.equal(w.formation.size, 0)
  assert.deepEqual(w.events.diagnostics.issues, [])
})

test('转身靠墙不穿过相邻实体；极短落脚面后的读档延续脚步', () => {
  const { w, step } = trip({
    spawn: { x: 78, y: 200 },
    solids: [
      { x: 0, y: 0, w: 52, h: 300 },
      { x: 52, y: 203, w: 80, h: 13 },
      { x: 132, y: 203, w: 34, h: 13 },
    ],
  })
  step(122)
  for (const f of w.followers) {
    assert.ok(f.x >= 59 && f.x <= 166)
    near(f.y, 200)
  }
  step(32, 'up', 'right')
  const save = JSON.parse(JSON.stringify(w.save()))
  const src = [w.hero, ...w.followers].map((a) => [a.x, a.y])
  assert.ok(w.restore(save))
  const p = new PlatformMotion(w, { gravity: 790, jumpSpeed: 370 })
  new PlatformParty(p, { spacing: 38, delay: 0.12 })
  assert.deepEqual(
    [w.hero, ...w.followers].map((a) => [a.x, a.y]),
    src,
  )
  step(240)
  for (const f of w.followers) near(f.y, w.hero.y)
  assert.deepEqual(w.events.diagnostics.issues, [])
})

test('队形参数错误不会安装监听，受损的队伍快照不会破坏有效重力状态', () => {
  const { w, p, step } = trip()
  step(100)
  assert.throws(() => new PlatformParty(p, { delay: -1 }))
  assert.throws(() => new PlatformParty(p, { delay: 3 }))
  assert.throws(() => new PlatformParty(p, { speed: NaN }))
  const data = w.save()
  data.components['companions/rail'].samples[0].lo = 9900
  assert.ok(w.restore(data))
  const motor = new PlatformMotion(w)
  new PlatformParty(motor)
  assert.ok(motor.grounded)
  assert.ok(w.events.diagnostics.issues.length > 0)
  step(80)
  for (const f of w.followers) near(f.y, 300)
})
