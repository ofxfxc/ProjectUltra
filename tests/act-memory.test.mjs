/** @file 行动只通过读取口查询单场战斗的敌方实例记忆。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat } from '../src/engine/index.ts'

const hero = { name: '栎', hp: 60, attack: 25, skills: [] }
const choose = { kind: 'act', index: 0, target: 1 }
function fixture() {
  const listen = {
    name: '倾听',
    mercy: 0,
    cost: 15,
    lockedHint: '等同伴点头',
    when(_, __, ctx) {
      const note = ctx.readMemory('note')
      if (!note) return false
      note.lines.pop()
      assert.equal(ctx.readMemory('note').lines.length, 2)
      assert.equal(ctx.readMemory('note', NaN), undefined)
      assert.equal(ctx.readMemory('note', 9), undefined)
      return ctx.readMemory('ok', 0) === true
    },
    perform(_, __, ctx) {
      return { mercy: ctx.readMemory('note').lines.length * 15 }
    },
  }
  const actor = { name: '剪刀', hp: 120, acts: [listen] }
  return () => new Combat([hero], [actor, actor], [], 25)
}
test('两场共用行动定义，不共用记忆；同名敌人按索引读取，取出的数组不可回写', () => {
  const start = fixture(),
    a = start(),
    b = start()
  a.agents[1].memory.set('note', { lines: ['a', 'b'] })
  a.agents[0].memory.set('ok', true)
  assert.ok(!a.actOption(1, 0).locked)
  assert.ok(a.actOption(0, 0).locked)
  assert.ok(b.actOption(1, 0).locked)
  assert.ok(a.plan(choose))
  a.resolve()
  assert.equal(a.enemies[1].mercy, 30)
  assert.equal(a.tp, 10)
  assert.deepEqual(a.agents[1].memory.get('note'), { lines: ['a', 'b'] })
})
test('同伴在下令后改口，执行时重新检查并保留 TP', () => {
  const a = fixture()()
  a.agents[1].memory.set('note', { lines: ['a', 'b'] })
  a.agents[0].memory.set('ok', true)
  assert.ok(a.plan(choose))
  a.agents[0].memory.set('ok', false)
  a.resolve()
  assert.equal(a.tp, 25)
  assert.equal(a.enemies[1].mercy, 0)
  assert.equal(a.results[0].blocked, 'condition')
})
