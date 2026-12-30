/** @file 多地图一起排版和导入，地图连接与叙事不受 Tiled 的对象编号或显示顺序影响。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { unzipSync, strFromU8 } from 'fflate'
import { atlasPages, anchors, toWorldMap, tiledWorld } from '../src/maker/editor/tiled-world.ts'
import { checkMaps, applyMaps } from '../src/maker/editor/tiled-import.ts'
import { tiledArchive } from '../src/maker/editor/tiled-pack.ts'
import { weatherBelow } from '../src/maker/examples/depth.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
import { maxRooms, districts } from '../src/maker/project/atlas.ts'
import { maxPieces, newPiece } from '../src/maker/project/pieces.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { gardenId } from '../src/kit/index.ts'
import { History } from '../src/maker/editor/history.ts'

const nodes = (v) => v.layers.find((l) => l.name === 'anchors').objects
const maps = (d) => atlasPages(d).map(([id, page]) => toWorldMap(d, id, page))
const key = (map, id) => nodes(map).find((o) => o.properties[0].value === id)

test('四个房间按门的朝向排列，地图仅携带当前语种的对象短名与地面，导回无差异', async () => {
  const d = weatherBelow()
  const { maps: grid } = tiledWorld(d)
  assert.deepEqual(
    grid.map((m) => m.x),
    [0, 768, 1536, 2304],
  )
  const files = unzipSync(new Uint8Array(tiledArchive(d, new Uint8Array([3, 4]))))
  const unpack = (key) => JSON.parse(strFromU8(files[key]))
  assert.deepEqual(unpack('atlas.world'), { type: 'world', maps: grid })
  const entries = grid.map((m) => unpack(m.fileName))
  assert.deepEqual(
    entries.map((a) => nodes(a).length),
    [6, 7, 8, 6],
  )
  assert.equal(key(entries.at(-1), 'prop-carry'), undefined)
  const text = JSON.stringify(entries)
  assert.ok(!text.includes(d.lines['zh-CN'].hello.slice(0, 7)) && !text.includes('ultra.sprite'))
  for (const m of entries) {
    const layer = m.layers.at(-1)
    layer.objects.reverse()
    layer.objects.forEach((p, i) => {
      p.id = 100 + i
      p.name = 'new title'
    })
  }
  const next = readDraft(d)
  applyMaps(next, await checkMaps(d, entries.reverse()))
  assert.deepEqual(next, d)
})
test('移动门和出生点，任意文件次序提交一次。撤销、重做和目标引用一致', async () => {
  const d = weatherBelow(),
    [first, hall] = maps(d)
  key(first, 'spawn').x = 350.31
  key(hall, 'prop-west1').x = 99.6
  const patch = await checkMaps(d, [hall, first])
  const next = readDraft(d)
  applyMaps(next, patch)
  assert.equal(next.map.spawn.x, 350)
  assert.equal(next.rooms[0].pieces.find((p) => p.id === 'prop-west1').x, 100)
  assert.equal(next.pieces.find((p) => p.id === 'prop-east0').route.anchor, 'prop-west1')
  assert.equal(d.map.spawn.x, 384)
  const history = new History(d)
  history.edit((dst) => applyMaps(dst, patch))
  assert.deepEqual(history.draft, next)
  assert.ok(history.move(false))
  assert.deepEqual(history.draft, d)
  assert.ok(history.move(true))
  assert.deepEqual(history.draft, next)
})
test('重复文件、丢点、改键、外部模板、越界与阻塞拒绝整批，保持源不变', async () => {
  const d = weatherBelow(),
    original = readDraft(d)
  const [first, second] = maps(d)
  key(first, 'spawn').x = 350
  await assert.rejects(checkMaps(d, [first, first]), /batch/)
  for (const [change, pattern] of [
    [(m) => nodes(m).pop(), /anchors/],
    [(m) => (nodes(m)[0].properties[0].value = 'new'), /anchors/],
    [(m) => (nodes(m)[0].x = NaN), /anchors/],
    [(m) => (nodes(m)[0].template = 'a.tx'), /anchors/],
    [(m) => (nodes(m)[1].properties[0].value = nodes(m)[0].properties[0].value), /anchors/],
    [(m) => (nodes(m)[0].x = 10), { key: 'conflict', focus: { id: 'room-gallery', actor: 'spawn' } }],
    [(m) => (nodes(m)[0].y = 44), /conflict/],
    [(m) => (m.layers.at(-1).offsetx = 42), /anchors/],
    [(m) => (m.properties.find((p) => p.name === 'room').value = 'room-unknown'), /unknownMap/],
    [
      (m) => {
        const p = key(m, 'prop-west1')
        p.x = 136
        p.y = 300
      },
      {
        key: 'conflict',
        focus: { id: 'room-gallery', object: 'prop-west1' },
        location: /room-gallery · prop-west1 · \(136, 300\)/,
      },
    ],
  ]) {
    const bad = structuredClone(second)
    change(bad)
    await assert.rejects(checkMaps(d, [first, bad]), pattern)
    assert.deepEqual(d, original)
  }
})
test('单张未开启地形时不进入导出。密集、相向、孤立及循环传送不重叠', async () => {
  const d = fresh()
  assert.equal(atlasPages(d).length, 0)
  for (let i = 1; i < maxRooms; i++) addRoom(d, 'pier', 'blank')
  d.map.ground = blankGround()
  const all = districts(d)
  for (const [i, [, p]] of all.entries()) {
    p.map.ground = blankGround()
    p.map.ground.base[0] = gardenId('deep', true)
    p.pieces = Array.from({ length: maxPieces }, (_, j) => ({
      ...newPiece('prop-' + i + 'x' + j, { x: 92, y: 185 }, 'door'),
      route:
        j < 13 && i < 14
          ? { to: all[(j + 1) % 14][0], effect: 'fade', facing: i % 2 ? 'left' : 'right' }
          : undefined,
    }))
    assert.ok(anchors(p).size >= maxPieces)
  }
  const clean = readDraft(d),
    world = tiledWorld(clean)
  assert.equal(new Set(world.maps.map((p) => p.x + ',' + p.y)).size, maxRooms)
  const again = readDraft(clean)
  applyMaps(again, await checkMaps(clean, maps(clean)))
  assert.deepEqual(again, clean)
})
