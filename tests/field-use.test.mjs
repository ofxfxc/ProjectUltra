import assert from 'node:assert/strict'
import test from 'node:test'
import { Game, I18n } from '../src/engine/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { supplyRows } from '../src/player/supply-rows.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newSupplies } from '../src/maker/project/supplies/model.ts'
import { readDraft } from '../src/maker/project/draft.ts'

function draft() {
  const d = fresh()
  const s = (d.supplies = newSupplies())
  const tea = s.items[0]
  tea.heal = 42
  tea.fieldHeal = 6
  s.items.unshift({ ...tea, id: 'item-1', fieldHeal: 7, heal: 0, tp: 0 })
  s.items.push({ ...tea, id: 'item-2', fieldHeal: 0, heal: 32 })
  return d
}
const play = (d) => new Game(makeGame(readDraft(d)), undefined, new I18n('en', playerMessages))
test('同一瓶药在地图回复少量，战斗使用不同数值。隐藏的地图药品不改变指令指向的目录编号', () => {
  const d = draft(),
    g = play(d)
  const menu = supplyRows(
    g,
    () => {},
    () => {},
  )
  assert.equal(menu[0].meta, 'HP +7')
  assert.equal(menu[1].meta, 'HP +6')
  assert.equal(menu[1].hint, 'Map +6 HP · Battle +42 HP')
  assert.equal(menu[2].meta, 'Battle only')
  g.party[0].hp = 1
  assert.ok(g.use(0, 0))
  assert.ok(g.use(1, 0))
  assert.ok(!g.use(2, 0))
  assert.equal(g.party[0].hp, 14)
  const b = g.encounter(Object.keys(g.project.encounters)[0])
  assert.equal(b.combat.availableItem(0), 0)
  assert.ok(!b.submit({ kind: 'item', index: 0, target: 0 }))
  b.choose(b.options.findIndex((o) => o.key === 'item'))
  assert.equal(b.stage, 'detail')
  assert.deepEqual(
    b.options.map((o) => o.id),
    [1, 2],
  )
  assert.match(b.options[0].hint, /42/)
  b.choose(0)
  b.choose(0)
  assert.equal(b.combat.plans[0].command.index, 1)
  assert.ok(b.submit({ kind: 'defend', target: 0 }))
  assert.equal(b.combat.party[0].hp, 56)
  assert.deepEqual(
    b.combat.items.map((i) => i.count),
    [1, 0, 2],
  )
  assert.deepEqual(
    g.bag.map((i) => i.count),
    [1, 1, 2],
  )
})
test('全员回复按地图实值，满血不扣。切回继承模式恢复原行为', () => {
  const d = draft()
  d.supplies.items[1].all = true
  const g = play(d)
  assert.ok(!g.use(1, 1))
  assert.equal(g.stock.count(1), 2)
  g.party.forEach((h) => (h.hp = 3))
  assert.ok(g.use(1, 0))
  assert.deepEqual(
    g.party.map((h) => h.hp),
    [9, 9],
  )
  delete d.supplies.items[1].fieldHeal
  const old = play(d)
  old.party[1].hp = 1
  assert.ok(old.use(1, 1))
  assert.equal(old.party[1].hp, 43)
})
test('拒绝无效果物品、重要物品携带地图数值和不安全回复量', () => {
  for (const value of [0, -4, NaN, 1.2, null]) {
    const d = draft()
    d.supplies.items[0].fieldHeal = value
    assert.throws(() => readDraft(d))
    assert.throws(() => new Game(makeGame(d)))
  }
  const d = draft()
  d.supplies.items[0].kind = 'key'
  assert.throws(() => readDraft(d))
  assert.throws(() => new Game(makeGame(d)))
})
