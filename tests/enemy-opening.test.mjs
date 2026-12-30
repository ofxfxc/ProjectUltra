import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, Encounter, targetReadout } from '../src/engine/index.ts'
const hero = { name: 'X', hp: 50, attack: 10, skills: [] }
const gates = [
  { hp: 80, mercy: 20, rounds: 3, status: { id: 'glow', name: '发光', turns: 3 } },
  { hp: 30, mercy: 70, timeout: 4 },
]
const foe = { name: '塔', hp: 100, acts: [], gates }
const make = (opening) => new Combat([hero], [{ ...foe, opening }])

test('从指定阶段继续不补发过去的转场、不补状态，保留回合和疲劳，到时只发一次', () => {
  const opening = { stage: 1, stageTurns: 3, hp: 45, mercy: 40, fatigue: 100 }
  const c = make(opening),
    e = c.enemies[0]
  assert.equal(e.hp, 45)
  assert.equal(e.maxHp, 100)
  assert.equal(e.mercy, 40)
  assert.equal(e.tired, false)
  assert.equal(e.crossing, undefined)
  assert.deepEqual(e.statuses, [])
  assert.equal(c.round, 0)
  opening.hp = 32
  assert.equal(e.opening.hp, 45)
  assert.ok(c.plan({ kind: 'defend', target: 0 }))
  c.resolve()
  c.endWave()
  assert.equal(e.stage, 2)
  assert.equal(e.tired, true)
  assert.equal(e.crossing.byTimeout, true)
  assert.equal(e.crossing.turns, 4)
  assert.deepEqual(
    c.aftermath.map((x) => x.kind),
    ['phase', 'tired'],
  )
})

test('末段起步自动辨认疲惫和饶恕，选敌读数正确，候场和增援复用初始化', () => {
  const opening = { stage: 2, hp: 1, mercy: 100 }
  const b = new Encounter(
    {
      enemies: [{ ...foe, opening }],
      waves: [() => ({ duration: 1, box: { left: 0, right: 100, top: 0, bottom: 100 } })],
    },
    [hero],
  )
  b.choose(0)
  const t = targetReadout(b)
  assert.equal(t.hp, 1)
  assert.equal(t.maxHp, 100)
  assert.equal(t.mercy, 100)
  assert.equal(t.tired, true)
  assert.equal(t.hpFloor, undefined)
  assert.equal(b.round, 0)
  b.dispose()
  const c = make({ stage: 2, hp: 50 })
  const add = { ...foe, id: 'tower-later', reserve: true, opening }
  c.deploy({ enemy: { add: [add] } })
  assert.equal(c.enemies[1].stage, 2)
  assert.equal(c.enemies[1].tired, true)
})

test('拒绝跳过时限、越过本段门槛、不存在的阶段和非法进度', () => {
  for (const o of [
    null,
    0,
    [],
    { hp: 100.1 },
    { stage: -1 },
    { stage: 3 },
    { stage: 1, stageTurns: 4 },
    { hp: 79 },
    { mercy: 21 },
    { fatigue: 101 },
    { fatigue: 1.5 },
    { stage: 2, hp: 0 },
    { stageTurns: null },
  ])
    assert.throws(() => make(o), RangeError)
  assert.equal(make({ hp: 80, mercy: 20 }).enemies[0].stage, 0)
  assert.equal(make({ stage: 2, fatigue: 100 }).enemies[0].tired, true)
})
