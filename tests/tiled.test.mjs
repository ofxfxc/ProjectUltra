import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cameraFor, importTiled } from '../src/engine/tiled.ts'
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
