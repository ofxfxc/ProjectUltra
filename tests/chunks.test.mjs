/** @file 验证原图、事件、碰撞、增量存档共用有符号格号。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { TileChunks, World } from '../src/engine/index.ts'

const strip = (x, y, data) => ({ x, y, width: data.length, height: 1, data })
const room = (chunks) => ({
  id: 'arch',
  spawn: { x: 80, y: 90 },
  bounds: { x: -400, y: -320, w: 800, h: 640 },
  tiles: [
    {
      id: 'bricks',
      cols: chunks.bounds.w,
      rows: chunks.bounds.h,
      tileWidth: 16,
      tileHeight: 24,
      x: 5,
      y: -7,
      chunks,
      solid: [9],
    },
  ],
})
const raw = () => [strip(2, 1, [8, 9]), strip(-2, -2, [9, 0x80000009]), strip(-4, -2, [0, 9])]
const arch = () => new World([room(new TileChunks(raw()))])

test('乱序、负坐标、翻转位、行段之间的空格及绝对边界', () => {
  const source = raw()
  const chunks = new TileChunks(source)
  source[1].data.fill(0)
  const w = new World([room(chunks)])
  assert.deepEqual(chunks.bounds, { x: -4, y: -2, w: 8, h: 4 })
  assert.equal(chunks.get(-1, -2), 0x80000009)
  assert.equal(chunks.get(2.5, 1), undefined)
  assert.equal(w.tiles.get('bricks', -5, -2), undefined)
  assert.equal(w.tiles.get('bricks', 4, 1), undefined)
  assert.equal(w.tiles.get('bricks', 1, 1), 0)
  assert.equal(w.tiles.get('bricks', 0, 0), 0)
  assert.equal(w.tiles.get('bricks', 3, 1), 9)
  assert.deepEqual(w.tiles.at('bricks', { x: -11, y: -55 }), {
    layer: 'bricks',
    col: -1,
    row: -2,
    value: 0x80000009,
    gid: 9,
  })
  assert.deepEqual(w.tiles.bounds('bricks', -2, -2), { x: -27, y: -55, w: 16, h: 24 })
  assert.deepEqual(w.room.solids, [
    { x: -43, y: -55, w: 48, h: 24 },
    { x: 53, y: 17, w: 16, h: 24 },
  ])
})

test('批量擦除、跨空区填墙、扩展原图后读档、恢复原格和撤销差异', () => {
  const w = arch()
  const reports = []
  w.scene.on('tile:change', ({ data }) =>
    reports.push(data.changes.map(({ col, row, gid }) => [col, row, gid])),
  )
  const bridge = { x: -2, y: -2, w: 4, h: 1 }
  assert.ok(w.tiles.fill('bricks', bridge, 0))
  assert.ok(w.tiles.fill('bricks', { x: -1, y: -1, w: 2, h: 1 }, 9))
  assert.deepEqual(reports, [
    [
      [-2, -2, 0],
      [-1, -2, 0],
    ],
    [
      [-1, -1, 9],
      [0, -1, 9],
    ],
  ])
  const save = JSON.parse(JSON.stringify(w.save()))
  assert.equal(save.tiles.length, 4)
  const expanded = new World([room(new TileChunks([...raw(), strip(-78, -30, [9])]))])
  assert.ok(expanded.restore(save))
  assert.equal(expanded.tiles.get('bricks', -78, -30), 9)
  assert.equal(expanded.tiles.get('bricks', -1, -2), 0)
  assert.equal(expanded.tiles.get('bricks', 0, -1), 9)
  assert.deepEqual(expanded.room.solids.slice(1), w.room.solids)
  assert.ok(expanded.tiles.fill('bricks', { x: -2, y: -2, w: 4, h: 2 }))
  assert.equal(expanded.tiles.get('bricks', -1, -2), 0x80000009)
  assert.equal(expanded.save().tiles, undefined)
  assert.deepEqual(expanded.room.solids.slice(1), arch().room.solids)
})

test('相隔一千万格的两段地形仍能改写、存档、合并碰撞，空区不需要整幅分配', () => {
  const chunks = new TileChunks([strip(-5000000, -25000, [9]), strip(5000000, 25000, [9])])
  const w = new World([room(chunks)])
  assert.equal(w.room.solids.length, 2)
  assert.ok(w.tiles.fill('bricks', { x: -1, y: 0, w: 3, h: 1 }, 9))
  assert.deepEqual(w.room.solids[1], { x: -11, y: -7, w: 48, h: 24 })
  assert.ok(w.restore(JSON.parse(JSON.stringify(w.save()))))
  assert.equal(w.tiles.get('bricks', 5000000, 25000), 9)
  assert.equal(w.tiles.get('bricks', -5000000, -25000), 9)
  assert.equal(w.save().tiles.length, 3)
})

test('空层的编辑范围、数据尺寸、冲突与越界都在构造阶段检查', () => {
  const extent = { x: -2, y: 3, w: 5, h: 3 }
  const chunks = new TileChunks([], extent)
  assert.equal(chunks.get(0, 3), 0)
  assert.equal(chunks.get(3, 3), undefined)
  assert.ok(new World([room(chunks)]).tiles.paint([{ layer: 'bricks', col: -1, row: 4, value: 7 }]))
  assert.throws(() => new TileChunks([]), /范围/)
  assert.throws(() => new TileChunks([strip(2, 5, [1, 2])], extent), /范围/)
  assert.throws(() => new TileChunks([strip(0, 0, [1]), strip(-1, 0, [2, 0])]), /重叠/)
  assert.throws(() => new TileChunks([strip(0, 0, [-1])]), /GID/)
  assert.throws(() => new TileChunks([strip(-0.5, 0, [1])]), /坐标/)
  assert.throws(() => new TileChunks([{ ...strip(0, 0, [4]), height: 2 }]), /长度/)
  for (const bad of [{ data: [] }, { rows: 2 }, { cols: 6 }, { chunks: {} }]) {
    const r = room(chunks)
    Object.assign(r.tiles[0], bad)
    assert.throws(() => new World([r]), /分块/)
  }
})
