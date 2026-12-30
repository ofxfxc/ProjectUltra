/** @file 落点独立校验。整数矩形下用四邻域逐像素搜索，再同几何查询比较。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { openGround, Game, Dice } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { walkable } from '../src/engine/world/terrain.ts'

const bounds = { x: -16, y: -10, w: 47, h: 33 }
const inside = (p, r) => p.x > r.x && p.y > r.y && p.x < r.x + r.w && p.y < r.y + r.h
function exhaustive(room, target, { from, avoid, radius }) {
  const queue = [from],
    seen = new Set(),
    dist = (p) => Math.hypot(p.x - target.x, p.y - target.y)
  let best
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i],
      { x, y } = p,
      key = x + 128 * y
    if (seen.has(key)) continue
    seen.add(key)
    if (!walkable(room, p)) continue
    queue.push({ x: x - 1, y }, { x: x + 1, y }, { x, y: y - 1 }, { x, y: y + 1 })
    const d = dist(p)
    if (d > radius || avoid.some((r) => inside(p, r))) continue
    if (!best || d < dist(best) || (d === dist(best) && (y < best.y || (y === best.y && x < best.x))))
      best = p
  }
  return best
}

test('可达落点与逐像素穷举一致，包含分隔墙、仅一像素的通道、负坐标和禁区', () => {
  const dice = new Dice(2717),
    n = (max) => Math.floor(dice.roll() * max)
  for (let i = 0; i < 360; i++) {
    const box = () => ({ x: n(54) - 19, y: n(40) - 12, w: n(16) + 1, h: n(12) + 1 })
    const room = { bounds, solids: Array.from({ length: n(8) }, box) }
    const from = { x: n(48) - 16, y: n(34) - 10 },
      target = { x: n(66) - 24, y: n(43) - 17 }
    const options = { from, radius: n(66), avoid: Array.from({ length: n(5) }, box) }
    const expected = exhaustive(room, target, options)
    assert.deepEqual(
      openGround(room, target, options),
      expected,
      JSON.stringify({ room, target, options }),
    )
  }
})
test('只禁止落脚不会封路，物件和地形可真正隔断。允许沿墙边抵达', () => {
  const room = { bounds }
  const target = { x: 24, y: 4 }
  const looksLikeWall = { x: 5, y: -21, w: 5, h: 50 }
  const npc = { x: 0, y: 0, body: looksLikeWall }
  const options = { from: { x: -12, y: 9 }, radius: 30, avoid: [looksLikeWall] }
  assert.deepEqual(openGround(room, target, options), target)
  assert.deepEqual(openGround(room, target, options, [npc]), { x: -2, y: 4 })
  assert.deepEqual(openGround(room, target, options, [{ ...npc, passable: true }]), target)
  assert.deepEqual(
    openGround({ ...room, solids: [looksLikeWall] }, target, { ...options, radius: 25 }),
    undefined,
  )
  assert.throws(() => openGround(room, target, { from: { x: NaN, y: 0 } }))
  assert.throws(() => openGround(room, target, { avoid: [{ ...looksLikeWall, h: 0 }] }))
})

test('投放钩子能改写起点与避让区，拦截不改变调用方参数，没落点不消耗随机流', () => {
  const wall = { x: 120, y: 0, w: 20, h: 432 }
  const g = new Game({
    ...project,
    seed: 81,
    plugins: [],
    prefabs: { gift: { name: 'tea', lines: [], passable: true } },
    rooms: [{ id: 'room', spawn: { x: 72, y: 113 }, solids: [wall] }],
  })
  const at = { x: 153, y: 110 },
    pool = [{ prefab: 'gift' }]
  const options = { from: { x: 78, y: 116 }, avoid: [{ x: 86, y: 102, w: 40, h: 14 }] }
  const copy = structuredClone(options)
  const start = g.events.dice.state
  assert.equal(g.loot.drop('one', at, pool, { ...options, radius: 30 }), 'blocked')
  assert.equal(g.loot.drop('one', at, pool, { from: { x: NaN, y: 10 } }), 'invalid')
  assert.equal(g.events.dice.state, start)
  g.events.on(
    'drop:before',
    ({ data }) => {
      data.from.y = 127
      data.avoid[0].h = 24
    },
    { once: true },
  )
  assert.equal(g.loot.drop('one', at, pool, options), 'spawned')
  assert.deepEqual(g.world.entity('one'), { id: 'one', room: 'room', x: 113, y: 102, prefab: 'gift' })
  assert.deepEqual(options, copy)
  assert.ok(g.restore(g.save()))
  assert.equal(g.world.entity('one').y, 102)
  g.dispose()
})
