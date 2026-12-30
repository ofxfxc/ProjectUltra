/** @file 多个敌人共享招式表，选择、事件、冷却和次数仍按个体隔离。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter, Dice } from '../src/engine/index.ts'

const hero = { name: 'M', hp: 200, attack: 12, skills: [] }
const idle = new Set()
const safe = () => ({ duration: 0.1, box: { left: 0, right: 100, top: 0, bottom: 100 } })
function setup(moves, count = 1) {
  const enemies = Array.from({ length: count }, (_, i) => ({
    id: 'm' + i,
    name: 'Moth',
    hp: 100,
    acts: [],
    seed: 41,
    moves,
  }))
  return new Encounter({ enemies, waves: [safe, safe, safe], rules: { transition: {} } }, [hero])
}
function defend(b) {
  b.choose(5)
  assert.equal(b.stage, 'log')
  b.step(0, idle, new Set(['ok']))
}
const ready = (b) => b.step(0.12, idle, idle)
const move = (id, wave, params) => ({ id, intent: { wave }, ...params })

test('只在最高有效层抽选。冷却、次数、被跳过的条件与零权重均可解释', () => {
  let read = 0
  const b = setup([
    move('wind', 2, { priority: 3, cooldown: 1, limit: 2 }),
    move('stone', 1, { priority: -1, weight: () => ++read }),
    move('hidden', 0, { priority: 10, when: () => false, weight: () => assert.fail('不应评分') }),
    move('silent', 0, { priority: 20, weight: 0 }),
    move('never', 0, { limit: 0 }),
  ])
  const a = b.combat.agents[0]
  const states = []
  for (const id of ['wind', 'stone', 'wind', 'stone']) {
    defend(b)
    const p = a.lastDecision
    assert.equal(p.move, id)
    assert.equal(p.round, states.length)
    const seed = a.dice.state
    states.push(p.choices.map((c) => c.blocked ?? 'ok'))
    assert.equal(a.lastDecision, p)
    assert.equal(a.dice.state, seed)
    assert.ok(Object.isFrozen(p) && Object.isFrozen(p.choices) && Object.isFrozen(p.choices[0]))
    ready(b)
  }
  assert.equal(a.timesUsed('wind'), 2)
  assert.equal(a.timesUsed('stone'), 2)
  assert.equal(read, 4)
  assert.deepEqual(states, [
    ['ok', 'priority', 'condition', 'weight', 'spent'],
    ['cooldown', 'ok', 'condition', 'weight', 'spent'],
    ['ok', 'priority', 'condition', 'weight', 'spent'],
    ['spent', 'ok', 'condition', 'weight', 'spent'],
  ])
  b.dispose()
})

test('事件可改选或撤销而不重新抽签，取消选招不扣次数，取消最终意图则已经扣除', () => {
  const table = [move('j', 0, { limit: 1 }), move('k', 1, { limit: 1 })]
  const b = setup(table, 4)
  const [a, c, d, e] = b.combat.agents
  b.events.on(
    'enemy:select',
    (ev) => {
      const { proposal } = ev.data
      ev.data.move = proposal.rolled === 'j' ? 'k' : 'j'
    },
    { target: 'm1' },
  )
  b.events.on('enemy:select', (ev) => ev.cancel(), { target: 'm2' })
  b.events.on('enemy:intent', (ev) => ev.cancel(), { target: 'm3' })
  defend(b)
  assert.equal(a.lastDecision.rolled, c.lastDecision.rolled)
  assert.notEqual(a.lastMove, c.lastMove)
  assert.equal(d.lastDecision.move, undefined)
  assert.equal(d.lastMove, undefined)
  assert.equal(d.timesUsed(a.lastMove), 0)
  assert.equal(e.timesUsed(a.lastMove), 1)
  assert.deepEqual(
    b.intents.map((i) => i.source),
    [0, 1],
  )
  assert.equal(new Set(b.combat.agents.map((a) => a.dice.state)).size, 1)
  const rng = new Dice(41)
  rng.roll()
  assert.equal(a.dice.state, rng.state)
  assert.equal(b.events.diagnostics.issues.length, 0)
  b.dispose()
})

test('非法重定向记录责任实例并回退原抽选，同级没有可选项时不消耗随机流', () => {
  const b = setup([move('pearl', 1, { limit: 1 }), move('foam', 0, { weight: 0 })])
  const a = b.combat.agents[0]
  b.events.on(
    'enemy:select',
    ({ data }) => {
      data.move = 'foam'
    },
    { once: true },
  )
  defend(b)
  assert.equal(a.lastMove, 'pearl')
  assert.equal(b.intents[0].wave, 1)
  const issue = b.events.diagnostics.issues[0]
  assert.equal(issue.code, 'move-override')
  assert.equal(issue.owner, 'm0')
  const seed = a.dice.state
  ready(b)
  defend(b)
  assert.equal(a.lastDecision.move, undefined)
  assert.equal(a.dice.state, seed)
  assert.equal(a.timesUsed('foam'), 0)
  b.dispose()
})

test('未产出意图和异步回调均不消耗次数，回调失败后可以重新选招', () => {
  const b = setup(
    [
      {
        id: 'maybe',
        limit: 1,
        intent: ({ round }) =>
          round === 0 ? Promise.reject(Error('async')) : round === 1 ? undefined : { wave: 0 },
      },
    ],
    2,
  )
  const a = b.combat.agents[0]
  const ctx = { agent: a, combat: b.combat, enemy: a.state, index: 0, live: b.combat.agents, round: 0 }
  assert.throws(() => a.choose(ctx), /同步/)
  assert.equal(a.timesUsed('maybe'), 0)
  assert.equal(a.choose({ ...ctx, round: 1 }), undefined)
  assert.equal(a.timesUsed('maybe'), 0)
  assert.deepEqual(a.choose({ ...ctx, round: 2 }), { wave: 0 })
  assert.equal(a.timesUsed('maybe'), 1)
  assert.equal(a.cooldown('maybe'), 1)
  b.dispose()
})

test('拒绝无法比较的优先级和非整数、负数次数', () => {
  for (const bad of [{ priority: NaN }, { priority: Infinity }, { limit: 0.25 }, { limit: -3 }])
    assert.throws(
      () => new Combat([hero], [{ name: 'X', hp: 40, acts: [], moves: [move('x', 0, bad)] }]),
      RangeError,
    )
})

test('确认行动只公布实际采用的来源、目标与招式，过滤拦截、编队替换和非法意图', () => {
  const b = setup([move('rain', 0)], 4)
  const calls = []
  b.events.on('enemy:intent', (e) => e.cancel(), { target: 'm1' })
  b.events.on('team:intents', (e) => {
    const [a, , c] = e.data.intents
    e.data.intents = [
      { ...a, wave: safe, target: 'all' },
      { ...c, wave: 30 },
      { source: 2, lines: [{ text: 'Bye.' }] },
    ]
  })
  b.events.on('team:ready', (e) => {
    calls.push(e.data)
    assert.equal(e.target, b.id)
    assert.ok(Object.isFrozen(e.data.accepted))
    assert.ok(e.data.accepted.every(Object.isFrozen))
  })
  defend(b)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].battle, b)
  assert.equal(calls[0].round, 0)
  assert.deepEqual(calls[0].accepted, [
    { source: 0, move: 'rain', target: 'all', wave: 'custom' },
    { source: 2, move: undefined, target: undefined, wave: undefined },
  ])
  assert.equal(b.intents[0].wave, safe)
  assert.equal(b.events.diagnostics.issues.length, 1)
  assert.equal(b.events.diagnostics.issues[0].code, 'intent')
  b.dispose()
})

test('取消整队行动仍有空快照，消费招式与实际出手可以分别结算', () => {
  const b = setup([move('rain', 0)])
  const list = []
  b.events.on('team:intents', (e) => e.cancel())
  b.events.on('team:ready', ({ data }) => list.push(data.accepted))
  defend(b)
  assert.equal(b.combat.agents[0].timesUsed('rain'), 1)
  assert.deepEqual(list, [[]])
  b.dispose()
})
