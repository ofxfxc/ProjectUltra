import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Arena, Combat, createArena, drop, continuousGraze } from '../src/engine/index.ts'

const team = [
  { name: 'A', hp: 50, attack: 10, skills: [] },
  { name: 'B', hp: 40, attack: 20, skills: [] },
]
const enemy = { name: 'fog', hp: 200, acts: [] }
const tonic = { name: 'Tea', heal: 0, tp: 32, count: 2 }
const dark = { darkness: true, attackTP: true }
const create = (rules = dark) => new Combat(team, [enemy], [tonic], 0, undefined, rules)
const wave = {
  duration: 3,
  box: { left: 0, right: 180, top: 0, bottom: 180 },
  grazeRules: continuousGraze,
}
const none = new Set()
const submit = (b, kind = 'attack') => {
  b.plan({ kind: 'defend', target: 0 })
  b.plan({ kind, target: 0, index: 0 })
  b.resolve()
}

test('黑暗战按来源调整 TP，蓝色量表与可用余额共用规则，道具收益保持原值', () => {
  const c = create()
  assert.equal(c.darkness, true)
  assert.equal(c.defendTP, 2)
  submit(c)
  assert.equal(c.tp, 4)
  c.endWave()
  submit(c, 'item')
  assert.equal(c.tp, 38)
  assert.equal(c.items[0].count, 1)
  const custom = create({ ...dark, defendTP: 6, attackTP: 3 })
  submit(custom)
  assert.equal(custom.tp, 9)
  assert.throws(() => create({ darkness: 1 }), RangeError)
})

test('黑暗战普通弹无近擦收益、无白闪，不缩时，带光弹可以单独指定奖励', () => {
  const a = createArena(wave, create())
  const shot = { x: 105, y: 90, dx: 0, dy: 0 }
  a.emit(shot)
  a.update(0.23, none)
  assert.equal(a.graze.count, 0)
  assert.equal(a.graze.saved, 0)
  assert.equal(a.graze.intensity(0.23), 0)
  a.emit({ ...shot, graze: 3, bonus: 0.1 })
  a.update(1 / 60, none)
  assert.equal(a.graze.count, 1)
  assert.equal(a.tp, 3)
  assert.ok(a.graze.saved >= 0.1)
  assert.equal(wave.grazeRules.bonus, 1 / 30)
})

test('攻击净化后留下带来源的拾取物。先净化再拾取，同一弹不双倍给分', () => {
  const a = createArena({ ...wave, mode: 'light' }, create())
  a.emit({
    x: 132,
    y: 90,
    dx: 0,
    dy: 0,
    damage: 12,
    reward: 0,
    source: 2,
    exposure: 0.12,
    onEvent(event, bullet, arena) {
      if (event.kind === 'purify') drop(arena, bullet, { tp: 7, lifetime: 1, attract: 62, speed: 120 })
    },
  })
  a.update(0.3, new Set(['ok']))
  assert.deepEqual(
    a.contacts.map((c) => c.kind),
    ['purify'],
  )
  assert.equal(a.tp, 0)
  assert.equal(a.bullets[0].source, 2)
  assert.equal(a.bullets[0].rule, 'tp')
  a.update(0.4, none)
  assert.deepEqual(
    a.contacts.map((c) => [c.source, c.kind, c.amount]),
    [[2, 'pickup', 7]],
  )
  assert.equal(a.tp, 7)
  assert.equal(a.bullets.length, 0)
})
test('可设定吸附范围、消失时间与群体治疗。输入无效时不产生弹体', () => {
  const a = new Arena(wave)
  drop(a, { x: 42, y: 90 }, { tp: 8, attract: 30, lifetime: 0.35 })
  drop(a, a, { heal: 6, target: 'all' })
  a.update(0.5, none)
  assert.deepEqual(
    a.contacts.map((c) => [c.kind, c.target, c.amount]),
    [['heal', 'all', 6]],
  )
  assert.equal(a.bullets.length, 0)
  assert.equal(a.tp, 0)
  for (const options of [
    { tp: 0 },
    { heal: 2.5 },
    { tp: 1, heal: 1 },
    { tp: 3, attract: -1 },
    { tp: 3, speed: NaN },
  ])
    assert.throws(() => drop(a, a, options), RangeError)
  assert.equal(a.emitted, 2)
})
