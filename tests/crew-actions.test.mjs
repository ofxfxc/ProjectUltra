/** @file 指定人物的行动在正式选单与素材预演使用相同的队员和费用。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { expandActs } from '../src/maker/project/act-set.ts'
import { readCheck } from '../src/maker/project/tactics.ts'
import { newCrew, newMember, seats } from '../src/maker/project/crew/model.ts'
import { showAct } from '../src/maker/editor/act-sample.ts'
function scene(group, count = 6) {
  const d = fresh()
  d.crew = newCrew()
  d.crew.count = count
  d.crew.members = seats.map((_, i) => newMember(i))
  const set = (d.actSet = expandActs(d))
  set.actions[0].actor = 'group'
  set.actions[0].group = group
  return d
}
const defend = { kind: 'defend', target: 0 }
const act = { kind: 'act', target: 0, index: 0 }
test('第二、第四和第六人合作。其余人能单独选令，撤回一次同时释放整组', () => {
  const d = readDraft(scene([1, 3, 5]))
  const g = new Game(makeGame(d))
  const b = g.encounter('dusk'),
    c = b.combat
  assert.ok(!c.actOption(0, 0))
  assert.ok(!c.plan(act))
  assert.ok(c.plan(defend))
  assert.equal(c.actor, 1)
  assert.ok(c.actOption(0, 0) && !c.actOption(0, 0).disabled)
  assert.deepEqual(c.preview(act).helpers, [3, 5])
  assert.ok(c.plan(act))
  assert.equal(c.actor, 2)
  assert.ok(c.undo())
  assert.equal(c.actor, 1)
  assert.ok(c.plan(act))
  assert.ok(c.plan(defend))
  assert.equal(c.actor, 4)
  assert.ok(c.plan(defend))
  assert.equal(c.actor, -1)
  const p = g.encounter('dusk')
  showAct(p, d, 'enemy-0', { list: 'actions', id: 1, meet: true })
  assert.equal(p.stage, 'detail')
  assert.equal(p.combat.actor, 1)
  assert.deepEqual(p.options[p.cursor].helpers, [3, 5])
  g.dispose()
})
test('专属行动按座位显示。缺席、倒地、缩编都不能把协助者替换成陌生人', () => {
  for (const count of [3, 5]) {
    const d = readDraft(scene([1, 3], count))
    const g = new Game(makeGame(d))
    if (count === 5) g.party[3].hp = 0
    const b = g.encounter('dusk'),
      c = b.combat
    assert.ok(c.plan(defend))
    const row = c.actOption(0, 0)
    assert.ok(row.disabled)
    assert.equal(row.obstacle.reason, count === 5 ? 'down' : 'missing')
    assert.ok(!c.plan(act))
    g.dispose()
  }
  const d = readDraft(scene([5])),
    g = new Game(makeGame(d))
  const b = g.encounter('dusk')
  showAct(b, d, 'enemy-0', { list: 'actions', id: 1, meet: true })
  assert.equal(b.combat.actor, 5)
  assert.equal(b.options[b.cursor].id, 0)
  assert.ok(!b.options[b.cursor].disabled)
  g.dispose()
})
test('重复、乱序、越界、空合作名单都不导入。每轮 AI 阈值可覆盖全队人数', () => {
  for (const group of [[], [1, 1], [3, 1], [-1], [6], [2.5], ['2'], undefined]) {
    assert.throws(() => readDraft(scene(group)), /group/)
  }
  for (const fact of [
    'standing',
    'performed',
    'blocked',
    'spells',
    'aimed',
    'spoken',
    'spares',
    'items',
    'attacks',
    'defends',
    'acts',
  ]) {
    const predicate = { fact, value: 6, op: 'eq' }
    assert.deepEqual(readCheck(predicate, 'six'), predicate)
    assert.throws(() => readCheck({ ...predicate, value: 7 }, 'seven'), /seven.value/)
  }
})
