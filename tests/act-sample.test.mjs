/** @file 静帧使用一次性的试战，所有被展示的菜单均来自和成品相同的入口。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, targetReadout, tensionReadout } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { enlist } from '../src/maker/casting.ts'
import { fixCast, assignRole } from '../src/maker/battle-book.ts'
import { expandActs } from '../src/maker/project/act-set.ts'
import { castSample, showAct } from '../src/maker/editor/act-sample.ts'
import { makeGame } from '../src/maker/project/game.ts'
function scene() {
  const d = fresh()
  d.actSet = expandActs(d)
  d.actSet.statuses.push({
    id: 1,
    name: { 'zh-CN': '回音', ja: '残響', en: 'Echo' },
    turns: 0,
    seal: 'peace',
  })
  d.actSet.actions[1].requires = { status: 1 }
  d.actSet.actions[1].actor = 'partner'
  d.tuning = { tp: 5, defendTP: 13 }
  return d
}
function render(d, key, focus, draw) {
  const before = structuredClone(d)
  const draft = castSample(d, 'dusk', key)
  const g = new Game(makeGame(draft))
  const b = g.encounter('dusk')
  showAct(b, draft, key, focus)
  draw(b)
  b.dispose()
  const replay = g.encounter('dusk')
  assert.ok(replay.combat.enemies.every((e) => !e.statuses.length))
  assert.equal(replay.combat.tp, 5)
  assert.equal(replay.combat.plans.length, 0)
  replay.dispose()
  g.dispose()
  assert.deepEqual(d, before)
}
test('条件临时满足后选中第二人的行动，第一人防御带来的 TP 可预览，既有开始状态不变', () => {
  const d = scene(),
    key = 'enemy-0'
  const focus = { list: 'actions', id: 2, meet: true }
  render(d, key, focus, (b) => {
    assert.equal(b.stage, 'detail')
    assert.equal(b.options[b.cursor].id, 1)
    assert.equal(b.combat.actor, 1)
    assert.equal(tensionReadout(b).available, 18)
    assert.equal(tensionReadout(b).cost, 16)
    assert.equal(b.options[b.cursor].disabled, false)
  })
  render(d, key, { ...focus, meet: false }, (b) => {
    assert.equal(b.stage, 'detail')
    assert.deepEqual(
      b.options.map((a) => a.id),
      [0],
    )
  })
})
test('未出场的角色只在取景时临时替换名单。状态预览不需要先给对手勾选开场', () => {
  const d = scene()
  fixCast(d)
  const id = enlist(d, 'enemy-0')
  assert.ok(assignRole(d, 'dusk', id, false))
  assert.equal(castSample(d, 'dusk', 'enemy-0'), d)
  assert.equal(castSample(d, 'dusk', 'missing'), d)
  render(d, id, { list: 'statuses', id: 1, meet: true }, (b) => {
    assert.equal(b.combat.agents.length, 1)
    assert.equal(b.stage, 'target')
    assert.equal(targetReadout(b).id, id)
    assert.equal(targetReadout(b).statuses[0].seal, 'peace')
  })
})
