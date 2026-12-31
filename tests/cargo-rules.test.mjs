/** @file 事件按稳定编号读写队伍库存。房间快照保留尚未被下一条规则处理的结算回执。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { observation, condition } from '../src/maker/project/logic/facts.ts'
import { newSupplies } from '../src/maker/project/supplies/model.ts'
import { wire } from '../src/maker/project/signals.ts'
import { users } from '../src/maker/editor/supplies/book.ts'
const language = (t) => ({ 'zh-CN': t, en: t, ja: t })
const none = new Set()
const tic = (g, n = 1) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, none, none)
}
const point = (channel) => ({ type: 'wire', channel, write: 'on' })
const amount = (product, place, min = 1) => ({ type: 'quantity', product, place, min })
const hear = (topic) => ({ type: 'heard', actor: '*', topic: 'msg.' + topic, within: 0 })
const go = (id, tests, ...actions) => ({
  ...newRule([]),
  id,
  tests,
  actions: actions.map((a) => ({ phase: 'enter', ...a })),
})
const recipe = () => ({
  type: 'exchange',
  pay: [
    { product: 'item-1', units: 1 },
    { product: 'tea', units: 2 },
    { product: 'gold', units: 5 },
  ],
  receive: [{ product: 'gear-2', units: 2 }],
  defer: false,
  onDone: 'accepted',
  onFail: 'rejected',
})
function script() {
  const d = fresh()
  d.map.guide = false
  d.supplies = newSupplies()
  const b = d.supplies
  b.armorSlots = 2
  b.inventory = { pocket: 2, storage: 2 }
  b.gold = 8
  b.items.unshift({ id: 'item-1', name: language('Ticket'), kind: 'key', heal: 0, tp: 0, count: 1 })
  b.gear.push({ id: 'gear-2', name: language('Button'), slot: 'armor', count: 0, defense: 2, attack: 0 })
  d.logic = [
    go('claim', [amount('item-1', 'pocket')], recipe()),
    go(
      'wear',
      [hear('accepted'), amount('gear-2', 'spare', 2)],
      { type: 'equip', member: 1, product: 'gear-2' },
      { type: 'equip', member: 1, product: 'gear-2' },
    ),
    go(
      'signal',
      [
        { ...amount('gear-2', 'worn', 2), member: 1 },
        amount('gear-2', 'owned', 2),
        { ...amount('gear-2', 'spare'), not: true },
      ],
      point('A'),
    ),
    go('no', [hear('rejected')], point('B')),
  ]
  return d
}
const launch = (d) => new Game(makeGame(readDraft(d)))
test('一枚票两份茶换两件防具，成交后读档继续穿给同一名队员，退出一槽不再满足两件条件', () => {
  const d = script()
  const g = launch(d)
  assert.equal(observation(g).stock.bag, 2)
  tic(g)
  assert.equal(g.gold, 3)
  assert.deepEqual(g.gear, [2])
  const h = launch(d)
  assert.ok(h.restore(JSON.parse(JSON.stringify(g.save()))))
  tic(h)
  assert.deepEqual(h.equipped, [{}, { armor: 0, armor2: 0 }])
  assert.ok(!h.world.has(wire('A')))
  tic(h)
  assert.ok(h.world.has(wire('A')))
  assert.ok(!h.world.has(wire('B')))
  assert.equal(condition({ ...amount('gear-2', 'worn'), member: 0 }, observation(h)), false)
  assert.ok(h.unequip(1, 'armor2'))
  assert.equal(condition(amount('gear-2', 'worn', 2), observation(h)), false)
})
test('材料不足、插件否决和非法改写分别只发一次失败消息。票、钱和背包均不变', () => {
  for (const mode of ['short', 'veto', 'bad', 'cancel']) {
    const d = script()
    if (mode === 'short') d.supplies.gold = 4
    const g = launch(d)
    let failures = 0
    g.scope.on('user:pier.order', (e) => {
      if (e.data.rule !== 'claim') return
      if (mode === 'bad') e.data.action.pay[0].units = 0
      if (mode === 'cancel') e.cancel()
    })
    if (mode === 'veto') g.scope.on('campaign:before', (e) => e.cancel())
    g.scope.on('user:pier.message', (e) => {
      if (e.data === 'rejected') failures++
    })
    tic(g, 8)
    assert.equal(failures, 1, mode)
    assert.equal(g.gold, d.supplies.gold)
    assert.deepEqual(
      g.bag.map((v) => v.count),
      [1, 2],
    )
    assert.ok(g.world.has(wire('B')))
    assert.ok(!g.world.has(wire('A')))
  }
})
test('同一条规则连触发时，交易拦截和回执中的嵌套材料表都不与剧本共用', () => {
  const d = script()
  d.logic = [
    go('twice', [{ type: 'key', key: 'up', held: false }], {
      ...recipe(),
      pay: [{ product: 'gold', units: 2 }],
      receive: [{ product: 'gear-2', units: 1 }],
    }),
  ]
  const g = launch(d)
  const bills = []
  g.scope.on('user:pier.order', (e) => {
    bills.push(e.data.action.pay[0].units)
    if (bills.length === 1) e.data.action.pay[0].units = 1
  })
  g.scope.on('user:pier.ordered', (e) => {
    e.data.action.pay[0].units = 7
  })
  for (let i = 0; i < 2; i++) {
    g.step(1 / 60, none, new Set(['up']))
    tic(g)
  }
  assert.deepEqual(bills, [2, 2])
  assert.equal(g.gold, 5)
})
test('待领、寄存、随身分别判定，使用可以指定队友，旧稿热茶仍可使用', () => {
  for (const legacy of [true, false]) {
    const d = legacy ? fresh() : script()
    d.logic = [
      go('drink', [amount('tea', 'pocket', 2)], {
        type: 'transfer',
        product: 'tea',
        move: 'use',
        member: 1,
      }),
    ]
    const g = launch(d)
    const hp = (g.party[1].hp -= 40)
    tic(g)
    assert.equal(g.party[1].hp, hp + 30)
    assert.equal(observation(g).stock.bag, 1)
    if (!legacy) {
      assert.ok(g.award({ item: 1, count: 5 }, { defer: true }))
      const f = observation(g)
      for (const [name, n] of [
        ['pocket', 2],
        ['storage', 2],
        ['total', 4],
        ['pending', 2],
      ]) {
        assert.ok(condition(amount('tea', name, n), f))
        assert.ok(!condition(amount('tea', name, n + 1), f))
      }
    }
  }
})
test('禁止引用不存在的商品，删除保护覆盖条件、每项交易和穿戴者指令', () => {
  const d = script()
  for (const id of ['item-1', 'gear-2', 'tea'])
    assert.ok(users(d, d.supplies, id).some((s) => s.endsWith('/claim')))
  const a = d.logic[0].actions[0]
  for (const change of [
    { pay: [], receive: [] },
    { pay: [{ product: 'item-2', units: 1 }] },
    { pay: [{ product: 'gear-3', units: 1 }] },
    { receive: [{ product: 'heal', units: 1 }] },
    { defer: 1 },
  ]) {
    const test = script()
    test.logic[0].actions[0] = { ...a, ...change }
    assert.throws(() => readDraft(test))
  }
})
