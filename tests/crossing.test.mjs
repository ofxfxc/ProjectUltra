import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter } from '../src/engine/index.ts'

const actor = { name: '影', hp: 60, attack: 15, skills: [] }
const guard = { kind: 'defend', target: 0 }
const shield = { id: 'coat', name: '光', turns: 1, shield: 4 }
const foe = { id: 'owner', name: '灯', hp: 100, acts: [] }
function advance(b, effect) {
  assert.ok(b.plan(guard))
  b.resolve()
  if (effect) b.respond(0, effect)
  b.endWave()
  return b.enemies[0]
}

test('时限按本阶段的回合计算，所有路线都遵守最短回合。时限与两个阈值同时达标保留三个原因', () => {
  const gates = [
    { hp: 80, mercy: 30, rounds: 2, timeout: 2 },
    { hp: 50, mercy: 60, timeout: 3 },
    { hp: 10, mercy: 90 },
  ]
  const b = new Combat([actor], [{ ...foe, gates }])
  const e = advance(b, { damage: 100, mercy: 100 })
  assert.equal(e.stage, 0)
  assert.equal(e.crossing, undefined)
  advance(b)
  const first = e.crossing
  assert.ok(Object.isFrozen(first))
  assert.deepEqual(first, {
    previous: 0,
    phase: 1,
    turns: 2,
    hp: 80,
    mercy: 30,
    byHp: true,
    byMercy: true,
    byTimeout: true,
  })
  assert.equal(e.stageTurns, 0)
  advance(b)
  advance(b)
  assert.equal(e.crossing, first)
  assert.equal(e.stageTurns, 2)
  advance(b)
  assert.deepEqual(e.crossing, {
    previous: 1,
    phase: 2,
    turns: 3,
    hp: 80,
    mercy: 30,
    byHp: false,
    byMercy: false,
    byTimeout: true,
  })
  advance(b, { mercy: 90 })
  assert.equal(e.stage, 3)
  assert.deepEqual(e.crossing, {
    previous: 2,
    phase: 3,
    turns: 1,
    hp: 80,
    mercy: 90,
    byHp: false,
    byMercy: true,
    byTimeout: false,
  })
  assert.equal(first.phase, 1)
})

test('持续伤害触发后先解除再附加。新状态完整持续一波，另一场和输入模板互相隔离', () => {
  const gates = [{ hp: 60, mercy: 50, dispel: 'fire', status: { ...shield } }]
  const setup = { ...foe, gates, openingStatuses: [{ id: 'fire', name: '火', turns: 2, regen: -60 }] }
  const a = new Combat([actor], [setup]),
    b = new Combat([actor], [setup])
  gates[0].status.shield = 10
  const e = advance(a)
  assert.deepEqual(e.crossing, {
    previous: 0,
    phase: 1,
    turns: 1,
    hp: 60,
    mercy: 0,
    byHp: true,
    byMercy: false,
    byTimeout: false,
  })
  assert.deepEqual(e.statuses, [shield])
  assert.deepEqual(
    a.aftermath.map(({ kind }) => kind),
    ['damage', 'phase', 'status'],
  )
  advance(a, { damage: 3 })
  assert.deepEqual(e.statuses, [])
  assert.equal(e.hp, 60)
  assert.deepEqual(advance(b).statuses, [shield])
  assert.equal(gates[0].status.shield, 10)
})

test('只有上场者计时。每个角色收到一次自己的阶段事件和状态更新，可读取刚获得的状态', () => {
  const gates = [{ hp: 90, mercy: 12, timeout: 1, status: shield }]
  const b = new Encounter(
    {
      enemies: [
        { ...foe, gates },
        { ...foe, id: 'other', gates },
        { ...foe, id: 'later', gates, reserve: true },
      ],
      waves: [() => ({ duration: 0.1, box: { left: 0, right: 118, top: 0, bottom: 118 } })],
    },
    [actor],
  )
  const changes = [],
    phases = []
  b.scope.on('battle:status', ({ data }) => changes.push([data.unit, data.id, data.current?.turns]))
  b.scope.on('enemy:phase', ({ data: d, target }) =>
    phases.push([target, d.previous, d.phase, d.crossing?.byTimeout, d.agent.state.statuses[0]?.shield]),
  )
  assert.ok(b.submit(guard))
  const none = new Set(),
    ok = new Set(['ok'])
  for (let i = 0; i < 180 && b.round === 0; i++)
    b.step(1 / 60, none, ['speech', 'log'].includes(b.stage) ? ok : none)
  assert.equal(b.stage, 'command')
  assert.deepEqual(phases, [
    ['owner', 0, 1, true, 4],
    ['other', 0, 1, true, 4],
  ])
  assert.deepEqual(changes, [
    ['owner', 'coat', 1],
    ['other', 'coat', 1],
  ])
  assert.equal(b.combat.enemies[2].stageTurns, 0)
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})

test('非法阶段、时限、状态等创建时拒绝，不推迟到波末', () => {
  for (const entry of [
    null,
    { rounds: 3, timeout: 2 },
    { timeout: 0 },
    { timeout: 1.5 },
    { rounds: null },
    { dispel: 3 },
    { dispel: ' ' },
    { status: { ...shield, turns: 0 } },
    { status: null },
    { name: 12 },
  ]) {
    const gate = entry === null ? null : { hp: 60, mercy: 60, ...entry }
    assert.throws(() => new Combat([actor], [{ ...foe, gates: [gate] }]), RangeError)
  }
})
