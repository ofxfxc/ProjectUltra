import test from 'node:test'
import assert from 'node:assert/strict'
import { Encounter } from '../src/engine/index.ts'

const make = (perform) =>
  new Encounter(
    {
      enemies: [{ name: 'R', hp: 75, acts: [{ name: 'Read', mercy: 0, cost: 15, perform }] }],
      waves: [() => ({ duration: 1, box: { left: 4, right: 100, top: 4, bottom: 100 } })],
      tp: 25,
    },
    Array.from({ length: 2 }, () => ({ hp: 22, attack: 5, name: 'M', skills: [] })),
    [{ name: 'L', heal: 0, tp: 10, count: 1 }],
  )
const act = { kind: 'act', index: 0, target: 0 }
const defend = { kind: 'defend', target: 0 }

test('可把互动返回值带入某条指令，复制数据并支持撤销，后续队员不会误用它', () => {
  const b = make((h, e, ctx) => ({ mercy: ctx.data.notes.length * 20 + ctx.target }))
  assert.equal(b.submit({ ...act, data: { notes: () => {} } }), false)
  const data = { notes: [1, 2, 3] }
  b.submit({ ...act, data })
  b.back()
  assert.equal(b.combat.availableTP, 25)
  data.notes.pop()
  b.submit({ ...act, data })
  data.notes.push(9)
  b.submit(defend)
  assert.equal(b.combat.enemies[0].mercy, 40)
  assert.deepEqual(b.lastPlans[0].command.data, { notes: [1, 2] })
  assert.equal(b.lastPlans[1].command.data, undefined)
})
test('同步错误、异步返回、无效数值均使本轮回滚。不消耗道具与 TP，能够立即选择新指令', () => {
  for (const bad of [
    () => {
      throw Error('fail')
    },
    async () => {
      throw Error('async')
    },
    () => ({ mercy: NaN }),
  ]) {
    const b = make(bad),
      log = []
    b.scope.on('action:reject', (e) => log.push([e.target, e.data.plan.actor]))
    assert.equal(b.submit({ kind: 'item', target: 0, index: 0 }), true)
    assert.equal(b.submit(act), false)
    assert.equal(b.stage, 'command')
    assert.equal(b.combat.actor, 0)
    assert.equal(b.combat.availableTP, 25)
    assert.equal(b.combat.availableItem(0), 1)
    assert.deepEqual(log, [['act', 1]])
    assert.equal(b.events.diagnostics.issues[0].code, 'action')
    assert.equal(b.combat.plans.length, 0)
    assert.match(b.message, /退回/)
    assert.ok(b.submit(defend) && b.submit(defend))
    assert.equal(b.stage, 'log')
  }
})
