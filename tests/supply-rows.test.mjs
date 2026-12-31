import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, Combat } from '../src/engine/index.ts'

const none = new Set()
const press = (g) => g.step(1 / 60, none, new Set(['ok']))
const save = (g) => JSON.parse(JSON.stringify(g.save()))
function port(overrides = {}, lines = []) {
  return {
    id: 'port',
    inventory: { pocket: 2, storage: 3 },
    gold: 23,
    heroes: [{ name: '引路人', hp: 2, maxHp: 20, attack: 4, skills: [] }],
    items: [
      { name: '潮汐钥匙', count: 1, heal: 0, kind: 'key' },
      { name: '脆饼', count: 1, heal: 4 },
      { name: '冰糕', count: 0, heal: 6, pocketOnly: true },
    ],
    gear: [{ name: '纸舟', slot: 'armor', defense: 1 }],
    shops: {
      quay: {
        name: '渡口',
        stock: [
          { item: 1, price: 4 },
          { item: 0, price: 8 },
        ],
      },
    },
    rooms: [
      { id: 'quay', spawn: { x: 60, y: 80 }, npcs: [{ name: '行囊', id: 'bag', x: 108, y: 80, lines }] },
    ],
    encounters: {},
    ...overrides,
  }
}

import { marketRows, supplyRows } from '../src/player/supply-rows.ts'
import { Inventory } from '../src/player/inventory.ts'
import { playerMessages } from '../src/player/locales/index.ts'
import { topActivity } from '../src/engine/index.ts'
function setup(access = 'menu', lines = []) {
  const g = new Game(port({ inventory: { pocket: 1, storage: 1, access } }, lines))
  g.i18n.add(playerMessages)
  return g
}
test('背包只展示取得的物件，保留物品原始下标。确认钥匙只显示说明，确认寄存时保留背包层', () => {
  const g = setup(),
    inv = new Inventory()
  const press = (k) => inv.handle(g, new Set([k]))
  const keys = []
  g.scope.on('panel:after', (e) => keys.push(e.data.entry.key))
  press('menu')
  assert.match(inv.title(g), /1\/1/)
  press('ok')
  assert.equal(inv.active, 'bag')
  press('down')
  press('down')
  press('ok')
  assert.equal(topActivity(g.events)?.id, 'storage/bag')
  assert.deepEqual(keys, ['item/0', 'storage'])
  topActivity(g.events).finish()
  press('up')
  press('ok')
  assert.equal(inv.active, 'target')
  press('ok')
  assert.equal(g.party[0].hp, 6)
  assert.equal(g.stock.count(1), 0)
  const rows = supplyRows(
    g,
    () => {},
    () => {},
  )
  assert.deepEqual(
    rows.map((r) => r.key),
    ['item/0', 'storage'],
  )
  assert.equal(rows[0].quantity, 1)
})
test('寄存入口可限定到存档点或作者指定位置，禁止卖出重要物品，正确说明寄存与满载情况', () => {
  for (const access of ['point', 'custom']) {
    const g = setup(access, [{ text: '菜单', shop: 'quay' }])
    assert.ok(
      !supplyRows(
        g,
        () => {},
        () => {},
      ).find((r) => r.key === 'storage'),
    )
    press(g)
    press(g)
    let result
    const rows = (buy) =>
      marketRows(g, g.shop, buy, (success, message) => {
        result = [success, message]
      })
    const food = rows(true)[0]
    assert.equal(food.hint, '@storage.send')
    assert.equal(food.meta, '4 G')
    assert.equal(food.quantity, 1)
    food.accept({})
    assert.equal(result[1].key, 'storage.sent')
    assert.equal(g.stock.stored(1), 1)
    const full = rows(true)[0]
    assert.equal(full.hint, '@storage.noSpace')
    let message = ''
    full.accept({
      notice: (v) => {
        message = v
      },
    })
    assert.equal(message, '@storage.noSpace')
    assert.equal(g.gold, 19)
    const key = rows(false)[1]
    assert.equal(key.disabled, true)
    assert.equal(key.meta, '@storage.noSale')
  }
})
test('扩展返回负数或非安全数量时拒绝整次变换，恢复原始行', () => {
  const g = setup()
  g.panels.patch((p) => ({ ...p, items: p.items.map((i) => ({ ...i, quantity: -1 })) }))
  const inv = new Inventory()
  inv.handle(g, new Set(['menu']))
  assert.ok(g.diagnostics.issues.length)
  assert.equal(g.stock.count(0), 1)
})
