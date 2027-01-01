/** @file 可交易的原料占容量，能被加工和寄存，无法作为药品或战斗物品消耗。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, Combat, I18n } from '../src/engine/index.ts'
import { playerMessages } from '../src/player/index.ts'
import { supplyRows } from '../src/player/supply-rows.ts'
import { fieldHint } from '../src/player/item-hint.ts'
import { counter } from './counter-fixture.mjs'

function port(options = {}) {
  const p = counter()
  p.items[0] = { name: '线圈', count: 1, kind: 'material', heal: 0, ...options }
  return p
}

test('材料装满背包后能自动寄存、出售、跨存档交易，在两种菜单均不可消耗', (t) => {
  const g = new Game(port(), undefined, new I18n('en', playerMessages))
  t.after(() => g.dispose())
  const s = g.stock
  assert.equal(s.pocket.available, 0)
  assert.ok(!g.use(0, 0))
  const b = new Combat(g.party, [{ name: '云', hp: 21, acts: [] }], g.bag)
  assert.equal(b.availableItem(0), 0)
  assert.ok(!b.plan({ kind: 'item', target: 0, index: 0 }))
  let note
  const row = supplyRows(g, assert.fail, assert.fail)[0]
  assert.equal(row.meta, 'Material')
  row.accept({
    notice: (text) => {
      note = text
    },
  })
  assert.equal(g.i18n.resolve(note), 'Material')
  assert.equal(note, fieldHint(g.i18n, g.bag[0]))
  for (let i = 0; i < 2; i++) g.step(1 / 60, new Set(), new Set(['ok']))
  const value = g.quote('sell', 0)
  assert.equal(typeof value, 'number')
  assert.ok(g.buy(0))
  assert.equal(s.stored(0), 1)
  const save = JSON.parse(JSON.stringify(g.save()))
  assert.ok(g.sell(0, 'storage', value))
  assert.equal(s.stored(0), 0)
  assert.ok(g.restore(save))
  assert.equal(g.stock.stored(0), 1)
  const trade = { pay: [{ item: 0, count: 2 }], receive: [{ gear: 0 }] }
  assert.ok(!g.exchange(trade))
  assert.equal(g.stock.count(0), 2)
  assert.ok(g.exchange({ ...trade, pay: [{ item: 0 }] }))
  assert.equal(g.stock.count(0, 'pocket'), 0)
  assert.ok(g.stock.withdraw(0))
  assert.equal(g.stock.stored(0), 0)
  assert.equal(g.gear[0], 2)
  assert.deepEqual(g.diagnostics.issues, [])
})
test('材料可限制为随身携带，拒绝矛盾的直接使用配置，空消耗品仍报错', (t) => {
  const g = new Game(port({ pocketOnly: true, hint: '一寸长。' }))
  t.after(() => g.dispose())
  assert.ok(!g.stock.deposit(0))
  assert.equal(g.stock.plan(0), undefined)
  assert.equal(fieldHint(g.i18n, g.bag[0]), '一寸长。')
  for (const extra of [
    { kind: 'supply' },
    { kind: undefined },
    { heal: 1 },
    { fieldHeal: 2 },
    { cleanse: true },
    { tp: 1 },
    { reviveOnly: true },
    { all: true },
  ]) {
    assert.throws(() => new Game(port(extra)), /线圈/)
  }
})
