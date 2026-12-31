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

import { newPiece } from '../src/maker/project/pieces.ts'
import { Sample } from '../src/maker/editor/logic/sample.ts'
import { turn, defend, ok } from './one-act.mjs'
const received = (kind, product = '*', within = 0) => ({ type: 'trade', kind, product, within })

test('监听购买只在实际付款后触发，区分商品，关店后第一次采样生效，回执可读档', () => {
  const d = script()
  d.supplies.shops = [
    { id: 'shop-1', name: language('Kiosk'), stock: [{ product: 'gear-2', price: 5 }] },
  ]
  d.pieces = [{ ...newPiece('prop-kiosk', { x: 132, y: 288 }, 'shop'), shop: 'shop-1' }]
  d.logic = [
    go('sold', [received('buy', 'gear-2')], point('A')),
    go('wrong', [received('buy', 'tea')], point('B')),
    go('any', [received('buy')], point('C')),
    go('sale', [received('sell', 'gear-2')], point('D')),
  ]
  const g = launch(d)
  assert.ok(g.world.interact('prop-kiosk'))
  g.step(1 / 60, none, ok)
  assert.ok(g.shop)
  const cancel = g.scope.on('campaign:before', (e) => e.cancel(), { target: 'buy' })
  assert.ok(!g.buy(0))
  cancel()
  g.closeShop()
  tic(g)
  assert.ok(!g.world.has(wire('C')))
  assert.ok(g.world.interact('prop-kiosk'))
  g.step(1 / 60, none, ok)
  assert.ok(g.buy(0))
  assert.ok(!g.buy(0))
  assert.ok(g.sell(0))
  assert.equal(g.gear[0], 0)
  g.closeShop()
  assert.ok(!g.world.has(wire('C')))
  const other = launch(d)
  assert.ok(other.restore(g.save()))
  tic(other)
  assert.deepEqual(
    ['A', 'B', 'C', 'D'].map((k) => other.world.has(wire(k))),
    [true, false, true, true],
  )
})
test('监听已结算的战斗消耗。背包回滚、战前存档和纯演练均不会留下虚构回执', () => {
  const d = script()
  d.map.behavior = 'chase'
  d.map.rover = { x: 390, y: 334 }
  d.map.turn = { x: 240, y: 334 }
  d.logic = [
    go('cup', [received('battleUse', 'tea')], point('A')),
    go('field', [received('use', 'tea')], point('B')),
  ]
  for (const keepItems of [true, false]) {
    const g = launch(d)
    for (let i = 0; i < 240 && !g.battle; i++) tic(g)
    assert.ok(g.battle?.story)
    turn(g, { kind: 'item', index: 1, target: 0 }, defend)
    assert.equal(g.battle.combat.items[1].count, 1)
    const old = launch(d)
    assert.ok(old.restore(g.save()))
    tic(old)
    assert.ok(!old.world.has(wire('A')))
    assert.equal(old.bag[1].count, 2)
    assert.ok(g.battle.leave({ id: 'boat', keepItems }))
    for (let i = 0; i < 8 && (g.battle || g.world.dialogue); i++) g.step(1 / 60, none, ok)
    tic(g)
    assert.equal(g.bag[1].count, keepItems ? 1 : 2)
    assert.equal(g.world.has(wire('A')), keepItems)
    assert.ok(!g.world.has(wire('B')))
    assert.deepEqual(g.diagnostics.issues, [])
    g.dispose()
    old.dispose()
  }
})
test('交换的支付与所得可分开触发，重复材料只通知一次，模拟变动不写真实物资', () => {
  const d = script()
  d.logic = [
    go('pay', [received('pay', 'tea')], point('A')),
    go('gain', [received('receive', 'gear-2')], point('B')),
    go('wrong', [received('receive', 'tea')], point('C')),
    go('some', [received('pay', '*', 3000)], point('D')),
  ]
  const g = launch(d),
    probe = new Sample(g)
  const tests = d.logic.flatMap((r) => r.tests)
  const f = probe.read(tests, new Map([[0, 0]]))
  assert.deepEqual(
    tests.map((row) => condition(row, f)),
    [true, false, false, true],
  )
  assert.equal(g.bag[1].count, 2)
  const events = []
  g.scope.on('user:pier.heard', (e) => events.push(e.data.rule))
  assert.ok(g.exchange({ pay: [{ item: 'tea' }, { item: 'tea' }], receive: [{ gear: 'gear-2' }] }))
  tic(g)
  assert.deepEqual(events, ['pay', 'some', 'gain'])
  assert.deepEqual(
    ['A', 'B', 'C', 'D'].map((k) => g.world.has(wire(k))),
    [true, true, false, true],
  )
  assert.throws(() => {
    d.logic[0].tests[0] = received('equip', 'tea')
    readDraft(d)
  }, /product/)
})

test('演练和阵亡的角色已经用掉热茶，地图仍保留原数量。重试后直接离场不补发上次的使用消息', () => {
  const d = script()
  d.map.guide = true
  d.logic = [go('empty', [received('battleUse', 'tea')], point('E'))]
  const options = makeGame(readDraft(d))
  for (const spec of Object.values(options.encounters)) {
    spec.rules = { transition: {} }
    delete spec.strategy
    for (const enemy of spec.enemies) delete enemy.moves
    spec.waves = [
      () => ({
        duration: 1,
        box: { left: 0, top: 0, right: 100, bottom: 100 },
        pattern(a) {
          if (a.time === 0) a.emit({ x: 50, y: 50, dx: 0, dy: 0, damage: 1000, target: 'all' })
        },
      }),
    ]
  }
  const g = new Game(options)
  const practice = g.encounter(Object.keys(options.encounters)[0])
  const cmd = { kind: 'item', index: 1, target: 0 }
  turn({ battle: practice, step: (...a) => practice.step(...a) }, cmd, defend)
  assert.equal(practice.combat.items[1].count, 1)
  practice.dispose()
  tic(g)
  assert.equal(g.stock.count(1), 2)
  assert.equal(g.world.has(wire('E')), false)
  assert.ok(g.world.interact('guide'))
  for (let i = 0; i < 12 && !g.battle; i++) g.step(1 / 60, none, ok)
  turn(g, cmd, defend)
  assert.equal(g.battle.combat.items[1].count, 1)
  assert.equal(g.battle.stage, 'lost')
  assert.ok(g.retry())
  assert.equal(g.battle.combat.items[1].count, 2)
  assert.ok(g.battle.leave())
  for (let i = 0; i < 10 && (g.battle || g.world.dialogue); i++) g.step(1 / 60, none, ok)
  tic(g, 2)
  assert.ok(!g.battle)
  assert.equal(g.stock.count(1), 2)
  assert.equal(g.world.has(wire('E')), false)
  g.dispose()
})
