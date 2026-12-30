import { test } from 'node:test'
import assert from 'node:assert/strict'
import { World } from '../src/engine/index.ts'

const run = (w, dt, ...keys) => w.step(dt, new Set(keys), new Set())
const rect = { x: 0, y: 0, w: 180, h: 112 }
const start = { id: 'yard', spawn: { x: 40, y: 48 }, bounds: rect }
const deck = { id: 'bridge', cols: 7, rows: 5, tileWidth: 24, tileHeight: 20, solid: [2], x: 6, y: 2 }

test('探测队员脚底最近的格子，实际推压时才触发。合并碰撞条中只打碎命中的一格', () => {
  const w = new World([{ ...start, tiles: [deck] }])
  const changes = []
  w.events.on('world:pressure', (e) => {
    const { direction, phase, dt, duration, obstacle, at, attempt } = e.data
    changes.push(e.data)
    assert.equal(e.target, 'bridge')
    assert.equal(direction, 'right')
    assert.equal(obstacle.kind, 'tile')
    assert.equal(obstacle.cell.gid, 2)
    assert.equal(obstacle.cell.value, 0x80000002)
    assert.deepEqual(obstacle.rect, { x: 78, y: 42, w: 24, h: 20 })
    assert.ok(Object.isFrozen(obstacle.cell) && Object.isFrozen(at))
    assert.ok(at.x <= 71 && attempt.x > 71)
    if (phase === 'hold' && duration >= 0.075) {
      assert.ok(dt <= 1 / 120)
      const { col, row, layer } = obstacle.cell
      w.tiles.paint([{ layer, col, row, value: 0 }])
    }
  })
  assert.ok(w.tiles.fill('bridge', { x: 3, y: 2, w: 3, h: 1 }, 0x80000002))
  assert.equal(w.room.solids.length, 1)
  assert.equal(w.obstacle({ x: 125, y: 48 }).cell.col, 4)
  assert.equal(w.obstacle({ x: 153, y: 48 }).cell.col, 5)
  assert.equal(w.obstacle({ x: 71, y: 48 }), undefined)
  assert.equal(changes.length, 0)
  const motion = []
  w.scene.on('world:motion', (e) => motion.push(e.data))
  run(w, 0.45, 'right')
  assert.equal(motion.length, 54)
  assert.ok(Math.abs(motion.reduce((s, v) => s + v.dx, 0) - (w.hero.x - start.spawn.x)) < 1e-6)
  assert.equal(changes[0].phase, 'begin')
  assert.equal(changes.at(-1).phase, 'end')
  assert.equal(changes.at(-1).dt, 0)
  assert.equal(changes.filter((v) => v.phase === 'begin').length, 1)
  assert.equal(w.tiles.get('bridge', 3, 2), 0)
  assert.equal(w.tiles.get('bridge', 4, 2), 0x80000002)
  assert.ok(w.hero.x > 78 && w.hero.x < 95)
  assert.deepEqual(w.events.diagnostics.issues, [])
})

test('斜向同时抵住两面墙，每轴独立持有和释放。边界与命名静态地形可分别识别', () => {
  const w = new World([
    { ...start, spawn: { x: 0, y: 48 }, solids: [{ id: 'lintel', x: 0, y: 24, w: 90, h: 21 }] },
  ])
  const changes = []
  const release = w.scene.on('world:pressure', ({ data: d, target }) =>
    changes.push([target, d.obstacle.kind, d.phase, d.duration]),
  )
  run(w, 1 / 60, 'up', 'left')
  assert.deepEqual(changes.slice(0, 2), [
    ['left', 'edge', 'begin', 1 / 120],
    ['lintel', 'wall', 'begin', 1 / 120],
  ])
  assert.deepEqual(changes[3], ['lintel', 'wall', 'hold', 1 / 60])
  run(w, 1 / 120, 'left')
  assert.deepEqual(changes.at(-1), ['lintel', 'wall', 'end', 1 / 60])
  run(w, 1 / 120)
  assert.deepEqual(changes.at(-1), ['left', 'edge', 'end', 0.025])
  release()
  run(w, 1, 'left')
  assert.equal(changes.length, 7)
  assert.throws(() => w.obstacle({ x: NaN, y: 2 }), RangeError)
})

test('动态物件推压沿用实际占地，重叠可以离开，替换与读档不会带入上一段累计时间', () => {
  const w = new World([start])
  w.registerPrefab('block', { name: '冰块', lines: [], body: { x: -6, y: -8, w: 12, h: 16 } })
  assert.ok(w.place({ id: 'ice', prefab: 'block', x: 56, y: 48 }))
  assert.deepEqual(w.obstacle({ x: 50, y: 48 }), {
    kind: 'npc',
    id: 'ice',
    rect: { x: 50, y: 40, w: 12, h: 16 },
  })
  assert.equal(w.obstacle({ x: 51, y: 48 }, { x: 50, y: 48 }), undefined)
  const held = []
  w.events.on('world:pressure', ({ data: d }) => held.push([d.phase, d.obstacle.id, d.duration]))
  run(w, 0.05, 'right')
  assert.ok(held.length >= 2)
  assert.equal(held[0][0], 'begin')
  assert.equal(held[0][1], 'ice')
  const snap = w.save()
  assert.ok(w.restore(snap))
  run(w, 1 / 120, 'right')
  assert.deepEqual(held.at(-1), ['begin', 'ice', 1 / 120])
  const temp = w.scene.fork()
  w.bodies.patch(() => null, temp)
  assert.equal(w.obstacle({ x: 50, y: 48 }), undefined)
  run(w, 0.13, 'right')
  assert.equal(held.at(-1)[0], 'end')
  temp.dispose()
  assert.equal(w.obstacle(w.hero).kind, 'npc')
  run(w, 0.2, 'right')
  assert.ok(w.hero.x > 70)
  assert.deepEqual(w.events.diagnostics.issues, [])
})

test('高速度撞墙时能当场换房，旧墙和下一轴的通知不会追到新房', () => {
  const w = new World([
    { ...start, solids: [{ x: 80, y: 0, w: 0.1, h: 100 }] },
    { id: 'next', spawn: { x: 11, y: 22 } },
  ])
  const log = []
  w.scene.on('world:drive', (e) => {
    e.data.motion = { vx: 23000, vy: 0 }
  })
  w.events.on('world:pressure', ({ data: d }) => {
    log.push(d.phase)
    assert.equal(d.attempt.x > 73, true)
    w.travel('next')
  })
  run(w, 0.08)
  assert.equal(w.room.id, 'next')
  assert.equal(w.hero.x, 11)
  run(w, 0.1)
  assert.deepEqual(log, ['begin'])
  assert.deepEqual(w.events.diagnostics.issues, [])
})
