import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'

function counter(options = {}) {
  const q = { id: 'velvet', max: 2, ...options }
  return {
    id: 'counter',
    gold: 60,
    inventory: { pocket: 1, storage: 3 },
    heroes: [{ name: 'P', hp: 9, maxHp: 21, attack: 3, skills: [] }],
    items: [
      { name: '绒线', count: 1, heal: 7 },
      { name: '梭', count: 1, heal: 0, kind: 'key' },
    ],
    gear: [{ name: '背带', slot: 'armor', defense: 1, count: 1 }],
    shops: {
      desk: {
        name: '衣箱',
        heal: 5,
        stock: [
          { item: 0, price: 12, quota: q },
          { gear: 0, price: 18, quota: { ...q } },
          { item: 1, price: 2 },
        ],
      },
    },
    rooms: [
      {
        id: 'hub',
        spawn: { x: 60, y: 80 },
        npcs: [{ name: '裁缝', id: 't', x: 108, y: 80, lines: [{ text: '要多少？', shop: 'desk' }] }],
      },
    ],
    encounters: {},
  }
}
const enter = (p = counter()) => {
  const g = new Game(p)
  for (let i = 0; i < 2; i++) g.step(1 / 60, new Set(), new Set(['ok']))
  assert.equal(g.shop.name, '衣箱')
  return g
}
const save = (g) => JSON.parse(JSON.stringify(g.save()))
test('多个商品共享可售量，成交才会占用，旧档与重新排序都能读入', () => {
  const g = enter()
  const first = save(g)
  assert.equal(g.stockLeft(0), 2)
  assert.equal(g.stockLeft(2), Infinity)
  assert.equal(g.stockLeft(-1), undefined)
  const off = g.events.on('campaign:before', (e) => e.cancel(), { target: 'buy' })
  assert.ok(!g.buy(0))
  off()
  assert.equal(g.stockLeft(0), 2)
  assert.ok(g.buy(0))
  assert.equal(g.stockLeft(1), 1)
  assert.ok(g.buy(1))
  assert.equal(g.stockLeft(0), 0)
  assert.ok(!g.buy(0))
  assert.ok(g.sell(1))
  assert.equal(g.stockLeft(1), 0)
  const full = save(g)
  assert.deepEqual(full.campaign.sold, [{ id: 'velvet', count: 2 }])
  const p = counter({ max: 3 })
  p.shops.desk.stock.reverse()
  const h = new Game(p)
  assert.ok(h.restore(full))
  assert.equal(h.stockLeft(2), 1)
  assert.ok(h.restore(first))
  assert.equal(h.stockLeft(2), 3)
})
test('寄存可在背包满时直接回售，可选补货，非法位置和重复扣款无效', () => {
  const g = enter(counter({ returns: true }))
  const seen = []
  g.events.on('campaign:after', (e) => seen.push(e.data.action))
  assert.ok(g.buy(0, 12))
  assert.equal(g.stock.stored(0), 1)
  assert.ok(!g.sell(0, 'storage', 4))
  assert.ok(!g.sell(0, 'box'))
  assert.ok(!g.sell(1, 'storage'))
  assert.ok(g.sell(0, 'storage', 6))
  assert.ok(!g.sell(0, 'storage'))
  assert.ok(!g.sell(2))
  assert.equal(g.stockLeft(1), 2)
  assert.equal(g.stock.stored(0), 0)
  assert.equal(g.bag[0].count, 1)
  assert.equal(g.gold, 54)
  assert.equal(seen.length, 2)
  assert.ok(Object.isFrozen(seen[0].product.quota))
  assert.equal(seen[1].from, 'storage')
})
test('确认雇用时上次报价已失效，提交事件改价和改货均不扣款', () => {
  const g = enter()
  assert.ok(!g.buy(0, 13))
  assert.ok(!g.heal(4))
  let extra = 0
  g.prices.patch((base) => base + extra, g.scope)
  g.events.on('campaign:before', (e) => {
    if (e.target === 'heal') extra++
    else if (e.target === 'buy') g.shop.stock[0].item = 1
    else extra++
  })
  assert.ok(!g.heal(5))
  assert.ok(!g.buy(0, 13))
  assert.ok(!g.sell(1))
  assert.equal(g.gold, 60)
  assert.equal(g.party[0].hp, 9)
  assert.equal(g.stockLeft(0), 2)
  assert.equal(g.bag[0].count, 1)
  assert.equal(g.bag[1].count, 1)
  assert.equal(g.gear[0], 1)
})
test('补货同样可撤销，存档不接受重复、破损和不存在的编号', () => {
  const g = enter()
  assert.ok(g.buy(0))
  assert.ok(g.buy(0))
  assert.ok(!g.restock('missing'))
  assert.ok(!g.restock('velvet', 3))
  const off = g.events.on('campaign:before', (e) => e.cancel(), { target: 'restock' })
  assert.ok(!g.restock('velvet', 1))
  off()
  g.closeShop()
  assert.ok(g.restock('velvet', 1))
  const prior = save(g)
  const row = { id: 'velvet', count: 1 }
  for (const sold of [
    null,
    {},
    [null],
    [{ ...row, count: -1 }],
    [row, row],
    [{ ...row, id: 'unknown' }],
  ]) {
    const s = save(g)
    s.campaign.sold = sold
    assert.ok(!g.restore(s))
    assert.deepEqual(save(g), prior)
  }
  assert.ok(g.restock('velvet'))
  assert.ok(!g.restock('velvet'))
  assert.equal(save(g).campaign.sold, undefined)
  for (const m of [{ id: '' }, { max: -1 }, { returns: 1 }])
    assert.throws(() => enter(counter(m)), /配额/)
  const p = counter()
  p.shops.desk.stock[1].quota.max++
  assert.throws(() => enter(p), /配额/)
})
