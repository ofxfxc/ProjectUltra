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

test('掉落物整批入账，仓库存量计入拾取上限，满载时保留物件、金币和一次性进度', () => {
  const g = new Game(port()),
    s = g.stock,
    seen = []
  assert.deepEqual(s.pocket, { capacity: 2, used: 1, available: 1 })
  assert.deepEqual(s.plan(1, 3), { item: 1, pocket: 1, storage: 2 })
  assert.equal(s.count(1), 1)
  g.events.on('campaign:after', (e) => seen.push([e.data.action.placement, s.count(1), g.gold]))
  assert.ok(g.awardOnce('first', { item: 1, count: 3, gold: 7 }))
  assert.ok(!g.awardOnce('first', { item: 1 }))
  const both = { item: 1, count: 2, gear: 0, gold: 12, heal: true }
  const previous = save(g)
  assert.equal(g.loot.take('bag', both), 'full')
  assert.ok(!g.awardOnce('last', both))
  assert.deepEqual(save(g), previous)
  assert.equal(g.loot.take('bag', { item: 1 }, 4), 'full')
  assert.ok(g.use(1, 0))
  assert.equal(g.loot.take('bag', both, 5), 'taken')
  assert.deepEqual(seen, [
    [{ item: 1, pocket: 1, storage: 2 }, 4, 30],
    [undefined, 3, 30],
    [{ item: 1, pocket: 1, storage: 1 }, 5, 42],
  ])
  assert.deepEqual(g.gear, [2])
  assert.equal(g.party[0].hp, 20)
  assert.equal(s.count(1, 'pocket'), 2)
  assert.equal(s.stored(1), 3)
  assert.equal(g.loot.take('bag', both), 'missing')
})
test('重要道具不挤占容量、不出售、不可寄存和战斗消耗，随身限定物品不得溢出', () => {
  const g = new Game(port()),
    s = g.stock
  assert.ok(g.award({ item: 0, count: 99 }))
  assert.equal(s.pocket.used, 1)
  assert.equal(s.count(0), 100)
  assert.ok(!g.use(0, 0) && !s.deposit(0) && !s.deposit(2))
  assert.ok(!g.award({ item: 2, count: 2 }))
  assert.ok(g.award({ item: 2 }))
  assert.ok(!s.deposit(2))
  const b = new Combat(g.party, [{ name: '浪花', hp: 18, acts: [] }], g.bag)
  assert.equal(b.availableItem(0), 0)
  assert.ok(!b.plan({ kind: 'item', target: 0, index: 0 }))
  assert.ok(b.plan({ kind: 'item', target: 0, index: 1 }))
})
test('自动溢出关闭仍可手动寄存。提交前允许取消，不接受套娃交易，提交后允许下一次取回', () => {
  const g = new Game(port({ inventory: { pocket: 1, storage: 2, overflow: 'refuse' } })),
    s = g.stock
  assert.equal(s.plan(1), undefined)
  let nested
  const release = g.scope.on(
    'campaign:before',
    (e) => {
      nested = s.deposit(1)
      e.cancel()
    },
    { target: 'deposit' },
  )
  assert.ok(!s.deposit(1))
  assert.equal(nested, false)
  assert.equal(s.stored(1), 0)
  release()
  assert.ok(s.deposit(1) && g.award({ item: 1 }))
  assert.ok(!s.withdraw(1))
  assert.ok(!s.deposit(1, 2))
  const seen = []
  g.scope.on('campaign:after', (e) => {
    const action = e.data.action
    seen.push([action.kind, action.item, action.count, s.stored(1)])
    if (action.kind === 'deposit') s.withdraw(1)
  })
  assert.ok(s.deposit(1))
  assert.deepEqual(seen, [
    ['deposit', 1, 1, 2],
    ['withdraw', 1, 1, 1],
  ])
})
test('店铺试算并自动寄存，无法入账时不扣款。回购只看随身存量', () => {
  const g = new Game(
    port({ inventory: { pocket: 1, storage: 1 } }, [{ text: '坐船吗？', shop: 'quay' }]),
  )
  press(g)
  press(g)
  assert.equal(g.shop.name, '渡口')
  assert.equal(g.quote('sell', 1), undefined)
  assert.ok(!g.sell(1))
  assert.ok(g.buy(0))
  assert.equal(g.gold, 19)
  assert.equal(g.stock.stored(1), 1)
  assert.ok(!g.buy(0))
  assert.equal(g.gold, 19)
  assert.ok(g.sell(0))
  assert.ok(!g.sell(0))
  assert.equal(g.gold, 21)
  assert.ok(g.stock.withdraw(1))
  assert.equal(g.stock.count(1), 1)
})
test('寄存存档与随身容量共同验证。缺少寄存栏的旧档会清空现有寄存', () => {
  const g = new Game(port()),
    old = save(g)
  delete old.campaign.storage
  assert.ok(g.award({ item: 1, count: 3 }))
  const current = save(g)
  const fresh = new Game(port())
  assert.ok(fresh.restore(current))
  assert.equal(fresh.stock.stored(1), 2)
  for (const storage of [
    [0, 4, 0],
    [0, 1, 1],
    [1, 0, 0],
    [0, 0],
    null,
    [0, 0.5, 0],
    [0, -1, 0],
    { 1: 2 },
  ]) {
    const bad = structuredClone(current)
    bad.campaign.storage = storage
    bad.campaign.gold = 0
    assert.ok(!fresh.restore(bad))
    assert.deepEqual(save(fresh), current)
  }
  const over = structuredClone(old)
  over.items[2] = 2
  assert.ok(!fresh.restore(over))
  assert.ok(fresh.restore(old))
  assert.equal(fresh.stock.stored(1), 0)
  assert.equal(g.stock.stored(1), 2)
})
test('物品分配在回调之间发生改变，取消一次性记账，不偷换寄存去向', () => {
  const g = new Game(port())
  let plan
  g.scope.on(
    'campaign:before',
    (e) => {
      plan = e.data.action.placement
      g.bag[1].count++
    },
    { target: 'reward' },
  )
  assert.ok(!g.awardOnce('test', { item: 1, gold: 12 }))
  assert.deepEqual(plan, { item: 1, pocket: 1, storage: 0 })
  assert.ok(Object.isFrozen(plan))
  assert.equal(g.stock.stored(1), 0)
  assert.equal(g.gold, 23)
  assert.ok(!g.world.has('test'))
})
test('无容量规则的旧包兼容。危险边界、无效道具和初始超重会提前拒绝', () => {
  const g = new Game(port({ inventory: undefined })),
    s = g.stock
  assert.equal(save(g).campaign.storage, undefined)
  assert.equal(s.pocket.capacity, undefined)
  for (const invalid of [-1, NaN, 0.5, Infinity, '1', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(s.plan(invalid), undefined)
    assert.equal(s.plan(1, invalid), undefined)
    assert.ok(!s.deposit(1, invalid) && !s.withdraw(1, invalid))
  }
  for (const inventory of [
    null,
    [],
    { storage: null },
    { storage: 1.1 },
    { pocket: 0 },
    { overflow: 'drop' },
  ])
    assert.throws(() => new Game(port({ inventory })), RangeError)
  for (const item of [
    { kind: 'key', heal: 1 },
    { kind: 'gear', heal: 12 },
    { pocketOnly: 'no', heal: 1 },
  ]) {
    assert.throws(() => new Game(port({ items: [{ name: '船票', count: 1, ...item }] })), RangeError)
  }
  assert.ok(g.award({ item: 1, count: Number.MAX_SAFE_INTEGER - 1 }))
  assert.ok(!g.award({ item: 1 }))
})

const story = (item = 1, n = 5, inventory = { pocket: 2, storage: 2 }) =>
  port({ inventory }, [
    { text: '贴一张行李签。', set: 'sent', reward: { item, count: n, gold: 8, gear: 0 } },
  ])
test('已经推进的对话保留超出容量的奖励。只补领欠下的物品，金币、装备和剧情不会重复结算', () => {
  const g = new Game(story())
  let placement
  g.events.on(
    'campaign:after',
    (e) => {
      placement = e.data.action.placement
    },
    { target: 'reward' },
  )
  press(g)
  press(g)
  assert.ok(g.world.has('sent'))
  assert.deepEqual(placement, { item: 1, pocket: 1, storage: 2, pending: 2 })
  assert.equal(g.stock.count(1), 4)
  assert.equal(g.stock.pending(1), 2)
  const other = new Game(story())
  assert.ok(other.restore(save(g)))
  assert.ok(!other.stock.collect(1))
  assert.ok(other.use(1, 0))
  assert.ok(!other.stock.collect(1, 2))
  const block = other.scope.on('campaign:before', (e) => e.cancel(), { target: 'collect' })
  assert.ok(!other.stock.collect(1))
  block()
  assert.ok(other.stock.collect(1))
  assert.equal(other.stock.pending(1), 1)
  assert.ok(other.use(1, 0) && other.stock.collect(1))
  assert.equal(other.gold, 31)
  assert.deepEqual(other.gear, [5])
  assert.equal(other.stock.count(1), 4)
  assert.equal(other.stock.pending(1), 0)
  assert.ok(!other.stock.collect(1))
  assert.equal(save(other).campaign.pending, undefined)
  assert.equal(g.stock.pending(1), 2)
})
test('不能自动寄存的物品和手动寄存项目也能一次一件收取剧情奖励', () => {
  for (const [id, storage] of [
    [1, 0],
    [2, 4],
  ]) {
    const g = new Game(story(id, 3, { pocket: 2, storage, overflow: id === 2 ? 'store' : 'refuse' }))
    press(g)
    press(g)
    assert.equal(g.stock.pending(id), 2)
    assert.equal(g.stock.stored(id), 0)
    assert.ok(g.use(id, 0) && g.stock.collect(id))
    assert.equal(g.stock.pending(id), 1)
  }
})
test('插件明确取消剧情奖励时不会留下绕过拦截的待领记录', () => {
  const g = new Game(story())
  g.events.on('campaign:before', (e) => e.cancel(), { target: 'reward' })
  press(g)
  press(g)
  assert.equal(g.stock.pending(1), 0)
  assert.equal(g.stock.count(1), 1)
  assert.equal(g.gold, 23)
})
test('拒绝伪造的待领数据，关键物品不进入待领清单，保留已有存档', () => {
  const g = new Game(story())
  press(g)
  press(g)
  const current = save(g)
  for (const pending of [[1, 0, 0], [0, -1, 0], [], false, null, [0, Number.MAX_SAFE_INTEGER, 0]]) {
    const old = structuredClone(current)
    old.campaign.pending = pending
    assert.equal(g.restore(old), false)
    assert.deepEqual(save(g), current)
  }
})

test('交付从随身栏按件扣除。可交重要物品，可被剧情否决，不会动用寄存，不触发治疗', () => {
  const g = new Game(port())
  assert.equal(g.stock.access, 'menu')
  assert.ok(g.stock.deposit(1))
  assert.ok(!g.stock.give(1))
  const stop = g.scope.on('campaign:before', (e) => e.cancel(), { target: 'give' })
  assert.ok(!g.stock.give(0))
  stop()
  assert.ok(g.stock.give(0))
  assert.ok(!g.stock.give(0))
  assert.ok(!g.stock.give(1, 0))
  assert.equal(g.stock.count(0), 0)
  assert.equal(g.stock.stored(1), 1)
  assert.equal(g.party[0].hp, 2)
  assert.throws(() => new Game(port({ inventory: { access: 'all' } })), RangeError)
})

test('脚本可为一次性结算显式开启待领。只有同一交易成功才写入标记', () => {
  const g = new Game(port()),
    r = { item: 1, count: 6 }
  assert.ok(!g.awardOnce('event', r))
  const block = g.scope.on('script:before', (e) => e.cancel())
  assert.ok(!g.awardOnce('event', r, { defer: true }))
  assert.equal(g.stock.pending(1), 0)
  block()
  assert.ok(g.awardOnce('event', r, { defer: true }))
  assert.ok(!g.awardOnce('event', r, { defer: true }))
  assert.equal(g.stock.pending(1), 2)
  assert.ok(g.award({ item: 1 }, { defer: true }))
  assert.equal(g.stock.pending(1), 3)
})
