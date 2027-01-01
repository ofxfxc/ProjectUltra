/** @file 标记条件从剧情进入战斗，跟随谱面消息，在执行时复查。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { stageSignal } from '../src/maker/project/circuit.ts'
import { wire } from '../src/maker/project/signals.ts'
import { showAct } from '../src/maker/editor/act-sample.ts'
const tr = (s) => ({ 'zh-CN': s, en: s, ja: s })
function sheet() {
  const d = fresh()
  d.tuning = { tp: 18 }
  d.actSet = {
    statuses: [{ id: 1, turns: 2, name: tr('拴紧') }],
    actions: [
      { id: 1, name: tr('问路'), cost: 0, mercy: 10 },
      {
        id: 2,
        name: tr('挂扣'),
        cost: 8,
        mercy: 32,
        tests: [{ key: 'F' }, { key: 'done', off: true }],
        lockedHint: tr('别上扣环'),
      },
      { id: 3, name: tr('借路'), cost: 0, mercy: 30, tests: [{ key: 'safe' }, { key: 'P' }], any: true },
      {
        id: 4,
        name: tr('回针'),
        cost: 0,
        mercy: 20,
        tests: [{ key: 'P' }],
        requires: { status: 1 },
        lockedHint: tr(''),
      },
    ],
  }
  return d
}
test('仅一名敌人且没有战术时也载入故事标记，键可反选，预订后改变会保留 TP', () => {
  const project = makeGame(readDraft(sheet()))
  const g = new Game(project),
    other = new Game(project)
  g.world.record({ set: wire('F') })
  g.world.record({ set: 'safe' })
  const a = g.encounter('dusk'),
    c = a.combat
  assert.ok(c.actOption(0, 1) && !c.actOption(0, 1).locked)
  assert.ok(c.actOption(0, 2))
  assert.ok(c.actOption(0, 3).locked)
  assert.ok(c.plan({ kind: 'act', target: 0, index: 1 }))
  assert.equal(stageSignal(a, 'F', 'off'), false)
  assert.ok(c.plan({ kind: 'defend', target: 0 }))
  c.resolve()
  assert.equal(c.results[0].blocked, 'condition')
  assert.equal(c.enemies[0].mercy, 0)
  assert.equal(c.tp, 34)
  assert.equal(g.world.has(wire('F')), true)
  const b = other.encounter('dusk')
  assert.ok(b.combat.actOption(0, 1).locked)
  assert.equal(b.combat.actOption(0, 2), undefined)
  b.choose(1)
  b.choose(0)
  assert.equal(b.options.find((o) => o.id === 1).hint, '别上扣环')
  assert.ok(!b.options.find((o) => o.id === 2))
  assert.equal(stageSignal(b, 'P', 'on'), true)
  assert.ok(b.combat.actOption(0, 2))
  assert.ok(b.combat.actOption(0, 3).locked)
  a.dispose()
  b.dispose()
  g.dispose()
  other.dispose()
})
test('预览只变更本场条件，回到真实战斗仍按原先入场值', () => {
  const d = readDraft(sheet()),
    g = new Game(makeGame(d))
  for (const [id, index] of [
    [2, 1],
    [3, 2],
    [4, 3],
  ]) {
    const b = g.encounter('dusk')
    showAct(b, d, 'enemy-0', { list: 'actions', id, meet: true })
    assert.equal(b.options[b.cursor].id, index)
    assert.ok(!b.options[b.cursor].disabled)
    assert.ok(!g.world.has(wire('P')))
    assert.ok(!g.world.has(wire('F')))
    b.dispose()
  }
  const a = g.encounter('dusk')
  assert.equal(a.combat.actOption(0, 2), undefined)
  assert.ok(a.combat.actOption(0, 3).locked)
  a.dispose()
  g.dispose()
})
test('同一行动的状态与标记须同时符合。读取拒绝空列表、非法通道与过量标记', () => {
  for (const x of [
    { tests: [] },
    { tests: [{ key: 'Q' }] },
    { tests: [{ key: 'A', off: 1 }] },
    { any: 'true' },
    { tests: Array(9).fill({ key: 'B' }) },
  ]) {
    const d = sheet()
    Object.assign(d.actSet.actions[1], x)
    assert.throws(() => readDraft(d), /actions\.1\.(tests|any)/)
  }
  const d = sheet()
  d.actSet.statuses[0].opening = true
  const g = new Game(makeGame(readDraft(d)))
  const b = g.encounter('dusk')
  assert.ok(b.combat.actOption(0, 3).locked)
  stageSignal(b, 'P', 'on')
  assert.equal(b.combat.actOption(0, 3).locked, false)
  b.dispose()
  g.dispose()
})
