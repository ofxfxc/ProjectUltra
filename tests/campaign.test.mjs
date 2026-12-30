import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'

const none = new Set()
const press = (game) => game.step(1 / 60, none, new Set(['ok']))
const move = (game, action, seconds) => game.step(seconds, new Set([action]), none)
const save = (game) => JSON.parse(JSON.stringify(game.save()))

function project(lines) {
  return {
    id: 'harbor',
    rooms: [
      {
        id: 'quay',
        spawn: { x: 60, y: 80 },
        npcs: [{ id: 'guide', name: '摆渡人', x: 110, y: 80, lines }],
      },
    ],
    heroes: [
      { name: '蓝', hp: 10, maxHp: 30, attack: 10, defense: 1, skills: [] },
      { name: '红', hp: 20, attack: 4, skills: [] },
    ],
    items: [{ name: '饼干', heal: 8, count: 1 }],
    gold: 30,
    gear: [
      { name: '长杆', slot: 'weapon', attack: 7, count: 1 },
      { name: '皮甲', slot: 'armor', defense: 3 },
      { name: '竹枝', slot: 'weapon', attack: 2, count: 1 },
    ],
    shops: {
      port: {
        name: '渡口商店',
        stock: [
          { item: 0, price: 7 },
          { gear: 1, price: 12 },
        ],
        heal: 5,
      },
    },
    encounters: {
      gull: {
        enemies: [{ name: '小海鸥', hp: 16, acts: [{ name: '喂食', mercy: 100 }] }],
        waves: [() => ({ box: { left: 0, right: 80, top: 0, bottom: 80 }, duration: 1 })],
      },
    },
  }
}

test('商店按商品序号交易，已穿装备不可出售，存读档后可继续购物并返回对话', () => {
  const content = project([
    { text: '逛一逛？', choices: [{ text: '好', shop: 'port', set: 'visited' }] },
    { text: '欢迎再来', requires: 'visited' },
  ])
  const game = new Game(content)
  assert.equal(game.buy(0), false)
  press(game)
  press(game)
  assert.equal(game.shop.name, '渡口商店')
  assert.equal(game.world.has('visited'), false)
  assert.ok(game.buy(0))
  assert.ok(game.sell(0))
  assert.equal(game.bag[0].count, 1)
  assert.equal(game.gold, 26)
  assert.ok(game.buy(1))
  assert.ok(game.equip(0, 1))
  assert.equal(game.sell(1), false)
  assert.equal(game.gold, 14)
  const loaded = new Game(content)
  assert.ok(loaded.restore(save(game)))
  assert.equal(loaded.world.shop, 'port')
  assert.equal(loaded.equipped[0].armor, 1)
  assert.ok(loaded.unequip(0, 'armor'))
  assert.ok(loaded.sell(1))
  assert.equal(loaded.gold, 20)
  assert.ok(loaded.heal())
  assert.equal(loaded.party[0].hp, 30)
  assert.equal(loaded.heal(), false)
  assert.equal(loaded.gold, 15)
  assert.ok(loaded.buy(1))
  assert.equal(loaded.buy(0), false)
  assert.equal(loaded.gold, 3)
  assert.ok(loaded.closeShop())
  assert.equal(loaded.world.dialogue.text, '欢迎再来')
  assert.equal(loaded.closeShop(), false)
  assert.equal(loaded.sell(1), false)
  assert.equal(game.gold, 14)
  assert.equal(game.party[0].hp, 10)
})

test('换装按基础属性重新计算，带入战斗并影响实际受击与普攻伤害', () => {
  const content = project([])
  content.gear[1].count = 1
  const game = new Game(content)
  assert.ok(game.equip(0, 0))
  assert.equal(game.equip(1, 0), false)
  assert.ok(game.equip(0, 2))
  assert.equal(game.party[0].attack, 12)
  assert.deepEqual(game.gear, [1, 1, 0])
  assert.ok(game.equip(0, 1))
  assert.equal(game.party[0].defense, 4)
  const combat = game.encounter('gull').combat
  assert.ok(combat.plan({ kind: 'attack', target: 0 }))
  assert.ok(combat.plan({ kind: 'defend', target: 0 }))
  combat.resolve(1)
  assert.equal(combat.enemies[0].hp, 4)
  assert.equal(combat.hit(0, 8), 4)
  assert.equal(game.party[0].hp, 10)
  assert.ok(game.use(0, 0))
  assert.equal(game.party[0].hp, 18)
  assert.equal(game.use(0, 0), false)
  assert.ok(game.unequip(0, 'weapon'))
  assert.equal(game.party[0].attack, 10)
})

test('一次性宝箱、条件台词、变量和出口分支可跨存档续接', () => {
  const condition = { variable: 'keys', min: 2, max: 2 }
  const content = project([
    {
      text: '拿到钥匙',
      portrait: 'bird',
      voice: 220,
      speed: 30,
      add: { keys: 2 },
      set: 'found',
      reward: { gold: 10, gear: 1, item: 0, count: 2, heal: true },
    },
    { text: '还缺一把', when: { variable: 'keys', max: 1 } },
    { text: '门开了', when: condition, clear: 'found', set: 'opened' },
  ])
  const room = content.rooms[0]
  room.npcs[0].hiddenBy = 'opened'
  room.npcs.push({ id: 'guest', name: '客人', x: 150, y: 180, lines: [], when: condition })
  room.exits = [{ x: 25, y: 0, w: 1, h: 200, to: 'gate', when: condition }]
  content.rooms.push({ id: 'gate', spawn: { x: 500, y: 300 } })
  const game = new Game(content)
  assert.equal(game.world.npcs.length, 1)
  press(game)
  assert.equal(game.world.dialogue.portrait, 'bird')
  assert.equal(game.world.dialogue.voice, 220)
  assert.equal(game.world.dialogue.speed, 30)
  press(game)
  assert.equal(game.world.dialogue.text, '门开了')
  assert.ok(game.world.has('found'))
  assert.equal(game.world.npcs.length, 2)
  assert.equal(game.gold, 40)
  assert.equal(game.bag[0].count, 3)
  assert.equal(game.party[0].hp, 30)
  assert.equal(game.gear[1], 2)
  const next = new Game(content)
  assert.ok(next.restore(save(game)))
  assert.equal(next.world.value('keys'), 2)
  press(next)
  assert.equal(next.world.has('found'), false)
  assert.deepEqual(
    next.world.npcs.map((n) => n.id),
    ['guest'],
  )
  press(next)
  assert.equal(next.gold, 40)
  move(next, 'left', 0.4)
  assert.equal(next.world.room.id, 'gate')
})

test('进入触发区时执行剧情，停留期间不重复执行，重新进入后可再次触发', () => {
  const content = project([{ text: '浪花', add: { waves: 1 } }])
  Object.assign(content.rooms[0].npcs[0], { touch: 5, passable: true })
  const game = new Game(content)
  move(game, 'right', 1)
  assert.equal(game.world.dialogue.text, '浪花')
  press(game)
  move(game, 'right', 0.04)
  assert.equal(game.world.dialogue, undefined)
  move(game, 'right', 0.25)
  move(game, 'left', 0.5)
  press(game)
  assert.equal(game.world.value('waves'), 2)
})

test('战斗期间锁定背包与装备，胜利时按饶恕和击倒两种结果发放剧情奖励', () => {
  const content = project([
    {
      text: '小心！',
      encounter: 'gull',
      set: 'done',
      onSpare: 'friend',
      onDefeat: 'gone',
      reward: { gold: 5 },
    },
    { text: '海鸥留了下来', requires: 'friend' },
    { text: '海鸥消失了', requires: 'gone' },
  ])
  for (const spare of [true, false]) {
    const game = new Game(content)
    assert.ok(game.equip(0, 0))
    press(game)
    press(game)
    assert.equal(game.use(0, 0), false)
    assert.equal(game.unequip(0, 'weapon'), false)
    assert.equal(game.equip(1, 2), false)
    assert.equal(game.gold, 30)
    const loaded = new Game(content)
    assert.ok(loaded.restore(save(game)))
    const battle = loaded.battle
    assert.equal(battle.combat.party[0].attack, 17)
    for (const i of spare ? [1, 0, 0, 4, 0] : [0, 0, 5]) battle.choose(i)
    if (!spare) loaded.step(0.975, none, new Set(['ok']))
    assert.equal(battle.stage, 'log')
    press(loaded)
    assert.equal(press(loaded), 'won')
    assert.equal(loaded.gold, 35)
    assert.ok(loaded.world.has('done'))
    assert.equal(loaded.world.has('friend'), spare)
    assert.equal(loaded.world.has('gone'), !spare)
    assert.equal(loaded.world.dialogue.text, spare ? '海鸥留了下来' : '海鸥消失了')
  }
})

test('拒绝非法目录或存档，不污染已有数据，旧存档可使用项目初始配置', () => {
  assert.throws(() => new Game(project([{ text: '错误', shop: 'missing' }])), /未知商店/)
  assert.throws(() => new Game(project([{ text: '错误', reward: { item: 5 } }])), /奖励/)
  const game = new Game(project([]))
  assert.ok(game.equip(0, 0))
  const before = save(game)
  for (const bad of [
    { gold: -1 },
    { gear: [1.5, 0, 1] },
    { equipped: [{ armor: 0 }, {}] },
    { equipped: [{ weapon: 20 }, {}] },
    { equipped: [{ amulet: 0 }, {}] },
  ]) {
    assert.equal(game.restore({ ...before, campaign: { ...before.campaign, ...bad } }), false)
    assert.deepEqual(game.save(), before)
  }
  assert.equal(game.restore({ ...before, world: { ...before.world, variables: { keys: 1.23 } } }), false)
  assert.deepEqual(game.save(), before)
  delete before.campaign
  delete before.world.variables
  assert.ok(game.restore(before))
  assert.equal(game.party[0].attack, 10)
  assert.deepEqual(game.gear, [1, 0, 1])
})

test('动态报价影响购买、回收和恢复。失效折扣与多层撤销不影响有效价格', () => {
  const game = new Game(project([{ text: 'Shop', shop: 'port' }]))
  press(game)
  press(game)
  const life = game.scope.fork()
  const calls = []
  game.prices.patch(
    (base, ctx) => (ctx.kind === 'buy' ? base - 3 : ctx.kind === 'sell' ? base + 1 : 0),
    life,
  )
  game.prices.patch(() => -1, life)
  game.scope.on('campaign:after', (e) => calls.push([e.target, e.data.action.price, game.gold]))
  assert.equal(game.quote('buy', 0), 4)
  assert.equal(game.quote('buy', 9), undefined)
  assert.equal(game.quote('sell', 0), 4)
  assert.equal(game.quote('heal'), 0)
  assert.ok(game.buy(0))
  assert.ok(game.sell(0))
  assert.ok(game.heal())
  assert.ok(!game.heal())
  assert.deepEqual(calls, [
    ['buy', 4, 26],
    ['sell', 4, 30],
    ['heal', 0, 30],
  ])
  assert.equal(game.diagnostics.issues.at(-1).site, 'campaign.price')
  life.dispose()
  assert.equal(game.quote('buy', 0), 7)
  assert.equal(game.quote('sell', 0), 3)
  assert.equal(game.quote('heal'), 5)
  game.closeShop()
  assert.equal(game.quote('buy', 0), undefined)
})

test('可拒绝换装或奖励。第一笔生效后才执行后续操作，不能在写入前重入', () => {
  const game = new Game(project([]))
  const before = save(game)
  const actions = []
  let nested
  const lock = game.scope.on('campaign:before', (e) => {
    nested = game.award({ gold: 1 })
    e.cancel('locked')
  })
  assert.equal(game.use(0, 0), false)
  assert.equal(game.equip(0, 0), false)
  assert.equal(game.award({ gold: 21 }), false)
  assert.equal(nested, false)
  assert.deepEqual(save(game), before)
  lock()
  game.scope.on('campaign:after', (e) => {
    const { action } = e.data
    actions.push(action.kind)
    if (action.kind === 'use') game.award({ gear: 0, gold: 3 })
  })
  assert.ok(game.use(0, 0))
  assert.ok(game.equip(0, 0))
  assert.ok(game.unequip(0, 'weapon'))
  assert.deepEqual(actions, ['use', 'reward', 'equip', 'unequip'])
  assert.equal(game.gold, 33)
  assert.equal(game.gear[0], 2)
  assert.equal(game.party[0].hp, 18)
  assert.throws(() => game.award({ gold: 2, item: 10 }), RangeError)
  assert.equal(game.gold, 33)
  game.dispose()
  assert.equal(game.award({ gold: 2 }), false)
})

test('结算前离开商店不会让旧的商品行列继续扣款，取消时不触发 after', () => {
  const g = new Game(project([{ text: 'Shop', shop: 'port' }]))
  press(g)
  press(g)
  const after = []
  g.scope.on('campaign:before', (e) => e.cancel(), { target: 'sell' })
  g.scope.on('campaign:before', () => g.closeShop(), { target: 'buy' })
  g.scope.on('campaign:after', (e) => after.push(e.target))
  assert.equal(g.sell(0), false)
  assert.equal(g.buy(0), false)
  assert.deepEqual(after, [])
  assert.equal(g.gold, 30)
  assert.equal(g.bag[0].count, 1)
})
