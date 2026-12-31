import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, playback, vitalsReadout } from '../src/engine/index.ts'
const hero = (id) => ({ id, name: '船员', hp: 60, attack: 36, skills: [] })
const foe = (id, hp = 90) => ({ id, name: '旅客', hp, acts: [{ name: '问好', mercy: 75 }] })
const shield = (id, shield) => ({ name: '纸甲', id, turns: 2, shield })
const empty = new Set()
function scene(hp = 90) {
  const log = []
  const b = new Encounter(
    {
      enemies: [foe('east', hp), foe('west')],
      waves: [() => ({ duration: 1, box: { left: 60, right: 210, top: 60, bottom: 230 } })],
      setup(b) {
        b.scope.on('battle:vitals', (e) => log.push([e.target, e.data]))
      },
    },
    [hero('lead'), { ...hero('extra'), reserve: true }],
  )
  const step = (dt = 0, ...keys) => b.step(dt, empty, new Set(keys))
  return { b, log, step }
}
test('开场只建基线。未选中的同名目标也独立报告护盾总和，试算、读取、时长变化和重画不会发事件', () => {
  const { b, log, step } = scene()
  assert.deepEqual(log, [])
  for (const n of [-1, 1.1, NaN, 22]) assert.equal(vitalsReadout(b, 'party', n), undefined)
  assert.equal(vitalsReadout(b, 'party', 1).present, false)
  b.choose(0)
  b.combat.affect('enemy', 1, shield('paper', 12))
  b.combat.affect('enemy', 1, shield('silk', 7))
  assert.equal(vitalsReadout(b, 'enemy', 1).shield, 19)
  assert.deepEqual(log, [])
  step()
  assert.equal(log.length, 1)
  const [id, d] = log[0]
  assert.equal(id, 'west')
  assert.equal(d.previous.shield, 0)
  assert.equal(d.current.shield, 19)
  assert.equal(d.current.index, 1)
  assert.ok(Object.isFrozen(d) && Object.isFrozen(d.previous) && Object.isFrozen(d.current))
  assert.throws(() => {
    d.current.hp = 1
  })
  b.combat.affect('enemy', 1, { ...shield('silk', 7), turns: 3 })
  for (let i = 0; i < 4; i++) {
    b.previewTarget()
    playback(b)
    step(1 / 60)
  }
  assert.equal(log.length, 1)
  b.combat.dispel('enemy', 1, 'paper')
  step()
  assert.deepEqual(log[1][1].previous, d.current)
  assert.equal(log[1][1].current.shield, 7)
})
test('行动命中前先报告实际血量与离场。跳过演出不会再次扣血', () => {
  const { b, log, step } = scene(8)
  b.choose(0)
  b.choose(0)
  step(b.timing.next.at, 'ok')
  assert.equal(b.stage, 'log')
  assert.equal(log.length, 1)
  assert.equal(log[0][0], 'east')
  const { previous, current } = log[0][1]
  assert.equal(previous.present, true)
  assert.equal(current.present, false)
  assert.equal(current.outcome, 'defeated')
  assert.equal(current.hp, 0)
  assert.equal(playback(b).foes[0].hp, 8)
  step(0, 'ok')
  step()
  assert.equal(log.length, 1)
})
test('初次追加与换阵按原阵列顺序报告，被撤下者保留身份和旧读数', () => {
  const { b, log, step } = scene()
  b.lineup.request({ party: { enter: ['extra'] }, enemy: { withdraw: ['west'], add: [foe('south')] } })
  step()
  assert.deepEqual(
    log.map(([id, d]) => [id, d.previous?.present, d.current.present]),
    [
      ['extra', false, true],
      ['west', true, false],
      ['south', undefined, true],
    ],
  )
  assert.equal(log[0][1].current.down, 0)
  assert.equal(log[2][1].current.index, 2)
})
test('先收齐差值。回调重入的修改留到下一步，注销时停止分发', () => {
  const { b, step, log } = scene()
  b.scope.on('battle:vitals', (e) => {
    if (e.target !== 'lead') return
    b.combat.dispel('enemy', 1, 'veil')
    b.adjustTP(1)
  })
  b.combat.affect('party', 0, shield('hat', 2))
  b.combat.affect('enemy', 1, shield('veil', 8))
  step()
  assert.deepEqual(
    log.map(([id, d]) => [id, d.current.shield]),
    [
      ['lead', 2],
      ['west', 8],
    ],
  )
  step()
  assert.equal(log[2][1].current.shield, 0)
  b.scope.on('battle:vitals', () => b.dispose())
  b.combat.affect('enemy', 0, shield('hat', 4))
  b.combat.affect('enemy', 1, shield('hat', 6))
  step()
  assert.equal(log.length, 4)
  assert.equal(log.at(-1)[0], 'east')
})
