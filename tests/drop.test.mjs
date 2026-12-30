import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, openGround, Dice } from '../src/engine/index.ts'
import { walkable } from '../src/engine/world/terrain.ts'
import { project } from '../src/example/project.ts'
const room = { id: 'harbour', spawn: { x: 50, y: 80 }, solids: [{ x: 100, y: 100, w: 40, h: 24 }] }
const prefab = { name: 'box', passable: true, lines: [] }
const make = () =>
  new Game({
    ...project,
    seed: 17,
    rooms: [room, { ...room, id: 'next' }],
    plugins: [],
    prefabs: { red: prefab, blue: prefab },
  })
const at = { x: 120, y: 112 }

test('对照逐像素穷举验证近邻落点。含相交墙、重合边、边界、墙外目标和角色占位', () => {
  const dice = new Dice(77),
    pick = (n) => Math.floor(dice.roll() * n)
  const bounds = { x: 0, y: 0, w: 40, h: 28 }
  for (let i = 0; i < 240; i++) {
    const map = {
      bounds,
      solids: Array.from({ length: pick(9) }, () => ({
        x: pick(52) - 6,
        y: pick(36) - 4,
        w: pick(16) + 1,
        h: pick(9) + 1,
      })),
    }
    const point = { x: pick(56) - 8, y: pick(46) - 9 },
      radius = pick(48)
    const npcs = [
      { x: pick(40), y: pick(28), passable: i % 4 === 0 },
      { x: 20, y: 11, zone: {} },
    ]
    const dist = (p) => Math.hypot(p.x - point.x, p.y - point.y)
    let best
    for (let y = 0; y <= 28; y++)
      for (let x = 0; x <= 40; x++) {
        const p = { x, y }
        if (
          !walkable(map, p) ||
          npcs.some((n) => !n.passable && !n.zone && Math.abs(x - n.x) < 16 && Math.abs(y - n.y) < 9) ||
          dist(p) > radius
        )
          continue
        if (!best || dist(p) < dist(best)) best = p
      }
    assert.deepEqual(
      openGround(map, point, radius, npcs),
      best,
      JSON.stringify({ map, npcs, point, radius }),
    )
  }
  assert.deepEqual(openGround(room, { x: 120.1, y: 112.5 }, 20), { x: 120.1, y: 127 })
})
test('满墙、被取消和无候选时不推进随机流。可指定空结果、概率、条件与实例数据', () => {
  const g = make(),
    initial = g.events.dice.state
  const entries = [
    { prefab: 'red', weight: 0 },
    { prefab: 'blue', requires: 'on', data: { stack: 2 } },
  ]
  assert.equal(g.loot.drop('m', at, entries, 1), 'blocked')
  assert.equal(g.loot.drop('m', at, entries), 'empty')
  g.world.record({ set: 'on' })
  const off = g.events.on('drop:before', (e) => e.cancel())
  assert.equal(g.loot.drop('m', at, entries), 'cancelled')
  off()
  assert.equal(g.events.dice.state, initial)
  assert.equal(g.loot.drop('m', at, entries), 'spawned')
  assert.notEqual(g.events.dice.state, initial)
  assert.deepEqual(g.world.entity('m'), {
    room: room.id,
    id: 'm',
    prefab: 'blue',
    data: { stack: 2 },
    x: 120,
    y: 97,
  })
  assert.equal(g.loot.drop('m', at, entries), 'blocked')
  assert.equal(g.loot.drop('n', at, [{}]), 'empty')
  assert.equal(g.loot.drop('n', at, [{ weight: -1 }]), 'invalid')
  assert.equal(g.diagnostics.issues.at(-1).code, 'drop')
})
test('投放表改动不改变原表。读档复现权重选择，放置中离场不会误投', () => {
  const g = make(),
    table = [
      { weight: 2, prefab: 'red' },
      { weight: 1, prefab: 'blue' },
    ]
  g.events.on('drop:before', (e) => {
    e.data.entries[1].weight = 3
    e.data.at.x = 30
  })
  const save = g.save()
  function sequence() {
    return Array.from({ length: 15 }, (_, i) => {
      const id = 'drop' + i
      assert.equal(g.loot.drop(id, at, table), 'spawned')
      return g.world.entity(id)
    })
  }
  const a = sequence()
  assert.ok(a.every((row) => row.x === 30))
  assert.equal(new Set(a.map((row) => row.prefab)).size, 2)
  assert.equal(at.x, 120)
  assert.equal(table[1].weight, 1)
  assert.ok(g.restore(save))
  assert.deepEqual(sequence(), a)
  g.events.on('object:before', () => g.world.travel('next'))
  assert.equal(g.loot.drop('other', at, table), 'blocked')
  assert.equal(g.world.entity('other', 'harbour'), undefined)
  assert.equal(g.world.entity('other'), undefined)
})

test('掉落脚本可替换或调整数据，嵌套数据不会反向写入模板', () => {
  const g = make(),
    data = { counts: [2, 3] }
  g.events.on('drop:before', (e) => {
    e.data.entries[0].data.counts[0] = 4
  })
  assert.equal(g.loot.drop('x', at, [{ prefab: 'red', data }]), 'spawned')
  assert.equal(g.world.entity('x').data.counts[0], 4)
  assert.deepEqual(data, { counts: [2, 3] })
  assert.equal(g.loot.drop('z', at, [{ prefab: 'blue', data: { invalid: Infinity } }]), 'invalid')
})
