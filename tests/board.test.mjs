import test from 'node:test'
import assert from 'node:assert/strict'
import { World, canSee } from '../src/engine/index.ts'

const deck = Object.freeze({
  id: 'deck',
  cols: 12,
  rows: 4,
  x: 8,
  y: 8,
  tileWidth: 24,
  tileHeight: 16,
  solid: [2],
  data: Object.freeze(Array(48).fill(1)),
})
const gate = { ...deck, id: 'gate', requires: 'lock', data: undefined }
const room = { id: 'pier', spawn: { x: 20, y: 32 }, tiles: [deck, gate] }
const far = { ...room, id: 'far' }
const world = () => new World([room, far])
const run = (w, n, ...keys) => w.step(n, new Set(keys), new Set())
const change = (col, value = 2, layer = 'deck') => ({ layer, col, row: 1, value })
const saved = (w) => JSON.parse(JSON.stringify(w.save()))

test('格子与世界坐标共用偏移，保留翻转位，校验尺寸、编号与图层名', () => {
  const w = world(),
    a = w.tiles
  assert.equal(a.room, 'pier')
  assert.equal(a.at('deck', { x: 7.999, y: 8 }), undefined)
  assert.equal(a.get('deck', 0, -1), undefined)
  assert.deepEqual(a.bounds('deck', 2, 1), { x: 56, y: 24, w: 24, h: 16 })
  assert.equal(a.paint([change(2, 0xa0000002)]), true)
  assert.deepEqual(a.at('deck', { x: 56, y: 24 }), { ...change(2, 0xa0000002), gid: 2 })
  assert.deepEqual(w.room.solids, [{ x: 56, y: 24, w: 24, h: 16 }])
  assert.equal(deck.data[14], 1)
  for (const def of [
    { id: '' },
    { cols: 0 },
    { data: [0] },
    { solid: [0] },
    { tileWidth: 0 },
    { x: NaN },
    { data: [...deck.data.slice(1), 0x1_0000_0000] },
  ])
    assert.throws(() => new World([{ ...room, tiles: [{ ...deck, ...def }] }]))
  assert.throws(() => new World([{ ...room, tiles: [deck, deck] }]), /重复/)
})
test('整批先验证后提交。取消、修改、无变化、无效批次及递归写入', () => {
  const w = world(),
    b = w.tiles,
    updates = []
  const off = w.events.on('tile:before', (e) => {
    if (e.data.edits.length === 1) e.cancel()
  })
  assert.equal(b.paint([change(2)]), false)
  off()
  w.events.on('tile:change', (e) =>
    updates.push([e.target, b.revision, e.data.changes, w.room.solids.length]),
  )
  for (const edit of [
    change(3, -1),
    change(3, NaN),
    change(3, 0x1_0000_0000),
    change(2),
    change(14),
    change(0.1),
    change(3, 0, 'missing'),
  ])
    assert.equal(b.paint([change(2), edit]), false)
  assert.equal(b.fill('deck', { x: 2, y: 2, w: 100, h: 2 }, 5), false)
  assert.equal(b.get('deck', 2, 1), 1)
  assert.equal(b.revision, 0)
  const stop = w.events.on('tile:before', (e) => {
    e.data.edits[0].value = 2
    assert.equal(b.paint([change(1)]), false)
  })
  const edits = [change(2, 4), change(2, 4, 'gate')]
  assert.equal(b.paint(edits), true)
  assert.equal(edits[0].value, 4)
  stop()
  assert.equal(b.paint([change(2)]), true)
  assert.deepEqual(updates, [
    [
      'pier',
      1,
      [
        { ...change(2), previous: 1, gid: 2 },
        { ...change(2, 4, 'gate'), previous: 0, gid: 4 },
      ],
      1,
    ],
  ])
  assert.equal(w.events.diagnostics.issues.at(-1).code, 'reentry')
})
test('条件地形与视线、行走、角色占位同步。合并连续横墙后只暂缓脚下格', () => {
  const w = world(),
    b = w.tiles
  const visible = () =>
    canSee({ x: 200, y: 32, dir: 'left', state: 'idle' }, { radius: 256 }, w.hero, w.room)
  assert.ok(b.fill('gate', { x: 0, y: 1, w: 5, h: 1 }, 2))
  assert.ok(visible())
  w.record({ set: 'lock' })
  assert.equal(visible(), false)
  assert.equal(
    w.room.solids.reduce((n, c) => n + c.w, 0),
    96,
  )
  run(w, 0.25, 'right')
  assert.ok(w.hero.x <= 25)
  run(w, 0.5, 'down')
  assert.deepEqual(w.room.solids, [{ x: 8, y: 24, w: 120, h: 16 }])
  w.record({ clear: 'lock' })
  assert.deepEqual(w.room.solids, [])
})

test('跨房间差量与原图分离。读档原子替换并拒绝过期句柄和坏数据', () => {
  const w = world(),
    old = w.tiles
  assert.ok(w.grid('far').paint([change(3)]))
  assert.ok(w.tiles.paint([change(5, 0)]))
  assert.equal(w.travel('far', { x: 85, y: 32 }), false)
  assert.equal(w.travel('far'), true)
  assert.deepEqual(w.room.solids, [{ x: 80, y: 24, w: 24, h: 16 }])
  const save = saved(w)
  assert.equal(save.tiles.length, 2)
  for (const bad of [
    null,
    5,
    {},
    [...save.tiles, {}],
    [...save.tiles, save.tiles[1]],
    [{ ...save.tiles[0], room: 'void' }],
    [{ ...save.tiles[1], value: undefined }],
  ]) {
    assert.equal(w.restore({ ...save, tiles: bad }), false)
    assert.deepEqual(saved(w), save)
  }
  assert.ok(w.tiles.paint([{ layer: 'deck', col: 3, row: 1 }]))
  assert.deepEqual(w.room.solids, [])
  assert.ok(w.restore(save))
  assert.deepEqual(saved(w), save)
  assert.equal(old.paint([change(5)]), false)
  assert.ok(w.travel('pier'))
  assert.equal(w.tiles.get('deck', 5, 1), 0)
  assert.equal(w.grid('far').get('deck', 3, 1), 2)
  assert.ok(w.restore({ ...save, tiles: undefined }))
  assert.equal(saved(w).tiles, undefined)
  assert.deepEqual(w.room.solids, [])
})
test('高速移动逐格进入，离开先于进入。跨场景后不处理旧房间事件', () => {
  const seam = { id: 'line', cols: 200, rows: 1, x: 20, y: 30, tileWidth: 1, tileHeight: 4 }
  const w = new World([{ ...room, tiles: [seam, { ...seam, id: 'second' }] }, far])
  const seen = []
  w.events.on('world:drive', (e) => {
    e.data.motion.vx = 12000
  })
  for (const key of ['tile:enter', 'tile:leave'])
    w.events.on(key, (e) => {
      seen.push([key, e.target, e.data.cell.col])
      if (e.data.cell.col === 4 && key === 'tile:enter') w.travel('far')
    })
  run(w, 0.1, 'right')
  assert.equal(w.room.id, 'far')
  assert.deepEqual(seen.slice(0, 4), [
    ['tile:leave', 'line', 0],
    ['tile:enter', 'line', 1],
    ['tile:leave', 'second', 0],
    ['tile:enter', 'second', 1],
  ])
  assert.equal(seen.length, 14)
  assert.deepEqual(seen.at(-1), ['tile:enter', 'line', 4])
  assert.equal(w.hero.x, room.spawn.x)
})
test('脚下事件立即改格生效，旧视线与行进路线同一子步失效', () => {
  const w = world()
  w.events.on('world:drive', (e) => {
    e.data.motion.vx = 12000
  })
  w.events.on('tile:enter', (e) => {
    if (e.target === 'deck' && e.data.cell.col === 1) w.tiles.paint([change(2)])
  })
  run(w, 0.1, 'right')
  assert.ok(w.hero.x <= 49 && w.hero.x > 48)
  assert.deepEqual(w.room.solids, [{ x: 56, y: 24, w: 24, h: 16 }])
  assert.equal(w.tiles.revision, 1)
})
test('旧描述经物件重建、离场回调和覆盖还原仍与图块同步', () => {
  const w = world()
  w.registerPrefab('mark', { name: 'Mark', passable: true, lines: [] })
  w.tiles.paint([change(3)])
  assert.ok(w.place({ id: 'm', x: 172, y: 32, prefab: 'mark' }))
  assert.equal(w.room.solids.length, 1)
  assert.ok(w.remove('m'))
  assert.equal(w.room.solids.length, 1)
  w.events.on('room:leave', () => w.grid('far').paint([change(2)]))
  assert.ok(w.travel('far'))
  assert.deepEqual(w.room.solids, [{ x: 56, y: 24, w: 24, h: 16 }])
})

test('稀疏大图无需整行扫描。碰撞按行排序，在复原格子和重新载入后稳定', () => {
  const w = new World([
    { ...room, tiles: [{ ...gate, id: 'deck', requires: undefined, cols: 1_000_000_000 }] },
  ])
  const board = w.tiles
  for (const row of [2, 0, 1]) assert.ok(board.paint([{ ...change(980_000_000), row }]))
  assert.ok(board.fill('deck', { x: 980_000_001, y: 1, w: 3, h: 1 }, 2))
  assert.deepEqual(
    w.room.solids.map((r) => r.y),
    [8, 24, 40],
  )
  assert.equal(w.room.solids[1].w, 96)
  const before = w.room.solids
  assert.ok(w.restore(saved(w)))
  assert.deepEqual(w.room.solids, before)
  assert.ok(w.tiles.fill('deck', { x: 980_000_000, y: 1, w: 4, h: 1 }))
  assert.deepEqual(
    w.room.solids.map((r) => r.y),
    [8, 40],
  )
})
