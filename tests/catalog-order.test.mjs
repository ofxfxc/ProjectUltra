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

function numbered() {
  const data = port({}, [{ text: '这些也拿上。', reward: { item: 1, count: 8 } }])
  data.items = data.items.map((v, i) => ({ ...v, id: ['key', 'snack', 'ice'][i] }))
  data.gear = [
    { ...data.gear[0], id: 'boat', count: 1 },
    { id: 'sail', slot: 'armor', name: '帆', count: 3, defense: 4 },
    { id: 'rod', slot: 'weapon', name: '杆', attack: 3, count: 2 },
  ]
  data.armorSlots = 2
  return data
}
function load() {
  const project = numbered()
  const g = new Game(project)
  press(g)
  press(g)
  g.equip(0, 0, 'armor')
  g.equip(0, 1, 'armor2')
  g.equip(0, 2, 'weapon')
  return save(g)
}
test('目录重排、插入物品后，按编号同时迁移随身、寄存、待领、背包装备和已穿戴的三个槽位', () => {
  const s = load(),
    old = structuredClone(s),
    p = numbered()
  p.items = [
    p.items[2],
    { id: 'coin', kind: 'key', name: '旧币', count: 10, heal: 0 },
    p.items[0],
    p.items[1],
  ]
  p.gear = [
    p.gear[1],
    p.gear[2],
    { id: 'claw', slot: 'weapon', name: '钩爪', count: 6, attack: 4 },
    p.gear[0],
  ]
  const g = new Game(p)
  assert.ok(g.restore(s))
  assert.deepEqual(s, old)
  assert.equal(g.itemIndex('snack'), 3)
  assert.equal(g.itemIndex('missing'), -1)
  assert.equal(g.gearIndex('boat'), 3)
  assert.equal(g.stock.count(2), 1)
  assert.equal(g.stock.count(1), 0)
  assert.equal(g.stock.stored(3), 3)
  assert.equal(g.stock.pending(3), 4)
  assert.deepEqual(save(g).items, [0, 0, 1, 2])
  assert.deepEqual(g.gear, [2, 1, 0, 0])
  assert.deepEqual(g.equipped, [{ armor: 3, armor2: 0, weapon: 1 }])
  assert.equal(g.party[0].attack, 7)
  assert.equal(g.party[0].defense, 5)
  const original = new Game(numbered())
  assert.ok(original.restore(save(g)))
  assert.deepEqual(save(original), s)
})
test('拒绝半套、空白或撞名的目录。旧下标项目保持旧存档结构', () => {
  for (const field of ['items', 'gear']) {
    for (const bad of [undefined, '', '  ', 5, numbered()[field][1].id]) {
      const data = numbered()
      data[field][0].id = bad
      assert.throws(() => new Game(data), RangeError)
    }
  }
  const old = save(new Game(port()))
  assert.equal(old.campaign.itemIds, undefined)
  assert.equal(old.campaign.gearIds, undefined)
})
test('不吞掉仍有存量、欠领、已穿装备的项目。失败时不覆盖现有进度', () => {
  const original = load()
  for (const change of [
    (s) => {
      s.campaign.itemIds[1] = 'deleted'
    },
    (s) => {
      s.items[1] = 0
      s.campaign.storage[1] = 0
      s.campaign.itemIds[1] = 'deleted'
    },
    (s) => {
      s.campaign.gearIds[0] = 'deleted'
    },
    (s) => {
      s.campaign.itemIds[0] = 'snack'
    },
    (s) => {
      s.campaign.gearIds.pop()
    },
    (s) => {
      s.campaign.gearIds = null
    },
    (s) => {
      s.campaign.itemIds = {}
    },
    (s) => {
      s.campaign.storage = []
    },
    (s) => {
      s.campaign.equipped[0].armor = '0'
    },
  ]) {
    const g = new Game(numbered())
    const before = save(g),
      bad = structuredClone(original)
    change(bad)
    assert.ok(!g.restore(bad))
    assert.deepEqual(save(g), before)
  }
})
test('迁移脚本先执行，能显式重命名或清算已下架的物品。之后才按当前顺序载入', () => {
  const p = numbered(),
    s = load()
  p.items[0].id = 'token'
  p.items.pop()
  p.migrations = [
    (snap) => {
      snap.campaign.itemIds[0] = 'token'
    },
  ]
  const g = new Game(p)
  assert.ok(g.restore(s))
  assert.equal(g.stock.count(g.itemIndex('token')), 1)
  assert.equal(s.campaign.itemIds[0], 'key')
  assert.deepEqual(save(g).campaign.itemIds, ['token', 'snack'])
})
test('从未启用编号的存档与等长的首个编号版本兼容，随后去掉编号则必须先做迁移', () => {
  const p = numbered(),
    old = numbered()
  for (const row of [...old.gear, ...old.items]) delete row.id
  const first = new Game(p)
  assert.ok(first.restore(save(new Game(old))))
  assert.ok(!new Game(old).restore(save(first)))
})
