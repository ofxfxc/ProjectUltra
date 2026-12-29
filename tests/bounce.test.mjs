import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Bounce } from '../src/engine/index.ts'
import { springs } from '../src/example/railway/springs.ts'

const none = new Set()
const confirm = new Set(['ok'])
const box = { left: 0, right: 320, top: 0, bottom: 180 }
const inside = (a, props = {}) => a.emit({ x: a.x, y: a.y, dx: 0, dy: 0, ...props })

test('离地高度继承到碰撞判定，空中可以越过矮墙，仍会被高处的弹幕击中', () => {
  const a = new Arena({ box, duration: 3, mode: 'dash', bounce: { duration: 0.8, height: 40 } })
  inside(a, { dash: 'bounce' })
  a.update(1 / 120, none)
  assert.equal(a.contacts.length, 0)
  a.update(1 / 120, confirm)
  assert.equal(a.contacts[0].kind, 'bounce')
  a.update(0.4, none)
  const arc = a.soul.powers.bounce
  assert.equal(arc.active, true)
  assert.ok(Math.abs(arc.height - 40) < 0.01)
  inside(a, { damage: 7, altitude: [0, 14] })
  inside(a, { damage: 2, altitude: [20, 41] })
  assert.equal(a.update(1 / 120, none).damage, 2)
  assert.equal(a.contacts.length, 1)
  assert.equal(a.contacts[0].kind, 'hit')
  assert.equal(arc.launch(), false)
  a.setMode('gravity')
  assert.equal(arc.combo, 0)
  assert.equal(arc.height, 0)
})

test('连跳窗口允许落地后接力，错过则取消惯性。零宽窗口保留落地帧', () => {
  const b = new Bounce({ duration: 0.2, grace: 0 })
  const p = { x: 150, y: 90 }
  b.launch()
  for (let i = 0; i < 24; i++) assert.ok(b.step(p, box, 1 / 120))
  assert.equal(b.landing, true)
  assert.equal(b.height, 0)
  assert.ok(b.launch())
  assert.equal(b.combo, 2)
  for (let i = 0; i < 25; i++) b.step(p, box, 1 / 120)
  assert.equal(b.combo, 0)
  assert.equal(b.landing, false)
  for (const options of [{ duration: 0 }, { height: -1 }, { grace: NaN }, { acceleration: Infinity }])
    assert.throws(() => new Bounce(options), RangeError)
  const a = new Arena({ box, duration: 1 })
  for (const altitude of [[3, 2], [0, NaN], [1], [-1, 0], ['0', 1]])
    assert.throws(() => inside(a, { altitude }), RangeError)
})

function run(start, aim = true) {
  const a = new Arena(springs())
  let hits = 0
  const chain = []
  for (let i = 0; a.remaining && i < 600; i++) {
    const input = new Set()
    if (i === start) input.add('ok')
    const goal = [132, 92, 144, 178, 119, 78, 139, 180, 121][chain.length] ?? 121
    if (aim && Math.abs(a.y - goal) > 1.33) input.add(a.y > goal ? 'up' : 'down')
    hits += a.update(1 / 60, input).damage
    for (const e of a.contacts) if (e.kind === 'bounce') chain.push(e.amount)
  }
  return { chain, hits }
}
test('跳音首拍中每个可接触时机均能串联九跳。收势不会撞回已越过的闸门', () => {
  for (let i = 33; i <= 95; i++) {
    const { hits, chain } = run(i)
    assert.equal(hits, 0, '首拍帧 ' + i)
    assert.deepEqual(chain, [2, 3, 4, 5, 5, 5, 5, 5, 5])
  }
  assert.ok(run(48, false).hits > 0)
  assert.ok(run(-1).hits > 0)
})
