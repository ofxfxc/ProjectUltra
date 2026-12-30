import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter, Game, playback } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

const hero = {
  name: 'A',
  hp: 100,
  attack: 10,
  skills: [{ name: 'Call', cost: 32, effect: { mercy: 40 } }],
}
const enemy = { name: 'Clock', hp: 300, acts: [{ name: 'Stop', mercy: 25, cost: 16 }] }
const guard = { kind: 'defend', target: 0 },
  spell = { kind: 'magic', index: 0, target: 0 }
const tonic = { name: 'Ticket', count: 1, tp: 32, heal: 0 }
const drink = { kind: 'item', target: 0, index: 0 }
const spec = {
  enemies: [enemy],
  waves: [() => ({ duration: 1, box: { left: 0, top: 0, right: 100, bottom: 100 } })],
}

test('同回合可先防御再施法。撤销无副作用，战报重放不会产生负数 TP', () => {
  const b = new Encounter(spec, [hero, hero, hero])
  b.choose(5)
  assert.equal(b.combat.availableTP, 16)
  assert.equal(b.combat.tp, 0)
  assert.equal(b.combat.canPlan(spell), false)
  b.step(0, new Set(), new Set(['back']))
  assert.equal(b.combat.availableTP, 0)
  b.choose(5)
  b.choose(5)
  assert.equal(b.combat.availableTP, 32)
  b.choose(2)
  b.choose(0)
  b.choose(0)
  assert.equal(b.stage, 'log')
  assert.equal(b.combat.tp, 0)
  assert.equal(b.combat.enemies[0].mercy, 40)
  for (const [time, tp] of [
    [0, 0],
    [0.25, 16],
    [0.79, 32],
    [1.6, 0],
  ]) {
    b.elapsed = time
    assert.equal(playback(b).tp, tp)
  }
})

test('先封顶再扣费，撤销不能套取溢出值，延迟收益可按遭遇配置', () => {
  const c = new Combat([hero, hero], [enemy], [], 97)
  c.plan(guard)
  assert.equal(c.availableTP, 100)
  c.undo()
  assert.equal(c.availableTP, 97)
  c.plan(guard)
  c.plan(spell)
  assert.match(c.resolve()[0], /TP \+3$/)
  assert.equal(c.tp, 68)
  assert.equal(c.results[0].gain, 3)
  const old = new Combat([hero, hero], [enemy], [], 22, undefined, { immediateTP: false, defendTP: 14 })
  old.plan(guard)
  assert.equal(old.availableTP, 22)
  assert.equal(old.plan(spell), false)
  old.plan(guard)
  for (const line of old.resolve()) assert.match(line, /TP \+14$/)
  assert.equal(old.tp, 50)
})

test('纯 TP 补给可用于满血成员，预留道具并支持撤销，队员消耗后正常写入战报', () => {
  const c = new Combat([hero, hero], [enemy], [tonic])
  assert.ok(c.plan(drink))
  assert.equal(c.availableItem(0), 0)
  assert.equal(c.availableTP, 32)
  assert.equal(c.plan(drink), false)
  c.undo()
  assert.equal(c.availableTP, 0)
  assert.equal(c.availableItem(0), 1)
  c.plan(drink)
  c.plan(spell)
  const lines = c.resolve()
  assert.match(lines[0], /Ticket.*TP \+32/)
  assert.equal(c.tp, 0)
  assert.equal(c.items[0].count, 0)
  const full = new Combat([hero], [enemy], [tonic], 100)
  assert.equal(full.plan(drink), false)
  const revive = new Combat([hero], [enemy], [{ ...tonic, heal: 2, reviveOnly: true }], 10)
  assert.equal(revive.plan(drink), false)
})

test('受击、攻击、防御奖励按独立配置结算，完全吸收不触发受击收入', () => {
  const c = new Combat([hero, hero], [enemy], [], 0, undefined, { defendTP: 2, attackTP: 24, hitTP: 3 })
  c.plan({ kind: 'attack', target: 0 })
  c.plan(guard)
  c.resolve()
  assert.equal(c.tp, 26)
  c.affect('party', 0, { id: 'shield', name: 'shield', turns: 1, shield: 2 })
  assert.equal(c.hit(0, 2), 0)
  assert.equal(c.tp, 26)
  c.hit(0, 1)
  assert.equal(c.tp, 29)
  const demo = new Game(project).encounter('maestro')
  assert.match(demo.options[5].hint, /8 TP/)
  for (const k of ['defendTP', 'attackTP', 'hitTP'])
    assert.throws(() => new Combat([hero], [enemy], [], 0, undefined, { [k]: 101 }), RangeError)
})

test('地图复活、全队道具和战斗专用道具均按队员条件消耗', () => {
  const g = new Game({
    ...project,
    items: [tonic, { name: '全队复活', count: 1, all: true, reviveOnly: true, heal: 26 }],
  })
  const save = g.save()
  assert.ok(g.restore({ ...save, hp: [60, 0, 0] }))
  assert.ok(!g.use(0, 0))
  assert.equal(g.bag[0].count, 1)
  assert.ok(g.use(1, 0))
  assert.deepEqual(
    g.party.map((h) => h.hp),
    [60, 26, 26],
  )
  assert.equal(g.bag[1].count, 0)
})

test('高 TP 先攻击再扣费时，延后结算的奖励不会把战报推到 100 以上', () => {
  const b = new Encounter({ ...spec, tp: 99, rules: { attackTP: 6 } }, [hero, hero])
  b.choose(0)
  b.choose(0)
  b.choose(2)
  b.choose(0)
  b.choose(0)
  b.step(0.975, new Set(), new Set(['ok']))
  assert.equal(b.stage, 'log')
  for (const [t, tp] of [
    [0, 99],
    [0.3, 100],
    [1, 73],
  ]) {
    b.elapsed = t
    assert.equal(playback(b).tp, tp)
  }
  assert.equal(b.combat.tp, 73)
})
