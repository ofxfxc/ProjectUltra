/** @file 结算批次只改变行动生效的时刻。队员身份、辅助关系、预算和撤销都不能对调。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter, playback } from '../src/engine/index.ts'
const unit = {
  name: 'Lan',
  hp: 60,
  attack: 24,
  skills: [
    { name: 'Hush', cost: 16, effect: { pacify: true } },
    { name: 'Whistle', cost: 16, effect: { mercy: 5 } },
  ],
}
const target = {
  name: 'Keeper',
  hp: 24,
  acts: [
    { name: 'Clap', mercy: 100 },
    { name: 'Quiet', mercy: 0, perform: () => ({ fatigue: 100 }) },
    { name: 'Offer', mercy: 50, cost: 16 },
  ],
}
const act = { kind: 'act', index: 0, target: 0 },
  spare = { kind: 'spare', target: 0 },
  calm = { kind: 'magic', index: 0, target: 0 },
  hit = { kind: 'attack', target: 0 },
  defend = { kind: 'defend', target: 0 }
const rules = { defer: [['spare', 'pacify'], ['attack']] }
const order = (c) => c.results.map((x) => x.plan.actor)

test('先点饶恕也能等同伴的行动，结算报告和退场原因与演出按同一顺序，默认仍先来先做', () => {
  const b = new Encounter({ enemies: [target], waves: [() => ({})], rules }, [unit, unit])
  assert.ok(b.submit(spare))
  assert.ok(b.submit(act))
  assert.equal(b.stage, 'log')
  assert.deepEqual(order(b.combat), [1, 0])
  assert.equal(b.combat.enemies[0].outcome, 'spared')
  b.elapsed = 0
  assert.equal(playback(b).foes[0].mercy, 0)
  b.elapsed = 0.52
  assert.equal(playback(b).foes[0].mercy, 100)
  assert.deepEqual(b.events.diagnostics.issues, [])
  const c = new Combat([unit, unit], [target])
  c.plan(spare)
  c.plan(act)
  c.resolve()
  assert.deepEqual(order(c), [0, 1])
  assert.equal(c.enemies[0].outcome, undefined)
})

test('安抚可以与其它魔法分组。被安抚的敌人离开后不再挨打，也不再花费行动资源', () => {
  const c = new Combat([unit, unit, unit], [target], [], 16, undefined, rules)
  c.plan(hit)
  c.plan(calm)
  c.plan({ ...act, index: 1 })
  assert.deepEqual(
    c.plans.map((p) => p.actor),
    [0, 1, 2],
  )
  assert.deepEqual(
    c.sequence.map((p) => p.actor),
    [2, 1, 0],
  )
  c.resolve()
  assert.deepEqual(order(c), [2, 1])
  assert.equal(c.tp, 0)
  assert.equal(c.enemies[0].outcome, 'pacified')
  const m = new Combat([unit, unit], [target], [], 16, undefined, rules)
  m.plan({ ...calm, index: 1 })
  m.plan(act)
  m.resolve()
  assert.deepEqual(order(m), [0, 1])
})

test('先后点击不改变 TP 上限。撤销按选令顺序，延后的防御不能透支，安抚没成功不扣费', () => {
  const c = new Combat([unit, unit, unit], [target], [], 100, undefined, rules)
  c.plan(calm)
  c.plan(defend)
  assert.equal(c.availableTP, 84)
  assert.ok(c.undo())
  assert.equal(c.plans[0].command.kind, 'magic')
  assert.equal(c.availableTP, 84)
  c.plan(defend)
  c.plan({ ...act, index: 2 })
  assert.equal(c.availableTP, 68)
  c.resolve()
  assert.deepEqual(order(c), [1, 2, 0])
  assert.equal(c.tp, 84)
  const x = new Combat([unit, unit], [target], [], 0, undefined, { defer: [['defend']] })
  x.plan(defend)
  assert.equal(x.availableTP, 16)
  assert.equal(x.plan({ ...act, index: 2 }), false)
  assert.ok(x.plan(act))
  x.resolve()
  assert.equal(x.tp, 16)
})

test('配置会被复制。重复动作、空组和越界的动作名都在开战前报错', () => {
  const defer = [['spare']]
  const c = new Combat([unit, unit], [target], [], 0, undefined, { defer })
  defer[0][0] = 'act'
  c.plan(spare)
  c.plan(act)
  c.resolve()
  assert.equal(c.phase, 'won')
  for (const bad of [
    null,
    [[]],
    [['wrong']],
    [['spare'], ['spare']],
    [['attack', 'attack']],
    { order: 1 },
    'spell',
    [undefined],
  ]) {
    assert.throws(() => new Combat([unit], [target], [], 0, undefined, { defer: bad }), /defer/)
  }
})
