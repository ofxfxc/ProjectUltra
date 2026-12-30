import test from 'node:test'
import assert from 'node:assert/strict'
import { Combat } from '../src/engine/index.ts'
import { options } from '../src/engine/encounter/options.ts'
import { decide, createArena } from '../src/engine/encounter/strategy.ts'
const ally = (id, extra = {}) => ({
  id,
  name: id,
  hp: 28,
  maxHp: 52,
  attack: 19,
  skills: [{ name: 'tea', cost: 0, effect: { all: true, heal: 8 } }],
  ...extra,
})
const foe = (id, extra = {}) => ({
  id,
  name: id,
  hp: 50,
  acts: [
    { name: 'solo', mercy: 12, perform: () => ({ healParty: 10 }) },
    { name: 'duet', mercy: 45, helpers: ['blue'] },
    { name: 'chorus', mercy: 40, helpers: 'all' },
  ],
  ...extra,
})
const combat = () =>
  new Combat(
    [ally('red'), ally('blue'), ally('gold', { reserve: true })],
    [foe('one'), foe('two', { reserve: true })],
    [{ name: 'soup', heal: 34, count: 2 }],
  )
const defend = { kind: 'defend' }
const act = (i) => ({ kind: 'act', target: 0, index: i })

test('后备不参加点名或全体效果，需要特定角色的协作技能会保留禁用状态', () => {
  const b = combat()
  b.affect('party', 1, { id: 'chill', name: 'chill', turns: 2, regen: -5 })
  const blue = b.party[1],
    one = b.agents[0]
  one.memory.set('visits', 4)
  assert.deepEqual(b.deploy({ party: { enter: ['gold'], withdraw: ['blue'] } }).party, {
    entered: [2],
    withdrawn: [1],
    added: [],
  })
  assert.deepEqual(b.fielded, [0, 2])
  assert.deepEqual(b.living, [0, 2])
  assert.equal(b.canPlan(act(1)), false)
  assert.deepEqual(b.assistants(b.enemies[0].acts[2]), [2])
  assert.deepEqual(
    options(b, 'target', 'item', 0, 0).map((o) => o.id),
    [0, 2],
  )
  assert.deepEqual(
    options(b, 'target', 'attack', 0, 0).map((o) => o.id),
    [0],
  )
  assert.equal(b.canPlan({ kind: 'attack', target: 1 }), false)
  assert.equal(b.canPlan({ kind: 'item', index: 0, target: 1 }), false)
  assert.equal(b.canPlan({ kind: 'magic', index: 0, target: 1 }), false)
  assert.equal(b.pressure(1, 8), 0)
  assert.ok(b.plan(act(0)))
  assert.equal(b.actor, 2)
  assert.equal(b.deploy({ enemy: { withdraw: [0], enter: [1] } }), undefined)
  assert.ok(b.plan({ kind: 'magic', target: 0, index: 0 }))
  b.resolve()
  assert.deepEqual(
    b.party.map((h) => h.hp),
    [46, 28, 46],
  )
  assert.equal(b.hit(1, 10), 0)
  assert.equal(b.recover(1, 20), 0)
  assert.equal(b.affect('party', 1, { id: 'a', name: 'a', turns: 4 }), false)
  assert.equal(b.respond(1, { damage: 4 }), false)
  b.endWave()
  assert.equal(blue.statuses[0].turns, 2)
  b.deploy({ party: { enter: ['blue'], withdraw: [0] }, enemy: { enter: ['two'], withdraw: ['one'] } })
  assert.equal(b.actor, 1)
  assert.equal(b.party[1], blue)
  assert.deepEqual(
    options(b, 'target', 'attack', 0, 0).map((o) => o.id),
    [1],
  )
  assert.equal(b.agents[0].active, false)
  assert.deepEqual(
    decide({ waves: [() => ({})] }, b).map((i) => i.source),
    [1],
  )
  b.deploy({ enemy: { enter: [0] } })
  assert.equal(b.agents[0], one)
  assert.equal(one.memory.get('visits'), 4)
  assert.ok(b.plan(defend))
  assert.ok(b.plan(defend))
  b.resolve()
  b.endWave()
  assert.equal(blue.statuses[0].turns, 1)
  assert.equal(blue.hp, 23)
})

test('调入的新敌人、临时成员、重复身份、无效招式与全体离场都在写入前校验', () => {
  const b = combat(),
    join = ally('violet')
  for (const bad of [
    { enemy: { add: [foe('one')] } },
    { party: { withdraw: ['red', 0] } },
    { party: { enter: ['missing'] } },
    { party: { withdraw: ['red', 'blue'] } },
    { enemy: { withdraw: ['one'] } },
    { enemy: { add: [foe('bad', { hp: -2 })] } },
    {
      party: { withdraw: ['red'], add: [join] },
      enemy: { add: [foe('wrong', { moves: [{ id: 'x', cooldown: -1 }] })] },
    },
    { party: { add: [ally('violet'), ally('violet')] } },
    { enemy: { add: [foe(undefined)] } },
    { enemy: { enter: 'one' } },
  ]) {
    assert.throws(() => b.deploy(bad))
    assert.equal(b.party.length, 3)
    assert.equal(b.agents.length, 2)
    assert.equal(b.enemies.length, 2)
    assert.deepEqual(b.fielded, [0, 1])
    assert.equal(b.agents[0].active, true)
  }
  const change = b.deploy({
    party: { add: [join], withdraw: [0] },
    enemy: { add: [foe('third'), foe('fourth', { reserve: true })], withdraw: ['one'] },
  })
  assert.deepEqual(change.enemy, { entered: [2], withdrawn: [0], added: [2, 3] })
  assert.deepEqual(change.party, { entered: [3], withdrawn: [0], added: [3] })
  assert.deepEqual(
    b.agents.map((a) => a.active),
    [false, false, true, false],
  )
  assert.equal(b.agents[2].state, b.enemies[2])
  assert.equal(b.actor, 1)
  join.hp = 10
  assert.equal(b.party[3].hp, 28)
  assert.throws(() => new Combat([ally('a')], [foe('b', { reserve: true })]))
  assert.throws(() => new Combat([ally('a', { reserve: true })], [foe('b')]))
})

test('待机者不改变胜负或全队擦弹增益，战败后不能越过重试规则加人', () => {
  const b = combat()
  b.deploy({ party: { add: [ally('buff', { reserve: true, grazeBonus: { reach: 5 } })] } })
  const cfg = { box: { left: 10, top: 10, right: 200, bottom: 190 }, duration: 1 }
  const a = createArena(cfg, b)
  b.deploy({ party: { enter: ['buff'] } })
  const live = createArena(cfg, b)
  assert.equal(a.graze.scale.reach, 1)
  assert.equal(live.graze.scale.reach, 3)
  assert.ok(a.graze.radius < live.graze.radius)
  b.deploy({ party: { withdraw: ['buff'] } })
  b.plan(defend)
  b.plan(defend)
  b.resolve()
  b.hit(0, 100)
  b.hit(1, 100)
  assert.equal(b.phase, 'lost')
  assert.equal(b.deploy({ party: { enter: ['buff'] } }, 'plan'), undefined)
})

test('最后一个敌人离场，需显式指定接替时点。保留原结局且不能复活已离场的实例', () => {
  const b = combat()
  b.plan(defend)
  b.plan(defend)
  b.resolve()
  assert.ok(b.respond(0, { damage: 60 }))
  b.endWave()
  assert.equal(b.phase, 'won')
  assert.equal(b.deploy({ enemy: { enter: [1] } }), undefined)
  assert.throws(() => b.deploy({ enemy: { enter: [0, 1] } }, 'plan'))
  assert.ok(b.deploy({ enemy: { enter: ['two'] } }, 'plan'))
  assert.equal(b.phase, 'plan')
  assert.equal(b.enemies[0].outcome, 'defeated')
  assert.deepEqual(
    b.agents.map((a) => a.active),
    [false, true],
  )
})
