/** @file TMJ 的负坐标、嵌套偏移、稀疏分块与可编辑前景。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { World, cameraFor, importTiled, tileAt, pickTiles, tileWindow } from '../src/engine/index.ts'
import { drawTiles } from '../src/player/tiles.ts'

const part = (x, y, width, height, data) => ({ x, y, width, height, data })
const data = {
  orientation: 'orthogonal',
  infinite: true,
  width: 0,
  height: 0,
  tilewidth: 16,
  tileheight: 12,
  tilesets: [{ firstgid: 1, columns: 4, tilecount: 12 }],
  layers: [
    { type: 'objectgroup', objects: [{ class: 'spawn', point: true, x: 26, y: 24 }] },
    {
      type: 'group',
      offsetx: 6,
      offsety: 2,
      layers: [
        {
          type: 'tilelayer',
          name: 'shore',
          width: 10,
          height: 6,
          startx: -4,
          starty: -3,
          encoding: 'csv',
          chunks: [part(4, 2, 2, 1, [0, 8]), part(-4, -3, 3, 2, [1, 0, 3, 0, 0x80000002, 4])],
        },
        {
          type: 'tilelayer',
          name: 'snow',
          width: 0,
          height: 0,
          chunks: [],
          properties: [{ name: 'foreground', value: true }],
        },
      ],
    },
  ],
}
const options = { id: 'snowfield', editable: { shore: { solid: [1] }, snow: { solid: [3] } } }
const open = () => importTiled(data, options)

test('TMJ 图层的组偏移、内容起点和格号各自只使用一次，相机能跟到负坐标', () => {
  const map = open()
  const { room, origin, width, height } = map
  assert.deepEqual(origin, { x: -58, y: -34 })
  assert.deepEqual(room.bounds, { x: -58, y: -34, w: 160, h: 72 })
  assert.deepEqual([width, height], [160, 72])
  assert.deepEqual(cameraFor(map, { x: -100, y: -100 }, 48, 24), origin)
  assert.deepEqual(cameraFor(map, { x: 200, y: 120 }, 48, 24), { x: 54, y: 14 })
  assert.deepEqual(cameraFor(map, { x: 4, y: -9 }, 48, 24), { x: -20, y: -21 })
  assert.deepEqual(cameraFor(map, { x: 0, y: 0 }), origin)
  const world = new World([room])
  const [shore, snow] = map.layers
  assert.equal(tileAt(shore, -4, -3), 1)
  assert.equal(tileAt(shore, -3, -2), 0x80000002)
  assert.equal(tileAt(shore, 0, 0), 0)
  assert.equal(tileAt(shore, 6, 0), undefined)
  assert.equal(tileAt(snow, -4, -3), 0)
  assert.deepEqual(world.room.solids, [{ ...origin, w: 16, h: 12 }])
  assert.deepEqual(world.tiles.at('shore', { x: -30, y: -14 }), {
    layer: 'shore',
    col: -3,
    row: -2,
    gid: 2,
    value: 0x80000002,
  })
  assert.ok(world.tiles.paint([{ layer: 'snow', col: -3, row: -3, value: 3 }]))
  assert.equal(world.tiles.get('snow', -3, -3), 3)
  assert.equal(tileAt(snow, -3, -3), 0)
  assert.deepEqual(world.room.solids[1], { x: -42, y: -34, w: 16, h: 12 })
})

test('负坐标相机可见范围只取四个格，前景、动画翻转位、板上改写与碰撞对应', () => {
  const calls = []
  const ctx = {
    canvas: { width: 32, height: 24 },
    globalAlpha: 1,
    imageSmoothingEnabled: false,
    save() {},
    restore() {},
    transform(...args) {
      calls.push(['matrix', ...args])
    },
    drawImage(...args) {
      calls.push(args)
    },
  }
  const map = open()
  const w = new World([map.room])
  const draw = (front = false) => drawTiles(ctx, map, map.origin, { 1: 'shore' }, front, 0, w.tiles)
  draw()
  assert.deepEqual(calls, [
    ['shore', 0, 0, 16, 12, 0, 0, 16, 12],
    ['matrix', -16, 0, 0, 12, 32, 12],
    ['shore', 16, 0, 16, 12, 0, 0, 1, 1],
  ])
  calls.length = 0
  assert.ok(w.tiles.fill('shore', { x: -4, y: -3, w: 2, h: 2 }, 0))
  draw()
  assert.equal(calls.length, 0)
  assert.equal(w.room.solids.length, 0)
  assert.ok(w.tiles.fill('snow', { x: -3, y: -2, w: 1, h: 1 }, 3))
  draw()
  assert.equal(calls.length, 0)
  draw(true)
  assert.deepEqual(calls, [['shore', 32, 0, 16, 12, 16, 12, 16, 12]])
  assert.deepEqual(w.room.solids, [{ x: -42, y: -22, w: 16, h: 12 }])
})

test('空图层、负坐标 bounds 和损坏的块数据', () => {
  const empty = {
    ...data,
    layers: [
      {
        type: 'objectgroup',
        objects: [
          ...data.layers[0].objects,
          { class: 'bounds', x: -100, y: -42, width: 150, height: 80 },
        ],
      },
      { type: 'tilelayer', name: 'shore', chunks: [] },
    ],
  }
  const map = importTiled(empty, { id: 'empty', editable: { shore: {} } })
  assert.deepEqual(map.origin, { x: -100, y: -42 })
  assert.equal(tileAt(map.layers[0], -7, -4), 0)
  assert.equal(tileAt(map.layers[0], -8, -4), undefined)
  const withChunks = (chunks) =>
    importTiled({ ...data, layers: [data.layers[0], { type: 'tilelayer', chunks }] }, { id: 'empty' })
  assert.throws(() => withChunks([part(-1, 0, 2, 1, [1, 2]), part(0, 0, 1, 1, [3])]), /重叠/)
  assert.throws(() => withChunks([part(0, 0, 2, 2, [1])]), /长度/)
  assert.throws(() => withChunks([part(0, 0, 1, 1, [2 ** 32])]), /32 位/)
  assert.throws(() => withChunks([part(0.5, 0, 1, 1, [2])]), /chunk.x/)
  assert.throws(() => withChunks([part(Number.MAX_SAFE_INTEGER - 12, 0, 1, 1, [2])]), /像素范围/)
  assert.throws(() => withChunks([]), /范围/)
})

test('选格取最上层前景，识别透明空区、实时擦除、屏幕边界和带翻转位的底图', () => {
  const map = open(),
    w = new World([map.room]),
    camera = map.origin
  const options = { width: 32, height: 24, board: w.tiles }
  const hit = (x, y, includeEmpty = false) =>
    pickTiles(map, camera, { x, y }, { ...options, includeEmpty })
  assert.deepEqual(hit(32, 4, true), [])
  assert.deepEqual(hit(1, 24, true), [])
  assert.deepEqual(hit(-1, 2, true), [])
  assert.deepEqual(hit(24, 4), [])
  assert.deepEqual(
    hit(24, 4, true).map((t) => [t.layer.name, t.col, t.row]),
    [
      ['snow', -3, -3],
      ['shore', -3, -3],
    ],
  )
  const [snow, shore] = map.layers.slice().reverse()
  assert.ok(w.tiles.paint([{ layer: snow.name, col: -3, row: -2, value: 7 }]))
  const hits = hit(16, 12)
  assert.deepEqual(
    hits.map((t) => [t.layer.name, t.value, t.gid]),
    [
      ['snow', 7, 7],
      ['shore', 0x80000002, 2],
    ],
  )
  assert.deepEqual(hits[0].screen, { x: 16, y: 12, w: 16, h: 12 })
  assert.equal(hits[1].layer, shore)
  assert.ok(
    w.tiles.paint(hits.map(({ col, row, layer }) => ({ layer: layer.name, col, row, value: 0 }))),
  )
  assert.deepEqual(hit(31.999, 23.999), [])
  assert.equal(pickTiles(map, camera, { x: 29, y: 13 })[0].gid, 2)
  assert.throws(
    () =>
      pickTiles(
        map,
        camera,
        { x: 0, y: 0 },
        { board: new World([{ ...map.room, id: 'elsewhere' }]).tiles },
      ),
    /房间不一致/,
  )
})

test('逐像素比对有限层视差的指针映射和渲染，多组镜头位置与正负系数不越格', () => {
  const map = importTiled(
    {
      ...data,
      infinite: false,
      width: 6,
      height: 4,
      layers: [
        data.layers[0],
        {
          type: 'tilelayer',
          name: 'haze',
          offsetx: 4.5,
          offsety: -3.25,
          data: Array.from({ length: 24 }, (_, i) => 1 + (i % 12)),
        },
      ],
    },
    { id: 'flats' },
  )
  const layer = map.layers[0],
    width = 71,
    height = 29
  const ctx = {
    canvas: { width, height },
    globalAlpha: 1,
    imageSmoothingEnabled: false,
    save() {},
    restore() {},
    drawImage(_texture, sx, sy, w, h, x, y) {
      const gid = 1 + sx / w + (sy / h) * 4
      for (let v = Math.max(y, 0); v < Math.min(y + h, height); v++)
        for (let u = Math.max(x, 0); u < Math.min(x + w, width); u++) pixels[v * width + u] = gid
    },
  }
  const pixels = new Uint8Array(width * height)
  for (const x of [-0.25, 0, 0.3, 1, 1.35]) {
    layer.parallax = { x, y: 0.9 }
    for (const camera of [
      { x: 0, y: 0 },
      { x: 24.1, y: 10.5 },
      { x: -31.7, y: 4 },
    ]) {
      pixels.fill(0)
      const view = tileWindow(map, layer, camera, width, height)
      assert.ok(Number.isInteger(view.x) && Number.isInteger(view.y))
      drawTiles(ctx, map, camera, { 1: 'haze' })
      for (let v = 0; v < height; v++)
        for (let u = 0; u < width; u++) {
          const [tile] = pickTiles(map, camera, { x: u + 0.5, y: v + 0.5 }, { width, height })
          assert.equal(tile?.gid ?? 0, pixels[v * width + u])
        }
    }
  }
})
