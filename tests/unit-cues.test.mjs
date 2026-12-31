import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, playback } from '../src/engine/index.ts'
import { watchUnitCues } from '../src/player/index.ts'

const ward = (shield) => ({ id: 'silk', name: '纱', turns: 2, shield })
const skills = [
  { name: '织', cost: 0, effect: { ally: true, status: ward(12) } },
  { name: '拆', cost: 0, effect: { dispel: 'silk', heal: 1 } },
  { name: '解冻', cost: 0, effect: { heal: 9, status: ward(2) } },
  { name: '脉冲', cost: 0, effect: { all: true, damage: 11 } },
]
const make = (members = 2, last = false) => {
  const b = new Encounter(
    {
      enemies: ['a', 'b'].map((id) => ({
        id,
        name: '客人',
        hp: 50,
        acts: [{ name: '合唱', mercy: 30, helpers: 'all' }],
      })),
      strategy: () => ({ target: 'all', wave: 0 }),
      waves: [() => ({ duration: 1, box: { left: 40, right: 185, top: 40, bottom: 180 } })],
    },
    Array.from({ length: members }, (_, i) => ({
      id: 'p' + i,
      name: '职员',
      attack: 12,
      hp: i === 0 ? 29 : last && i === members - 1 ? 0 : 30,
      maxHp: 30,
      skills,
    })),
  )
  const log = [],
    records = []
  const stop = watchUnitCues(b, (cue) => {
    records.push(cue)
    log.push([cue.side, cue.kind, ...cue.indices].join('/'))
  })
  const step = (dt = 0, skip = false) => b.step(dt, new Set(), new Set(skip ? ['ok'] : []))
  const cast = (index, target = 0) => assert.ok(b.submit({ kind: 'magic', target, index }))
  return { b, log, records, stop, step, cast }
}
test('同一回合换盾、解盾和治疗只跟随每个命中。跳过、试算和重画不补发，卸载后保持静默', () => {
  const { b, step, log, records, cast, stop } = make()
  cast(0)
  cast(1)
  assert.deepEqual(log, ['party/perform/0'])
  for (let i = 0; i < 4; i++) playback(b)
  step(0.22)
  assert.deepEqual(log, ['party/perform/0'])
  step(0.52)
  assert.deepEqual(log, [
    'party/perform/0',
    'party/ward/0',
    'party/perform/1',
    'party/break/0',
    'party/heal/0',
  ])
  assert.ok(records.every((x) => Object.isFrozen(x) && Object.isFrozen(x.indices) && x.action))
  stop()
  step(0, true)
  assert.equal(log.length, 5)
  const other = make()
  other.cast(0)
  other.cast(1)
  other.step(0, true)
  assert.equal(other.log.filter((x) => x.includes('ward') || x.includes('heal')).length, 0)
})
test('协作者与发起者各自起手，指向全部的多份意图只通知每个被瞄准者一次', () => {
  const { b, step, log } = make(3)
  assert.ok(b.submit({ kind: 'act', target: 0, index: 0 }))
  assert.deepEqual(log, ['party/perform/0', 'party/assist/1/2'])
  step(0, true)
  assert.deepEqual(log.slice(-2), ['enemy/cast/0/1', 'party/marked/0/1/2'])
})
test('同时命中两个敌人合并为一组，死亡者的起身与加盾明确指向原本人', () => {
  const first = make(1)
  first.cast(3)
  first.step(0.35)
  assert.deepEqual(first.log, ['party/perform/0', 'enemy/wound/0/1'])
  const second = make(2, true)
  second.cast(2, 1)
  second.step(0.3)
  assert.deepEqual(second.log, ['party/perform/0', 'party/ward/1', 'party/rise/1'])
})
test('选令中改盾与扣血不等待行动，移除监听器不影响原有事件', () => {
  const { b, step, log, records } = make()
  b.combat.affect('party', 1, ward(8))
  step()
  b.combat.pressure(1, 12)
  step()
  assert.deepEqual(log, ['party/ward/1', 'party/break/1', 'party/wound/1'])
  assert.ok(records.every((x) => x.vitals))
  assert.deepEqual(b.events.diagnostics.issues, [])
})
