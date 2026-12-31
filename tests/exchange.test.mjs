/** @file 一笔支付的项目不可分别结算。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'

const snapshot = (g) => JSON.parse(JSON.stringify(g.save()))
const make = (config = {}) =>
  new Game({
    id: 'night',
    inventory: { pocket: 3, storage: 1 },
    gold: 21,
    heroes: [{ name: '暖炉', hp: 1, maxHp: 10, attack: 4, skills: [] }],
    items: [
      { id: 'mark', kind: 'key', name: '寄存票', count: 1, heal: 0 },
      { id: 'ice', name: '碎冰', count: 3, heal: 1 },
      { id: 'soda', name: '汽水', count: 0, heal: 16 },
      { id: 'cake', name: '馅饼', count: 0, pocketOnly: true, heal: 6 },
    ],
    gear: [
      { id: 'cap', name: '瓶盖', slot: 'armor', defense: 1, count: 1 },
      { id: 'fan', name: '扇子', slot: 'weapon', attack: 5 },
    ],
    rooms: [{ id: 'box', spawn: { x: 80, y: 140 }, npcs: [] }],
    encounters: {},
    ...config,
  })
const order = () => ({
  pay: [{ item: 'ice' }, { item: 1, count: 2 }, { gold: 12 }, { item: 'mark' }, { gear: 'cap' }],
  receive: [{ item: 'soda', count: 4 }, { gear: 'fan' }, { gold: 1 }],
})
test('一张配方同时扣材料、重要物品、零钱与闲置防具，腾出的空间立刻可以使用', () => {
  const g = make(),
    request = order(),
    start = snapshot(g)
  const phases = []
  g.scope.on(
    'campaign:before',
    (e) => {
      phases.push(['before', g.gold, g.stock.count(1)])
      assert.ok(Object.isFrozen(e.data.action.receipt))
      assert.ok(Object.isFrozen(e.data.action.receipt.pay[0]))
      assert.ok(Object.isFrozen(e.data.action.receipt.placements[0]))
      assert.equal(g.award({ gold: 1 }), false)
      request.pay.length = 0
      request.receive[0].count = 99
    },
    { target: 'exchange' },
  )
  g.scope.on(
    'campaign:after',
    (e) => {
      phases.push(['after', g.gold, g.stock.count(1)])
      assert.deepEqual(e.data.action.receipt.pay[0], { item: 1, count: 1 })
      assert.equal(e.data.action.receipt.receive[0].count, 4)
    },
    { target: 'exchange' },
  )
  const quote = g.previewExchange(request)
  assert.deepEqual(quote.placements, [{ item: 2, pocket: 3, storage: 1 }])
  assert.deepEqual(snapshot(g), start)
  assert.deepEqual(phases, [])
  assert.ok(g.exchange(request))
  assert.deepEqual(phases, [
    ['before', 21, 3],
    ['after', 10, 0],
  ])
  assert.equal(g.gold, 10)
  assert.deepEqual(g.gear, [0, 1])
  assert.deepEqual(snapshot(g).items, [0, 0, 3, 0])
  assert.equal(g.stock.stored(2), 1)
  const h = make()
  assert.ok(h.restore(snapshot(g)))
  assert.deepEqual(snapshot(h), snapshot(g))
})

test('付款项必须同时满足，不能先取产物垫付。空间、余款和可用装备不足均无部分提交', () => {
  const g = make()
  assert.ok(g.equip(0, 0))
  const prior = snapshot(g)
  const invalid = [
    order(),
    { pay: [{ gold: 22 }], receive: [{ gold: 10 }] },
    { pay: [{ gold: 10 }, { gold: 12 }] },
    {
      pay: [
        { item: 'ice', count: 2 },
        { item: 'ice', count: 2 },
      ],
    },
    { pay: [{ gear: 'fan' }], receive: [{ gear: 'fan', count: 2 }] },
    { pay: [{ item: 'mark' }], receive: [{ item: 'cake' }] },
    { pay: [{ item: 'ice' }], receive: [{ item: 'soda', count: 2 }, { item: 'cake' }] },
    { pay: [{ gold: 1 }], receive: [{ item: 'soda', count: 2 }] },
    { pay: [{ item: 'mark' }], receive: [{ gold: Number.MAX_SAFE_INTEGER }] },
    {},
    null,
    { defer: 1, pay: [{ gold: 1 }] },
    { pay: null, receive: [{ gold: 1 }] },
    ...[
      {},
      null,
      NaN,
      { gold: 0 },
      { gold: -5 },
      { gold: 1, item: 'mark' },
      { item: 2, gear: 1 },
      { gear: 'bad' },
      { item: 'bad' },
      { item: -1 },
      { item: 1, count: null },
      { gear: 0, count: 0.1 },
      { item: 1, count: 0 },
    ].map((row) => ({ receive: [row] })),
  ]
  for (const bad of invalid) {
    assert.equal(g.previewExchange(bad), undefined, JSON.stringify(bad))
    assert.equal(g.exchange(bad), false)
    assert.deepEqual(snapshot(g), prior)
  }
  assert.ok(g.unequip(0, 'armor'))
  assert.ok(g.exchange({ pay: [{ gear: 'cap' }] }))
})
test('寄存物不是随身材料。不能寄存的物品可在作者允许时变成待领', () => {
  const g = make()
  assert.ok(g.stock.deposit(1))
  assert.equal(g.exchange(order()), false)
  const barter = { pay: [{ item: 'ice', count: 2 }], receive: [{ item: 'cake', count: 5 }], defer: true }
  assert.deepEqual(g.previewExchange(barter).placements, [
    { item: 3, pocket: 3, storage: 0, pending: 2 },
  ])
  assert.ok(g.exchange(barter))
  assert.equal(g.stock.stored(1), 1)
  assert.equal(g.stock.pending(3), 2)
  assert.equal(g.stock.count(3), 3)
})
test('拦截器可以整笔拒绝，交易前容量被改写时绝不把承诺随身的物品偷换成寄存', () => {
  const g = make()
  const before = snapshot(g)
  const stop = g.scope.on('campaign:before', (e) => e.cancel(), { target: 'exchange' })
  let after = 0
  g.scope.on('campaign:after', () => after++, { target: 'exchange' })
  assert.ok(!g.exchange(order()))
  assert.deepEqual(snapshot(g), before)
  stop()
  const h = make()
  h.bag[1].count = 2
  h.scope.on(
    'campaign:before',
    () => {
      h.bag[1].count = 3
    },
    { target: 'exchange' },
  )
  assert.ok(!h.exchange({ pay: [{ gold: 4 }], receive: [{ item: 'soda' }] }))
  assert.equal(h.stock.count(1), 3)
  assert.equal(h.stock.count(2, 'total'), 0)
  assert.equal(h.gold, 21)
  assert.equal(after, 0)
})
