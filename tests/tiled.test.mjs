import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cameraFor, importTiled, tileFrame } from '../src/engine/tiled.ts'
import { World } from '../src/engine/world.ts'
import { drawTiles } from '../src/player/tiles.ts'

const properties = (values) => Object.entries(values).map(([name, value]) => ({ name, value }))
const base = {
  orientation: 'orthogonal',
  infinite: false,
  width: 80,
  height: 60,
  tilewidth: 16,
  tileheight: 16,
}
const objectLayer = {
  type: 'objectgroup',
  objects: [{ class: 'spawn', point: true, x: 60, y: 80 }],
}
const options = { id: 'port' }

test('嵌套层的对象偏移、条件出口、脚本回调和出生点可直接用于 World', () => {
  const layer = {
    type: 'objectgroup',
    offsetx: 5,
    objects: [
      {
        type: 'npc',
        name: 'keeper',
        x: 105,
        y: 76,
        properties: properties({ label: '向导', script: 'gate', value: 2 }),
      },
      { type: 'solid', x: 5, y: 6, width: 5, height: 8 },
      { type: 'bounds', x: 0, y: 0, width: 1080, height: 320 },
      {
        type: 'exit',
        name: 'cape',
        x: 25,
        y: 16,
        width: 4,
        height: 128,
        properties: properties({
          requires: 'ok',
          variable: 'key',
          min: 2,
          spawnX: 50,
          spawnY: 42,
        }),
      },
      { type: 'npc', visible: false, x: 10, y: 20, name: 'hidden' },
    ],
  }
  const raw = { ...base, layers: [objectLayer, { type: 'group', offsety: 4, layers: [layer] }] }
  const map = importTiled(raw, {
    ...options,
    script: (name, props) => {
      assert.equal(name, 'gate')
      return [{ text: '通行', set: 'ok', add: { key: props.value } }]
    },
  })
  assert.equal(map.width, 1280)
  assert.equal(map.height, 960)
  assert.deepEqual(map.room.solids, [{ x: 10, y: 10, w: 5, h: 8 }])
  assert.deepEqual(map.room.bounds, { x: 5, y: 4, w: 1080, h: 320 })
  const world = new World([map.room, { id: 'cape', spawn: { x: 90, y: 100 } }])
  assert.equal(world.npcs.length, 1)
  assert.equal(world.nearby.name, '向导')
  const ok = new Set(['ok'])
  world.step(0, new Set(), ok)
  assert.equal(world.dialogue.text, '通行')
  world.step(0, new Set(), ok)
  world.step(1, new Set(['left']), new Set())
  assert.equal(world.room.id, 'cape')
  assert.deepEqual([world.hero.x, world.hero.y], [50, 42])
})

test('未提供脚本时读取对象文本和 Tiled ID，并将相机限制在地图范围内', () => {
  const layer = {
    type: 'objectgroup',
    objects: [
      {
        type: 'NPC',
        id: 42,
        x: 82,
        y: 80,
        properties: properties({ text: '你好', touch: 20, passable: true }),
      },
    ],
  }
  const map = importTiled({ ...base, layers: [objectLayer, layer] }, options)
  const npc = map.room.npcs[0]
  assert.equal(npc.id, 'npc-42')
  assert.deepEqual(npc.lines, [{ text: '你好' }])
  assert.equal(npc.touch, 20)
  assert.equal(npc.passable, true)
  assert.deepEqual(cameraFor(map, { x: 11, y: 10 }), { x: 0, y: 0 })
  assert.deepEqual(cameraFor(map, { x: 640, y: 480 }), { x: 256, y: 264 })
  assert.deepEqual(cameraFor(map, { x: 1279, y: 959 }), { x: 512, y: 528 })
  assert.deepEqual(cameraFor(map, { x: 1279, y: 959 }, 1600, 1024), { x: 0, y: 0 })
})

// 记录 Canvas 命令，同时验证每个图块变换和图层透明度的作用域。
function recorder(width, height) {
  const calls = []
  const stack = []
  return {
    calls,
    canvas: { width, height },
    globalAlpha: 0.8,
    imageSmoothingEnabled: true,
    save() {
      stack.push([this.globalAlpha, this.imageSmoothingEnabled, this.matrix])
    },
    restore() {
      ;[this.globalAlpha, this.imageSmoothingEnabled, this.matrix] = stack.pop()
    },
    transform(...args) {
      this.matrix = args
    },
    drawImage(...args) {
      calls.push({ args, matrix: this.matrix, alpha: this.globalAlpha })
    },
  }
}

test('视口剔除、空格、前后景、外部图集和图集间隔均按导出数据处理', () => {
  const tile = { type: 'tilelayer', width: 4, height: 2, data: [1, 0, 4, 10, 1, 1, 1, 1] }
  const map = importTiled(
    {
      ...base,
      tilesets: [
        { firstgid: 10, source: 'b.tsj' },
        { firstgid: 1, columns: 2, spacing: 3, margin: 1, tilecount: 4 },
      ],
      layers: [
        objectLayer,
        tile,
        {
          type: 'group',
          properties: properties({ foreground: true }),
          opacity: 0.5,
          layers: [{ ...tile, opacity: 0.5, offsetx: 16, data: [1, 0, 0, 0, 0, 0, 0, 0] }],
        },
      ],
    },
    { ...options, tilesets: { 'b.tsj': { columns: 1, tilecount: 1 } } },
  )
  const ctx = recorder(48, 16)
  const camera = { x: 16, y: 0 }
  const images = { 1: 'a', 10: 'b' }
  drawTiles(ctx, map, camera, images)
  assert.deepEqual(
    ctx.calls.map((c) => c.args),
    [
      ['a', 20, 20, 16, 16, 16, 0, 16, 16],
      ['b', 0, 0, 16, 16, 32, 0, 16, 16],
    ],
  )
  drawTiles(ctx, map, camera, images, true)
  assert.equal(ctx.calls.length, 3)
  assert.equal(ctx.calls[2].alpha, 0.2)
  assert.equal(ctx.globalAlpha, 0.8)
  assert.equal(ctx.imageSmoothingEnabled, true)
})

test('翻转先交换坐标轴再水平垂直镜像，正交模式忽略六边形旋转标记', () => {
  const map = importTiled(
    {
      ...base,
      tileheight: 8,
      tilesets: [{ firstgid: 1, columns: 1 }],
      layers: [
        objectLayer,
        {
          type: 'tilelayer',
          width: 5,
          height: 1,
          data: [0x80000001, 0x40000001, 0x20000001, 0xe0000001, 0x10000001],
        },
      ],
    },
    options,
  )
  const ctx = recorder(80, 8)
  drawTiles(ctx, map, { x: 0, y: 0 }, { 1: 'sheet' })
  assert.deepEqual(
    ctx.calls.map((c) => c.matrix),
    [
      [-16, 0, 0, 8, 16, 0],
      [16, 0, 0, -8, 16, 8],
      [0, 8, 16, 0, 32, 0],
      [0, -8, -16, 0, 64, 8],
      undefined,
    ],
  )
  assert.equal(ctx.calls[4].args[5], 64)
})

test('拒绝不支持的地图格式、错误的图层长度和缺失的对象数据', () => {
  const load = (data) => importTiled({ ...base, layers: [objectLayer], ...data }, options)
  assert.throws(() => load({ infinite: true }), /正交/)
  assert.throws(() => load({ orientation: 'isometric' }), /正交/)
  assert.throws(() => load({ layers: [] }), /spawn/)
  assert.throws(() => load({ layers: [objectLayer, objectLayer] }), /spawn/)
  assert.throws(() => load({ layers: [objectLayer, { type: 'tilelayer', data: 'base64' }] }), /未压缩/)
  assert.throws(() => load({ layers: [objectLayer, { type: 'tilelayer', data: [1, 2] }] }), /长度/)
  assert.throws(() => load({ tilesets: [{ firstgid: 1, source: 'missing.tsj' }] }), /missing.tsj/)
})

const animationMap = (animation) =>
  importTiled(
    {
      ...base,
      tilesets: [{ firstgid: 7, source: 'wave.tsj' }],
      layers: [objectLayer, { type: 'tilelayer', width: 2, height: 1, data: [7, 0x80000007] }],
    },
    {
      ...options,
      tilesets: { 'wave.tsj': { columns: 2, tilecount: 4, tiles: [{ id: 0, animation }] } },
    },
  )

test('外部图集按局部编号与毫秒时长跳转，循环或翻转时保持同相', () => {
  const map = animationMap([
    { tileid: 1, duration: 100 },
    { tileid: 3, duration: 240 },
    { tileid: 0, duration: 10 },
  ])
  const set = map.tilesets[0]
  assert.deepEqual(
    [0, 0.099, 0.1, 0.339, 0.34, 0.35, 0.45, 35.34, 700.35].map((t) => tileFrame(set, 0, t)),
    [1, 1, 3, 3, 0, 1, 3, 0, 1],
  )
  assert.equal(tileFrame(set, 2, 0.12), 2)
  const ctx = recorder(32, 16)
  drawTiles(ctx, map, { x: 0, y: 0 }, { 7: 'wave' }, false, 0.1)
  assert.deepEqual(
    ctx.calls.map((c) => c.args.slice(0, 5)),
    Array(2).fill(['wave', 16, 16, 16, 16]),
  )
  assert.deepEqual(ctx.calls[1].matrix, [-16, 0, 0, 16, 32, 0])
  assert.throws(() => drawTiles(ctx, map, { x: 0, y: 0 }, {}, false, NaN), RangeError)
  assert.equal(ctx.globalAlpha, 0.8)
})
test('图块帧必须可用，不容许空动画、越界、重叠图集或零毫秒', () => {
  assert.throws(() => animationMap([]), /空的图块/)
  assert.throws(() => animationMap([{ tileid: 4, duration: 5 }]), /超出/)
  assert.throws(() => animationMap([{ tileid: 2, duration: 0 }]), /duration/)
  assert.throws(
    () =>
      importTiled(
        {
          ...base,
          layers: [objectLayer],
          tilesets: [
            { firstgid: 4, tilecount: 8, columns: 4 },
            { firstgid: 8, columns: 2 },
          ],
        },
        options,
      ),
    /重叠/,
  )
})

test('视口中心是视差基准，组因子相乘。场景滚动不改变逻辑位置', () => {
  const map = importTiled(
    {
      ...base,
      parallaxoriginx: 48,
      parallaxoriginy: 16,
      tilesets: [{ firstgid: 1, columns: 1 }],
      layers: [
        objectLayer,
        {
          type: 'group',
          parallaxx: 0.5,
          parallaxy: 0,
          layers: [
            { type: 'tilelayer', parallaxx: 1.4, width: 1, height: 1, offsetx: 34, data: [1] },
            { type: 'tilelayer', parallaxx: -2, width: 1, height: 1, offsetx: 34, data: [1] },
          ],
        },
      ],
    },
    options,
  )
  const ctx = recorder(96, 32)
  const positions = (x, y) => {
    ctx.calls.length = 0
    drawTiles(ctx, map, { x, y }, { 1: 'wave' })
    return ctx.calls.map((c) => c.args.slice(5, 7))
  }
  assert.deepEqual(positions(0, 0), [
    [34, 0],
    [34, 0],
  ])
  assert.deepEqual(positions(10, 300), [
    [27, 0],
    [44, 0],
  ])
  assert.deepEqual(positions(99, 0), [])
  assert.deepEqual(map.room.spawn, { x: 60, y: 80 })
})

test('可变 Tiled 层使用组偏移、GID 翻转动画与前景，地图模板和其他存档不受影响', () => {
  const map = importTiled(
    {
      ...base,
      tilesets: [
        {
          firstgid: 7,
          columns: 2,
          tilecount: 4,
          tiles: [
            {
              id: 0,
              animation: [
                { tileid: 1, duration: 60 },
                { tileid: 3, duration: 240 },
              ],
            },
          ],
        },
      ],
      layers: [
        objectLayer,
        {
          type: 'group',
          offsetx: 8,
          properties: properties({ foreground: true }),
          layers: [{ name: 'arch', type: 'tilelayer', offsety: 16, width: 2, height: 1, data: [0, 9] }],
        },
      ],
    },
    { ...options, editable: { arch: { solid: [7] } } },
  )
  const world = new World([map.room])
  assert.equal(world.tiles.paint([{ layer: 'arch', col: 1, row: 0, value: 0x80000007 }]), true)
  assert.deepEqual(world.room.solids, [{ x: 24, y: 16, w: 16, h: 16 }])
  const ctx = recorder(64, 64),
    cam = { x: 0, y: 0 }
  const draw = (board, front = true) => drawTiles(ctx, map, cam, { 7: 'wave' }, front, 0.1, board)
  draw(world.tiles, false)
  assert.equal(ctx.calls.length, 0)
  draw(world.tiles)
  assert.deepEqual(ctx.calls[0].matrix, [-16, 0, 0, 16, 40, 16])
  assert.deepEqual(ctx.calls[0].args.slice(0, 5), ['wave', 16, 16, 16, 16])
  const fresh = new World([map.room])
  draw(fresh.tiles)
  assert.equal(ctx.calls[1].args[1], 0)
  assert.equal(ctx.calls[1].args[5], 24)
  assert.deepEqual(map.layers[0].data, [0, 9])
  assert.ok(world.tiles.fill('arch', { x: 0, y: 0, w: 2, h: 1 }, 0))
  draw(world.tiles)
  assert.equal(ctx.calls.length, 2)
  assert.throws(() => draw(new World([{ ...map.room, id: 'x' }]).tiles), /房间不一致/)
})
test('防止拼错可变图层名、重名和错位碰撞，视差装饰仍可开启改格', () => {
  const l = { name: 'arch', type: 'tilelayer', width: 1, height: 1, data: [1] }
  const read = (layers, rule = { solid: [1] }) =>
    importTiled({ ...base, layers: [objectLayer, ...layers] }, { ...options, editable: { arch: rule } })
  assert.throws(() => read([]), /唯一/)
  assert.throws(() => read([l, l]), /唯一/)
  assert.throws(() => read([{ ...l, parallaxx: 0.8 }]), /视差/)
  assert.equal(read([{ ...l, parallaxx: 0.8 }], {}).layers[0].editable, true)
})

test('Tiled 物件占地默认居中，可偏移，缺失一边或负尺寸会在导入时报错', () => {
  const read = (fields) =>
    importTiled(
      {
        ...base,
        layers: [
          objectLayer,
          {
            type: 'objectgroup',
            objects: [{ type: 'npc', name: 'stall', x: 120, y: 76, properties: properties(fields) }],
          },
        ],
      },
      options,
    ).room.npcs[0].body
  const rect = { bodyWidth: 58, bodyHeight: 26 }
  assert.deepEqual(read(rect), { x: -29, y: -13, w: 58, h: 26 })
  assert.deepEqual(read({ ...rect, bodyX: -2, bodyY: -9 }), { x: -2, y: -9, w: 58, h: 26 })
  assert.throws(() => read({ bodyX: 3 }), /bodyWidth/)
  assert.throws(() => read({ ...rect, bodyHeight: -1 }), /占地/)
})
