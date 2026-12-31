/** @file 相互引用的决策只读取结算后结果。调换显示顺序不改变动作语义。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { enlist } from '../src/maker/casting.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { expandActs } from '../src/maker/project/act-set.ts'
import { ruleUsing, deleteActRow, shiftActRow, insertActRow } from '../src/maker/act-book.ts'
import { nextRule } from '../src/maker/project/tactics.ts'
import { matches, readFact } from '../src/maker/project/reactions.ts'
import { fixCast } from '../src/maker/battle-book.ts'
function author() {
  const d = fresh()
  const a = (d.actSet = expandActs(d))
  a.statuses = [
    {
      id: 7,
      turns: 0,
      opening: true,
      seal: 'spare',
      name: { 'zh-CN': '绳', en: 'Cord', ja: 'ひも' },
      shield: 15,
    },
  ]
  Object.assign(a.actions[0], { fatigue: 2, requires: { status: 7 }, dispel: 7 })
  const other = enlist(d)
  const rule = nextRule([], 0)
  rule.tests = [
    { fact: 'performed', who: 'enemy-0', ref: 1, op: 'eq', value: 1 },
    { fact: 'spoken', who: 'enemy-0', op: 'eq', value: 2 },
    { fact: 'status', who: 'enemy-0', ref: 7, op: 'eq', value: 0 },
    { fact: 'blocked', who: 'enemy-0', op: 'eq', value: 1 },
  ]
  d.foes[0].tactics = { rules: [rule], fallback: 'rest' }
  return { d, other, rule }
}
function play(d) {
  const game = new Game(makeGame(readDraft(d)))
  const b = game.encounter('dusk')
  const c = b.combat
  const ctx = { round: 0, agent: c.agents[1], index: 1, enemy: c.enemies[1], combat: c, live: c.agents }
  const target = c.agents.findIndex((x) => x.id === 'enemy-0')
  function command() {
    const index = c.enemies[target].acts.findIndex((a) => a.id === 'act-1')
    b.submit({ kind: 'act', target, index })
    b.submit({ kind: 'act', target, index })
    b.step(0.01, new Set(), new Set(['ok']))
    assert.equal(b.stage, 'speech')
    return c.agents.find((x) => x.id === 'enemy-1').lastDecision
  }
  return { game, b, c, ctx, command }
}
test('玩家选择两次，只有一次执行，另一名对手可同时看到状态解除、行动失效、所选与生效次数', () => {
  const { d } = author()
  const { game, b, ctx, command } = play(d)
  const read = (fact, ref) => readFact(ctx, fact, 'enemy-0', ref)
  assert.equal(read('status', 7), 1)
  assert.equal(read('shield'), 15)
  assert.equal(read('sealedSpare'), 1)
  assert.equal(read('sealedPacify'), 0)
  const choice = command()
  assert.equal(choice.move, 'rule-1')
  assert.deepEqual(
    choice.choices[0].observations.map(({ id, value, matched }) => [id, value, matched]),
    [
      ['performed', 1, true],
      ['spoken', 2, true],
      ['status', 0, true],
      ['blocked', 1, true],
    ],
  )
  assert.equal(read('fatigue'), 2)
  assert.equal(read('phase'), 1)
  assert.equal(read('shield'), 0)
  assert.equal(read('sealedSpare'), 0)
  assert.equal(read('performed', 2), 0)
  assert.equal(read('status'), 0)
  assert.equal(readFact(ctx, 'performed', 'other-room', 1), undefined)
  assert.equal(readFact(ctx, 'status', 'other-room', 7), undefined)
  assert.deepEqual(b.events.diagnostics.issues, [])
  b.dispose()
  game.dispose()
})
test('改变行动位置或演员的顺序仍按同一个编号响应。删除前能追查到引用者', () => {
  const { d, other } = author()
  assert.deepEqual(ruleUsing(d, 'enemy-0', 'statuses', 7), { key: other, rule: 1 })
  assert.deepEqual(ruleUsing(d, 'enemy-0'), { key: other, rule: 1 })
  assert.equal(deleteActRow(d, 'enemy-0', 'actions', 1), false)
  assert.equal(deleteActRow(d, 'enemy-0', 'statuses', 7), false)
  const copy = insertActRow(d.actSet, 'actions', 1)
  const duplicate = d.actSet.actions.find((a) => a.id === copy)
  duplicate.requires.status = 3
  assert.equal(d.actSet.actions[0].requires.status, 7)
  assert.ok(deleteActRow(d, 'enemy-0', 'actions', copy))
  assert.ok(shiftActRow(d.actSet, 'actions', 1, 1))
  d.order = [other, 'enemy-0']
  const { game, b, command } = play(d)
  assert.equal(command().move, 'rule-1')
  b.dispose()
  game.dispose()
})
test('导入时允许向后引用，拒绝另一角色已有但当前角色缺失的编号', () => {
  const { d, rule } = author()
  const test = rule.tests[0]
  test.who = 'enemy-1'
  assert.throws(() => readDraft(d), /rule-1.tests.0.ref/)
  d.foes[0].actSet = expandActs(d.foes[0])
  assert.doesNotThrow(() => readDraft(d))
  test.fact = 'hurt'
  assert.throws(() => readDraft(d), /ref/)
  test.fact = 'status'
  test.ref = 7
  assert.throws(() => readDraft(d), /ref/)
  test.ref = 0
  assert.throws(() => readDraft(d), /ref/)
  delete test.ref
  assert.doesNotThrow(() => readDraft(d))
})
test('六人场的数值有效，任一条件命中时仍能解释后续条件，但缺席者不能满足零值', () => {
  const { d, rule } = author()
  fixCast(d)
  for (let i = 0; i < 4; i++) assert.ok(enlist(d))
  rule.mode = 'any'
  rule.tests = [
    { fact: 'present', op: 'eq', value: 6 },
    { fact: 'status', who: 'enemy-0', ref: 7, op: 'eq', value: 0 },
  ]
  const { game, b, ctx, command } = play(d)
  const seen = []
  assert.equal(
    matches(rule, ctx, (...args) => seen.push(args)),
    true,
  )
  assert.deepEqual(seen, [
    ['present', 6, true],
    ['status', 1, false],
  ])
  assert.equal(
    matches({ ...rule, tests: [{ fact: 'status', who: 'missing', op: 'eq', value: 0 }] }, ctx),
    false,
  )
  assert.equal(command().move, 'rule-1')
  b.dispose()
  game.dispose()
})
test('没有被引用的状态可删，仍被条件或施加效果引用的状态不可删；行动至少一条', () => {
  const { d } = author()
  delete d.foes[0].tactics
  assert.equal(deleteActRow(d, 'enemy-0', 'statuses', 7), false)
  assert.equal(deleteActRow(d, 'enemy-0', 'actions', 1), true)
  assert.equal(deleteActRow(d, 'enemy-0', 'actions', 2), false)
  assert.equal(deleteActRow(d, 'enemy-0', 'statuses', 7), true)
  for (let i = 1; i <= 8; i++) assert.equal(insertActRow(d.actSet, 'statuses'), i)
  assert.equal(insertActRow(d.actSet, 'statuses'), undefined)
  assert.doesNotThrow(() => readDraft(d))
})

test('可出招、可饶恕、可安眠分别检查当前角色的出手状态、离场条件和封锁', () => {
  const { d, rule } = author()
  rule.tests = [
    { fact: 'spareable', op: 'eq', value: 1, who: 'enemy-0' },
    { fact: 'pacifiable', op: 'eq', value: 1, who: 'enemy-0' },
  ]
  const { game, b, c, ctx } = play(d)
  const read = (fact) => readFact(ctx, fact, 'enemy-0')
  const row = c.enemies[0]
  assert.deepEqual([read('ready'), read('spareable'), read('pacifiable')], [1, 0, 0])
  row.tired = true
  row.mercy = 100
  assert.deepEqual([read('ready'), read('spareable'), read('pacifiable')], [1, 0, 1])
  row.statuses[0].seal = 'pacify'
  row.statuses[0].pause = true
  assert.deepEqual([read('ready'), read('spareable'), read('pacifiable')], [0, 1, 0])
  row.statuses.length = 0
  assert.equal(matches(rule, ctx), true)
  assert.equal(readFact(ctx, 'pacifiable', 'enemy-1'), 0)
  row.spared = true
  row.outcome = 'spared'
  assert.deepEqual([read('ready'), read('spareable'), read('pacifiable')], [0, 0, 0])
  b.dispose()
  game.dispose()
})
