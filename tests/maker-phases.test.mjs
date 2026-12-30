/** @file 独立角色的阶段转换、编辑、试战与选招。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, targetReadout } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { enlist } from '../src/maker/casting.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { expandActs } from '../src/maker/project/act-set.ts'
import { deleteActRow } from '../src/maker/act-book.ts'
import { canInsertGate, insertGate, deleteGate, gateRange } from '../src/maker/phase-book.ts'
import { maxGates, gateUsing } from '../src/maker/project/phases.ts'
import { nextRule } from '../src/maker/project/tactics.ts'
import { readFact } from '../src/maker/project/reactions.ts'
import { LookSample } from '../src/maker/editor/sample.ts'

function project() {
  const d = fresh()
  d.hp = 120
  d.actSet = expandActs(d)
  d.actSet.statuses = [
    {
      id: 6,
      name: { 'zh-CN': '背光', en: 'Backlight', ja: '逆光' },
      turns: 0,
      opening: true,
      seal: 'spare',
    },
    { id: 3, name: { 'zh-CN': '夜幕', en: 'Dusk', ja: '夕暮れ' }, turns: 2, shield: 8 },
  ]
  d.gates = [
    { hp: 80, mercy: 35, rounds: 2, timeout: 3, dispel: 6, apply: 3 },
    { hp: 45, mercy: 65, rounds: 1 },
  ]
  return d
}
test('相邻门槛限制编辑范围，插入不会改变后续状态绑定，末项删除后恢复原稿形态', () => {
  const d = project()
  assert.deepEqual(gateRange(d, 0), { hp: [46, 119], mercy: [1, 64] })
  assert.deepEqual(gateRange(d, 0, true), { hp: [81, 119], mercy: [1, 34] })
  assert.equal(canInsertGate(d, -1), false)
  assert.equal(canInsertGate(d, 3), false)
  assert.equal(insertGate(d, 0), true)
  assert.equal(d.gates[1].apply, 3)
  assert.ok(deleteGate(d, 0))
  assert.equal(insertGate(d, 1), true)
  assert.equal(d.gates[1].hp, 63)
  assert.equal(d.gates[1].mercy, 50)
  assert.equal(readDraft(d).gates.length, 3)
  while (d.gates) assert.ok(deleteGate(d, 0))
  assert.equal(Object.hasOwn(readDraft(d), 'gates'), false)
  assert.equal(deleteGate(d, 0), false)
})

test('最小到最大生命都可插到上限，在无间隔处拒绝插入', () => {
  for (const hp of [30, 31, 100, 299, 300]) {
    const d = fresh()
    d.hp = hp
    for (let n = 0; n < maxGates; n++) {
      const i = Array.from({ length: n + 1 }, (_, i) => i).find((i) => canInsertGate(d, i))
      assert.ok(insertGate(d, i))
      assert.deepEqual(readDraft(d).gates, d.gates)
    }
    for (let i = 0; i <= maxGates; i++) assert.ok(!insertGate(d, i))
  }
  const d = project()
  d.gates[0].hp = d.hp - 1
  assert.equal(insertGate(d, 0), false)
  d.gates[1].mercy = 99
  assert.equal(insertGate(d, 2), false)
})

test('读取时拒绝失序、错误时限、悬空引用和超长列表。删除状态前找回引用位置', () => {
  for (const [i, change] of [
    [0, { hp: 120 }],
    [0, { mercy: 0 }],
    [1, { hp: 80 }],
    [1, { mercy: 35 }],
    [0, { rounds: 4 }],
    [0, { timeout: 0 }],
    [0, { timeout: 100 }],
    [0, { dispel: 2 }],
    [1, { apply: 4 }],
  ]) {
    const d = project()
    Object.assign(d.gates[i], change)
    assert.throws(() => readDraft(d), /enemy-0\.gates\./)
  }
  const d = project()
  const copy = enlist(d, 'enemy-0')
  assert.equal(gateUsing(d, 3), 0)
  assert.equal(gateUsing(d, 6), 0)
  assert.equal(deleteActRow(d, copy, 'statuses', 3), false)
  assert.equal(deleteActRow(d, 'enemy-0', 'statuses', 6), false)
  d.foes[0].gates[0].apply = 6
  assert.equal(d.gates[0].apply, 3)
  assert.ok(deleteActRow(d, copy, 'statuses', 3))
  assert.deepEqual(readDraft(d).foes[0].gates, d.foes[0].gates)
  for (const invalid of [[], [null], Array(9).fill(d.gates[0])]) {
    d.gates = invalid
    assert.throws(() => readDraft(d), /gates/)
  }
})

test('同伴按对方上一次过关原因和阶段内回合数切换选招，换位后仍读取正确对象', () => {
  const d = project()
  const who = enlist(d)
  const rule = nextRule([], 0)
  rule.tests = ['phase', 'phaseTurn', 'byMercy', 'byHp'].map((fact, i) => ({
    fact,
    value: [2, 1, 1, 0][i],
    op: 'eq',
    who: 'enemy-0',
  }))
  d.foes[0].tactics = { rules: [rule], fallback: 'rest' }
  d.order = [who, 'enemy-0']
  const game = new Game(makeGame(readDraft(d))),
    b = game.encounter('dusk'),
    c = b.combat
  const ctx = { agent: c.agents[0], index: 0, enemy: c.enemies[0], combat: c, live: c.agents, round: 0 }
  const read = (k) => readFact(ctx, k, 'enemy-0')
  const guard = { kind: 'defend', target: 0 }
  for (let i = 0; i < 2; i++) {
    assert.equal(read('phase'), 1)
    assert.equal(read('phaseTurn'), i + 1)
    c.plan(guard)
    c.plan(guard)
    c.resolve()
    c.respond(1, { mercy: 90 })
    c.endWave()
  }
  assert.equal(read('phase'), 2)
  assert.equal(read('phaseTurn'), 1)
  assert.equal(read('byTimeout'), 0)
  assert.equal(read('byMercy'), 1)
  assert.deepEqual(
    c.enemies[1].statuses.map((x) => x.id),
    ['state-3'],
  )
  assert.equal(c.enemies[1].statuses[0].turns, 2)
  assert.ok(b.submit(guard))
  assert.ok(b.submit(guard))
  b.step(0.01, new Set(), new Set(['ok']))
  assert.equal(c.agents[0].lastDecision.move, 'rule-1')
  assert.deepEqual(b.events.diagnostics.issues, [])
  game.dispose()
})

test('选敌取景严格停在指定阶段，短状态按最少回合倒计时。未上场同伴的时限也不会自动消耗', () => {
  const d = project(),
    who = enlist(d, 'enemy-0')
  d.gates[0].rounds = 1
  d.gates[0].timeout = 1
  const sample = new LookSample(),
    before = structuredClone(d)
  sample.part = 'target'
  sample.who = who
  sample.at.target = 99
  sample.remaining = 2
  sample.tired = true
  for (const [stage, hp, mercy, tired, turns] of [
    [0, 80, 35, false, 1],
    [1, 45, 65, false, 2],
    [2, 2, 99, true, 1],
    [0, 80, 35, false, 1],
  ]) {
    sample.phase = stage
    sample.inspect(d, (b) => {
      const t = targetReadout(b)
      assert.equal(b.round, 0)
      assert.equal(b.combat.enemies[0].stage, 0)
      assert.equal(b.combat.enemies[1].stage, stage)
      assert.deepEqual([t.hp, t.mercy, t.tired], [hp, mercy, tired])
      assert.equal(t.statuses[0].turns, turns)
      assert.equal(t.statuses[0].id, who + '-state-' + (stage === 0 ? 6 : 3))
    })
  }
  assert.deepEqual(before, d)
})
