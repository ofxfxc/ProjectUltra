/** @file 用独立的全可见图和 Dijkstra 检查通道扫掠、拐角裁剪和 A*。测试中不比较等长路线的走法。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Navigation, World } from '../src/engine/index.ts'
import { blocked, distance, walkable } from '../src/engine/world/terrain.ts'

const at = (x, y) => ({ x, y })

function reference(room) {
  const corners = []
  const walls = []
  for (const r of room.solids) {
    for (const x of [r.x - 7, r.x + r.w + 7])
      for (const y of [r.y - 3, r.y + r.h + 3]) if (walkable(room, { x, y })) corners.push({ x, y })
    walls.push({ x: r.x - 7 + 1e-6, y: r.y - 3 + 1e-6, w: r.w + 14 - 2e-6, h: r.h + 6 - 2e-6 })
  }
  const clear = (a, b) => !walls.some((w) => blocked(a, b, w))
  function shortest(start, end) {
    if (!walkable(room, start) || !walkable(room, end)) return Infinity
    const points = [start, ...corners, end],
      d = points.map(() => Infinity)
    d[0] = 0
    const left = new Set(points.keys())
    while (left.size) {
      let index = -1,
        cost = Infinity
      for (const i of left)
        if (d[i] < cost) {
          index = i
          cost = d[i]
        }
      if (index === -1 || index === points.length - 1) return cost
      left.delete(index)
      for (const j of left) {
        const next = cost + distance(points[index], points[j])
        if (next < d[j] && clear(points[index], points[j])) d[j] = next
      }
    }
    return Infinity
  }
  return { clear, shortest }
}

function check(n, room, oracle, a, b) {
  const route = n.route(a, b)
  const length = oracle.shortest(a, b)
  assert.equal(n.reachable(a, b), length !== Infinity)
  assert.equal(!!route.length, length !== Infinity)
  if (!route.length) return
  assert.deepEqual(route.at(-1), b)
  let sum = 0,
    p = a
  for (const q of route) {
    assert.ok(walkable(room, q))
    assert.ok(oracle.clear(p, q))
    assert.ok(n.clear(p, q))
    sum += distance(p, q)
    p = q
  }
  assert.ok(Math.abs(sum - length) < 1e-6, 'route=' + sum + ' expected=' + length)
}

test('比较任意角路线，覆盖相交墙、凹角、相切缝隙、同列与重复障碍，重复查询不污染原图', () => {
  let seed = 17052
  const next = (n) =>
    Math.floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n)
  let total = 0
  for (let i = 0; i < 70; i++) {
    const walls = Array.from({ length: 2 + next(12) }, () =>
      i % 2
        ? { x: next(160) - 80, y: next(160) - 80, w: 1 + next(40), h: 1 + next(32) }
        : { x: next(8) * 18 - 65, y: next(8) * 18 - 69, w: next(2) * 18 + 4, h: next(2) * 18 + 12 },
    )
    const room = { bounds: { x: -80, y: -80, w: 160, h: 160 }, solids: [...walls, walls[0]] }
    const n = new Navigation(room),
      oracle = reference(room)
    for (let j = 0; j < 21; j++) {
      const p = () =>
        i % 2 ? at(next(161) - 80, next(161) - 80) : at(9 * next(17) - 72, 9 * next(17) - 72)
      const a = p(),
        b = p()
      check(n, room, oracle, a, b)
      check(n, room, oracle, b, a)
      total++
    }
  }
  assert.equal(total, 1470)
})

test('局部占地与锚点独立，恰好通过 6 像素通道。亚像素薄墙挡住更大的角色', () => {
  const room = {
    bounds: { x: -99, y: -75, w: 210, h: 144 },
    solids: [
      { x: -6, y: -78, w: 0.015, h: 75 },
      { x: -6, y: 3, w: 5, h: 84 },
    ],
  }
  const a = at(-90, 0),
    b = at(90, 0),
    c = at(-90, 2)
  const standard = new Navigation(room)
  const offset = new Navigation(room, { x: -7, y: -5, w: 14, h: 6 })
  const wide = new Navigation(room, { x: -7, y: -3, w: 14, h: 6.01 })
  assert.ok(standard.clear(a, b))
  assert.ok(!offset.clear(a, b))
  assert.ok(offset.clear(c, at(90, 2)))
  assert.ok(offset.reachable(a, b))
  assert.equal(wide.reachable(a, b), false)
  assert.deepEqual(wide.route(a, b), [])
  assert.equal(standard.walkable(at(-6, 0.1)), false)
  assert.equal(standard.walkable(at(-6, 0)), true)
  assert.deepEqual(standard.route(a, a), [a])
  assert.equal(standard.walkable(at(118, 0)), false)
  assert.equal(standard.reachable(a, at(NaN, 0)), false)
  assert.throws(() => new Navigation(room, { x: 1, y: 0, w: 0, h: 2 }))
  room.solids.length = 0
  assert.equal(wide.reachable(a, b), false)
})

test('实心格、剧情开关和读档使路径缓存按地形失效。旧查询仍可独立复用', () => {
  const a = at(10, 60),
    b = at(160, 60)
  const w = new World([
    {
      id: 'maze',
      spawn: a,
      bounds: { x: 0, y: 0, w: 192, h: 120 },
      solids: [{ x: 100, y: 0, w: 10, h: 120, requires: 'stop' }],
      tiles: [{ id: 's', tileWidth: 24, tileHeight: 24, cols: 8, rows: 5, solid: [1] }],
    },
  ])
  const first = w.navigation
  assert.deepEqual(first.route(a, b), [b])
  w.tiles.fill('s', { x: 2, y: 0, w: 1, h: 5 }, 1)
  const closed = w.navigation
  assert.notEqual(closed, first)
  assert.ok(!closed.reachable(a, b))
  const snap = w.save()
  w.tiles.paint([{ layer: 's', row: 3, col: 2, value: 0 }])
  const open = w.navigation
  assert.ok(open.reachable(a, b))
  assert.ok(!open.clear(a, b))
  const path = open.route(a, b)
  assert.ok(path.length > 1)
  path[0].x = 1e8
  path.at(-1).x = 10
  assert.equal(b.x, 160)
  assert.deepEqual(open.route(a, b).at(-1), b)
  assert.ok(open.route(a, b)[0].x < 100)
  w.record({ set: 'stop' })
  assert.ok(!w.navigation.reachable(a, b))
  assert.ok(w.restore(snap))
  assert.ok(!w.has('stop') && !w.navigation.reachable(a, b))
  assert.ok(open.reachable(a, b))
  assert.ok(first.clear(a, b))
})

test('大坐标平移不改变路线，密集错列的低内存退路也能绕行', () => {
  const wall = { x: 32, y: 48, w: 32, h: 40 }
  function translated(dx, dy) {
    const n = new Navigation({
      bounds: { x: dx, y: dy, w: 102, h: 125 },
      solids: [{ ...wall, x: wall.x + dx, y: wall.y + dy }],
    })
    return n.route(at(7 + dx, 63 + dy), at(98 + dx, 51 + dy)).map((p) => at(p.x - dx, p.y - dy))
  }
  assert.deepEqual(translated(-9e8, 4e9), translated(0, 0))
  const solids = Array.from({ length: 750 }, (_, i) => ({
    ...wall,
    x: wall.x + i / 100,
    y: wall.y + i / 1000,
  }))
  const n = new Navigation({ bounds: { x: 0, y: 0, w: 130, h: 125 }, solids })
  const path = n.route(at(10, 63), at(110, 63))
  assert.ok(path.length >= 3)
  assert.ok(n.reachable(at(10, 63), at(110, 63)))
})
