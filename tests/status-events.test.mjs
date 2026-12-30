import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Encounter, targetReadout, statusReadout } from '../src/engine/index.ts'
const ice = { id: 'shell', name: '冰衣', shield: 2, turns: 3 }
const cold = { id: 'cold', name: '发冷', attack: -1, turns: 2, harmful: true }
const none = new Set()
function scene() {
  const b = new Encounter(
    {
      enemies: ['a', 'b'].map((id) => ({ id, name: '双子', hp: 120, acts: [] })),
      waves: [() => ({ duration: 0.1, box: { left: 0, right: 118, top: 0, bottom: 118 } })],
    },
    [{ id: 'pilot', name: '星', hp: 70, attack: 18, skills: [] }],
  )
  const step = (dt = 1 / 60, key = false) => b.step(dt, none, key ? new Set(['ok']) : none)
  const log = [],
    focus = []
  b.scope.on('battle:status', (e) => {
    log.push(e.data)
    assert.equal(e.target, e.data.id)
  })
  b.scope.on('menu:target', (e) => focus.push(e.data.current))
  return { b, log, focus, step }
}

test('不移光标也能收到效果变化。选中与未选中的同名单位按实例区分，护盾耗尽有独立通知', () => {
  const { b, log, focus, step } = scene()
  b.choose(0)
  assert.equal(focus.length, 1)
  b.combat.affect('enemy', 0, ice)
  b.combat.affect('enemy', 1, ice)
  b.combat.affect('party', 0, cold)
  assert.ok(!log.length)
  step()
  assert.deepEqual(
    log.map((v) => [v.kind, v.unit, v.id]),
    [
      ['add', 'pilot', 'cold'],
      ['add', 'a', 'shell'],
      ['add', 'b', 'shell'],
    ],
  )
  const statuses = focus[1].statuses
  assert.equal(statuses[0].shield, 2)
  assert.ok(Object.isFrozen(statuses) && Object.isFrozen(statuses[0]))
  assert.throws(() => {
    log[1].current.shield = 500
  })
  assert.equal(b.combat.enemies[0].statuses[0].shield, 2)
  for (let i = 0; i < 8; i++) {
    assert.deepEqual(targetReadout(b).statuses, [ice])
    assert.deepEqual(statusReadout(b, 'party', 0), [cold])
    step()
  }
  b.combat.affect('enemy', 1, { ...ice, turns: 2 })
  step()
  assert.equal(log.length, 4)
  assert.equal(log[3].kind, 'update')
  assert.equal(log[3].previous.turns, 3)
  assert.equal(log[3].current.turns, 2)
  assert.equal(focus.length, 2)
  b.combat.affect('enemy', 0, { ...ice, shield: 1 })
  step()
  assert.equal(focus[2].statuses[0].shield, 1)
  assert.equal(statuses[0].shield, 2)
  b.choose(0)
  step(b.timing.next.at, true)
  assert.equal(log.at(-1).kind, 'remove')
  assert.equal(log.at(-1).previous.shield, 1)
  assert.equal(log.at(-1).unit, 'a')
  assert.deepEqual(statusReadout(b, 'enemy', 0), [])
  assert.deepEqual(statusReadout(b, 'party', 47), [])
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
})

test('同一提交中的多次刷新只产生净变化。战斗结束释放订阅，中途卸载不再发送第二条', () => {
  const { b, log, step } = scene()
  b.combat.affect('enemy', 0, cold)
  b.combat.affect('enemy', 0, { ...cold, turns: 1 })
  step()
  assert.equal(log.length, 1)
  assert.equal(log[0].current.turns, 1)
  b.combat.affect('enemy', 0, { ...cold, turns: 1 })
  step()
  assert.equal(log.length, 1)
  b.events.on('battle:status', () => b.dispose())
  b.combat.affect('enemy', 0, ice)
  b.combat.affect('enemy', 1, ice)
  step()
  assert.equal(log.length, 2)
  assert.ok(b.scope.disposed)
})

test('一回合后倒计时和自然失效逐单位发出，晚订阅不会重放', () => {
  const { b, step } = scene()
  for (let i = 0; i < 2; i++) b.combat.affect('enemy', i, { ...ice, turns: 1 + i })
  step()
  const log = []
  b.scope.on('battle:status', ({ data: d }) => log.push([d.unit, d.kind, d.current?.turns]))
  step()
  assert.deepEqual(log, [])
  b.submit({ kind: 'defend', target: 0 })
  for (let n = 0; n < 200 && b.round === 0; n++) step(1 / 60, b.stage === 'speech' || b.stage === 'log')
  assert.deepEqual(log, [
    ['a', 'remove', undefined],
    ['b', 'update', 1],
  ])
  b.dispose()
})
