/** @file 商店对话、穿戴和战场的相互影响。两位裁缝分别记录战果、改变自己的攻击和配乐。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { openShop, visit, sew, stairs, cross, fitting, done, truce } from './stitch.mjs'
import { act, attack, defend, spare } from './one-act.mjs'
import { round, at, magic } from './crew-turn.mjs'
import { visible, score, has, tick, reload } from './walk.mjs'

test('不用商店或额外剧情也能过桥。拉线与剪线分别提交，锁剑只持续一回合', (t) => {
  const g = fitting()
  t.after(() => g.dispose())
  truce(g)
  reload(g)
  assert.ok(visible(g, 'spoolafter') && visible(g, 'finafter'))
  assert.ok(!has(g, 'B') && !has(g, 'C') && !has(g, 'F'))
})
test('听过话题才能做活扣。摘下后桥仍在，装备效果立即消失', (t) => {
  const g = openShop('ja')
  t.after(() => g.dispose())
  sew(g)
  reload(g)
  tick(g, 5)
  visit(g)
  stairs(g)
  assert.ok(g.unequip(0, 'armor'))
  tick(g, 4)
  assert.ok(!has(g, 'F') && has(g, 'D'))
  reload(g)
  tick(g, 4)
  assert.ok(!has(g, 'F') && has(g, 'D'))
  cross(g)
  assert.ok(!g.battle.submit(act(2)))
  assert.deepEqual(g.diagnostics.issues, [])
})
test('在店里做的活扣让卷先生解开死结。保留物品与两个裁缝的战果', (t) => {
  const g = openShop()
  t.after(() => g.dispose())
  sew(g)
  stairs(g)
  cross(g)
  round(g, act(2), at(act(0)))
  assert.equal(g.battle.combat.enemies[0].mercy, 100)
  round(g, spare, at(act(3)))
  round(g, defend, at(spare))
  done(g)
  assert.ok(has(g, 'M') && has(g, 'N') && has(g, 'F'))
})
test('听到心愿后，两人可一起举伞。队友被占用时不再单独发指令', (t) => {
  const g = fitting('en', true)
  t.after(() => g.dispose())
  round(g, at(act(2)))
  assert.equal(g.battle.combat.enemies[1].mercy, 100)
  round(g, act(0), at(spare))
  round(g, act(1), spare)
  done(g)
  assert.ok(has(g, 'B') && has(g, 'M') && has(g, 'N'))
})

for (const first of [0, 1])
  test('只剩一人时切换心形、声部和地图 ' + first, (t) => {
    const g = fitting()
    t.after(() => g.dispose())
    const both = score(g)
    round(g, defend, defend)
    if (!first) round(g, attack, attack)
    const modes = round(g, first ? at(attack) : defend, magic(1, first))
    assert.deepEqual(modes, [first ? 'dash' : 'shot'])
    assert.equal(g.battle.combat.enemies[first].outcome, 'frozen')
    const solo = score(g)
    assert.equal(solo.lines, both.lines)
    assert.equal(solo.mix.lead, first)
    assert.equal(solo.mix.answer, 1 - first)
    if (first) {
      for (let i = 0; i < 4 && g.battle.stage === 'command'; i++) round(g, attack, attack)
    } else {
      round(g, at(act(0)), at(act(3)))
      round(g, at(spare), defend)
    }
    done(g)
    reload(g)
    tick(g, 5)
    assert.ok(has(g, first ? 'L' : 'K'))
    assert.ok(visible(g, first ? 'finice' : 'spoolice'))
    assert.ok(!visible(g, first ? 'spoolice' : 'finice'))
    assert.equal(!!visible(g, 'finafter'), !first)
    assert.ok(!visible(g, 'spoolafter'))
    assert.deepEqual(g.diagnostics.issues, [])
  })
