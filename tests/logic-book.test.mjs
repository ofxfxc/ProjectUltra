import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'
import { newCourse } from '../src/maker/project/movement.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { checks, orders, limits } from '../src/maker/project/logic/model.ts'
import { readRules } from '../src/maker/project/logic/read.ts'
import { RuleBook } from '../src/maker/editor/logic/book.ts'
import { canMake, makeTest, makeOrder } from '../src/maker/editor/logic/choices.ts'

test('事件剪辑按稳定编号移动，连写合并，删除最后一条后仍能撤销', () => {
  const b = new RuleBook()
  assert.ok(!b.rule && !b.canUndo && !b.canRedo)
  assert.ok(!b.add(true) && !b.remove() && !b.edit(() => {}))
  assert.ok(b.add(false, 'D'))
  const id = b.rule.id
  assert.equal(b.rule.actions[0].channel, 'D')
  b.edit((r) => (r.title = 'When'), 'title')
  b.edit((r) => (r.title = 'When the bell rings'), 'title')
  assert.ok(b.undo())
  assert.equal(b.rule.title, '')
  assert.ok(b.undo(true))
  assert.equal(b.rule.title, 'When the bell rings')
  b.add(true)
  assert.notEqual(b.rule.id, id)
  assert.equal(b.rule.title, 'When the bell rings')
  assert.equal(b.index, 1)
  assert.ok(b.move(-1))
  assert.equal(b.index, 0)
  assert.equal(b.rows[1].id, id)
  b.select(1)
  assert.ok(!b.move(1))
  assert.throws(() => b.edit((r) => (r.tests = [])), /tests/)
  assert.ok(b.rule.tests.length)
  assert.ok(b.remove() && b.remove() && !b.rule)
  assert.equal(b.index, 0)
  assert.ok(b.undo())
  assert.ok(b.rule && b.rows.length === 1)
  assert.ok(b.undo())
  assert.equal(b.rule.id, id)
  assert.ok(b.undo(true))
  b.add(false)
  assert.notEqual(b.rule.id, id)
  assert.ok(!b.canRedo)
})

test('切换条件类型保留观察者、目标、否定和阶段，周期会自动补齐', () => {
  const d = fresh()
  delete d.lens
  delete d.map.ground
  assert.equal(canMake(d, 'shot'), false)
  assert.equal(canMake(d, 'focus'), false)
  assert.equal(canMake(d, 'tile'), false)
  d.lens = freshLens()
  d.map.ground = blankGround()
  assert.equal(canMake(d, 'course'), false)
  d.paths = [newCourse([], d.map.spawn)]
  d.map.behavior = 'patrol'
  d.map.guide = true
  const b = new RuleBook()
  b.add(false)
  const a = makeTest(d, 'sight', {
    type: 'distance',
    actor: 'guide',
    other: '$hero',
    radius: 360,
    not: true,
  })
  assert.deepEqual(a, {
    type: 'sight',
    actor: 'guide',
    other: '$hero',
    radius: 360,
    not: true,
    angle: 90,
  })
  for (const kind of checks) {
    assert.ok(canMake(d, kind))
    b.edit((r) => (r.tests[0] = makeTest(d, kind, r.tests[0])))
    assert.equal(b.rule.tests[0].type, kind)
  }
  b.edit((r) => (r.actions[0].phase = 'pulse'))
  assert.equal(b.rule.period, 1000)
  assert.equal(canMake(d, 'equip'), false)
  d.supplies = { items: [{ id: 'tea' }], gear: [{ id: 'gear-3', slot: 'armor' }] }
  for (const kind of orders) {
    assert.ok(canMake(d, kind))
    b.edit((r) => (r.actions[0] = makeOrder(d, kind, r.actions[0])))
    assert.equal(b.rule.actions[0].type, kind)
    assert.equal(b.rule.actions[0].phase, 'pulse')
  }
  assert.deepEqual(readRules(b.rows), b.rows)
  assert.ok(!b.arrange('actions', 0, 0))
  assert.ok(b.append(makeOrder(d, 'call')))
  assert.ok(b.arrange('actions', 0, 1))
  assert.equal(b.rule.actions[0].type, 'call')
  assert.ok(b.arrange('actions', 0, 0))
  for (let i = 1; i < limits.checks; i++) assert.ok(b.append(makeTest(d, 'key')))
  assert.ok(!b.append(makeTest(d, 'area')))
  for (let i = 1; i < limits.orders; i++) assert.ok(b.append(makeOrder(d, 'wire')))
  assert.ok(!b.append(makeOrder(d, 'call')))
  for (let i = 1; i < limits.rules; i++) assert.ok(b.add(true))
  assert.ok(b.full && !b.add(false))
  assert.equal(new Set(b.rows.map((r) => r.id)).size, limits.rules)
})
