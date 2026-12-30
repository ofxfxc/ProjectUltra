import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
const coin = { name: 'Coin', lines: [], passable: true, interaction: { enabled: true }, tags: ['loot'] }
const at = { id: 'bag', x: 45, y: 60 }
const room = { id: 'shore', spawn: { x: 35, y: 60 }, npcs: [{ ...at, ...coin, hiddenBy: 'lost' }] }
const make = (plugins = []) =>
  new Game({
    ...project,
    plugins,
    rooms: [room, { id: 'away', spawn: { x: 40, y: 60 } }],
    prefabs: { coin },
  })
const snapshot = (g) => JSON.parse(JSON.stringify(g.save()))
const has = (g) => g.world.npcs.some((n) => n.id === 'bag')
const pay = { gold: 12, item: 0, gear: 1, count: 2, heal: true }

test('无台词物件可按键拾取，物件移除和奖励在第一条完成通知中同时可见', () => {
  const seen = []
  const g = make([
    {
      id: 't/loot',
      api: 1,
      setup(api) {
        api.forObjects((life) => {
          if (!life.npc.tags?.includes('loot')) return
          life.scope.on(
            'npc:before',
            (e) => {
              e.cancel()
              api.game.loot.take(life.id, pay)
            },
            { target: life.id },
          )
        })
      },
    },
  ])
  const before = snapshot(g)
  g.party[0].hp = 1
  const old = g.bag[0].count,
    gear = g.gear[1]
  for (const event of [
    'pickup:before',
    'campaign:before',
    'object:before',
    'object:change',
    'campaign:after',
    'pickup:result',
  ])
    g.events.on(event, (e) => seen.push([event, has(g), g.gold, e.data.result]))
  g.events.on('pickup:before', (e) => {
    e.data.reward.gold++
  })
  g.step(0.01, new Set(), new Set(['ok']))
  assert.deepEqual(seen, [
    ['pickup:before', true, before.campaign.gold, undefined],
    ['campaign:before', true, before.campaign.gold, undefined],
    ['object:before', true, before.campaign.gold, undefined],
    ['object:change', false, before.campaign.gold + 13, undefined],
    ['campaign:after', false, before.campaign.gold + 13, undefined],
    ['pickup:result', false, before.campaign.gold + 13, 'taken'],
  ])
  assert.equal(g.party[0].hp, g.party[0].maxHp)
  assert.equal(g.bag[0].count, old + 2)
  assert.equal(g.gear[1], gear + 2)
  assert.equal(g.world.dialogue, undefined)
  assert.equal(pay.gold, 12)
  const copied = make()
  assert.ok(copied.restore(snapshot(g)))
  assert.equal(copied.loot.take('bag', pay), 'missing')
  assert.deepEqual(snapshot(copied), snapshot(g))
  assert.deepEqual(g.diagnostics.issues, [])
})

test('任一阶段取消、超出容量、无效奖励及递归拾取均不会丢失物件或重复入账', () => {
  const g = make(),
    start = snapshot(g)
  for (const event of ['pickup:before', 'campaign:before', 'object:before']) {
    const off = g.events.on(event, (e) => e.cancel())
    assert.equal(g.loot.take('bag', pay), 'cancelled')
    assert.deepEqual(snapshot(g), start)
    off()
  }
  assert.equal(g.loot.take('bag', pay, g.bag[0].count + 1), 'full')
  assert.equal(g.loot.take('bag', { gear: 1 }, g.gear[1]), 'full')
  assert.equal(g.loot.take('bag', { gold: Number.MAX_SAFE_INTEGER }), 'full')
  for (const bad of [
    {},
    { item: -1 },
    { gear: 100 },
    { gold: -5 },
    { item: 0, count: 0 },
    { heal: 'no' },
  ])
    assert.equal(g.loot.take('bag', bad), 'invalid')
  assert.deepEqual(snapshot(g), start)
  let nested
  g.events.on('campaign:before', () => {
    nested = g.loot.take('bag', pay)
  })
  assert.equal(g.loot.take('bag', pay), 'taken')
  assert.equal(nested, 'busy')
  assert.equal(g.gold, start.campaign.gold + 12)
})

test('领取期间同名替换、离场、条件隐藏不会领取后来者', () => {
  for (const phase of ['pickup:before', 'campaign:before', 'object:before']) {
    for (const action of ['replace', 'travel', 'hide']) {
      const g = make(),
        w = g.world,
        before = g.gold
      const off = g.events.on(phase, () => {
        off()
        if (action === 'replace') w.place({ ...at, prefab: 'coin' })
        if (action === 'travel') w.travel('away')
        if (action === 'hide') w.record({ set: 'lost' })
      })
      assert.equal(g.loot.take('bag', pay), 'changed', phase + action)
      assert.equal(g.gold, before)
      if (action === 'replace') assert.equal(w.entity('bag').prefab, 'coin')
    }
  }
})
test('spawn 保留已占用和曾移除的地图格位，动态物件可在拾取后重新投放', () => {
  const g = make(),
    w = g.world,
    request = { ...at, prefab: 'coin' }
  assert.equal(w.spawn(request), false)
  assert.ok(w.remove('bag'))
  assert.equal(w.spawn(request), false)
  const coin = { ...request, id: 'coin' }
  assert.ok(w.spawn(coin))
  assert.equal(w.spawn(coin), false)
  assert.equal(g.loot.take(coin.id, pay), 'taken')
  assert.ok(w.spawn(coin))
})

test('一次性奖励在首条完成通知里和标记一起出现。交易与剧情拦截都能取消，在存读档后也无法重复领取', () => {
  const g = make()
  const flag = 'shore.lighthouse.first'
  const base = g.gold
  const seen = []
  const take = () => g.awardOnce(flag, { gold: 17 })
  for (const type of ['campaign:before', 'script:before', 'script:after', 'campaign:after']) {
    g.events.on(type, () => seen.push([type, g.world.has(flag), g.gold]))
  }
  assert.throws(() => g.awardOnce(flag, { item: 88 }), RangeError)
  assert.equal(g.awardOnce('', { gold: 1 }), false)
  for (const type of ['campaign:before', 'script:before']) {
    g.events.on(type, (e) => e.cancel(), { once: true })
    assert.equal(take(), false)
    assert.equal(g.world.has(flag), false)
    assert.equal(g.gold, base)
  }
  g.events.on(
    'script:before',
    (e) => {
      e.data.event.set = 'elsewhere'
    },
    { once: true },
  )
  assert.equal(take(), false)
  assert.equal(g.world.has('elsewhere'), false)
  assert.equal(g.gold, base)
  seen.length = 0
  assert.ok(take())
  assert.deepEqual(seen, [
    ['campaign:before', false, base],
    ['script:before', false, base],
    ['script:after', true, base + 17],
    ['campaign:after', true, base + 17],
  ])
  assert.equal(take(), false)
  assert.ok(g.restore(snapshot(g)))
  assert.equal(take(), false)
  assert.equal(g.gold, base + 17)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
