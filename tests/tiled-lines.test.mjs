/** @file 外部地图修改只允许移动已有路线。折线编号、顺序和本地行为的契约。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { applyMaps, checkMaps } from '../src/maker/editor/tiled-import.ts'
import { toWorldMap } from '../src/maker/editor/tiled-world.ts'
import { tiledArchive } from '../src/maker/editor/tiled-pack.ts'
import { weatherBelow } from '../src/maker/examples/depth.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newCourse, newStop, courseLimit, stopLimit } from '../src/maker/project/movement.ts'
import { patchKeys, size } from '../src/maker/project/ground.ts'
import { History } from '../src/maker/editor/history.ts'

function book() {
  const d = weatherBelow()
  const path = newCourse([], { x: 260, y: 240 })
  path.points.push({
    ...newStop({ x: 170, y: 261 }),
    wait: 321,
    pace: 165,
    dir: 'left',
    cue: '交班',
    run: true,
  })
  path.points.push(newStop({ x: 400, y: 252 }))
  path.title = '守夜'
  const one = newCourse([path], { x: 580, y: 120 })
  d.paths = [path, one]
  return readDraft(d)
}
const rows = (m) => m.layers.find((l) => l.name === 'paths').objects
test('折线以首点为原点，保留负位移、单点路线和路点行为。改名与重排不影响引用', async () => {
  const d = book()
  const zip = unzipSync(new Uint8Array(tiledArchive(d, new Uint8Array())))
  const data = strFromU8(zip['pier.tmj'])
  assert.ok(!data.includes('交班'))
  const tmj = JSON.parse(data)
  const [route, pin] = rows(tmj)
  assert.deepEqual(route.polyline, [
    { x: 0, y: 0 },
    { x: -90, y: 21 },
    { x: 140, y: 12 },
  ])
  assert.ok(pin.point && !pin.polyline)
  assert.ok(tmj.nextobjectid > pin.id && tmj.nextlayerid > tmj.layers.at(-1).id)
  rows(tmj).reverse()
  route.id = 852
  route.name = 'elsewhere'
  const h = new History(d)
  const noEdit = await checkMaps(d, [tmj])
  assert.ok(!h.edit((d) => applyMaps(d, noEdit)))
  route.x += 10.48
  route.polyline[1].x -= 7.93
  pin.y += 26
  const edit = await checkMaps(d, [tmj])
  assert.ok(h.edit((v) => applyMaps(v, edit)))
  const [a, b] = h.draft.paths
  assert.equal(a.title, '守夜')
  assert.equal(a.points[0].x, 270)
  assert.deepEqual(a.points[1], { ...d.paths[0].points[1], x: 173 })
  assert.equal(b.points[0].y, 146)
  assert.ok(h.move())
  assert.deepEqual(h.draft, d)
})
test('一个坏路点拒绝整批。旧版文件没有路线层，保留草稿新增路线', async () => {
  const d = book()
  const before = readDraft(d)
  const page = d.rooms[0]
  const second = toWorldMap(d, page.id, page)
  const map = () => toWorldMap(d, 'pier', d)
  for (const corrupt of [
    (m) => m.layers.pop(),
    (m) => m.layers.push(m.layers.at(-1)),
    (m) => rows(m).pop(),
    (m) => rows(m)[0].polyline.pop(),
    (m) => (rows(m)[0].polyline[0].x = NaN),
    (m) => (rows(m)[0].polyline[1].x = -500),
    (m) => (rows(m)[0].rotation = 60),
    (m) => (rows(m)[1].properties[0].value = 'path-1'),
    (m) => (rows(m)[1].template = 'extra.tx'),
    (m) => (m.layers.at(-1).offsetx = -50),
    (m) => (rows(m)[0].polygon = []),
    (m) => (rows(m)[1].point = false),
  ]) {
    const bad = map()
    corrupt(bad)
    await assert.rejects(checkMaps(d, [second, bad]), { key: 'paths' })
  }
  assert.deepEqual(d, before)
  const legacy = map()
  legacy.layers.pop()
  legacy.properties = legacy.properties.filter((o) => o.name !== 'paths')
  applyMaps(d, await checkMaps(d, [legacy]))
  assert.deepEqual(d, before)
})
test('32 条 64 点路线和铺满踏板的全部地图层仍在单份地图册文件的导入上限内', async () => {
  const d = book()
  d.paths = Array.from({ length: courseLimit }, (_, i) => ({
    ...d.paths[0],
    id: 'path-' + i,
    title: 'あ'.repeat(36),
    points: Array.from({ length: stopLimit }, (_, i) =>
      newStop({ x: i % 2 ? 744 : 24, y: i % 3 ? 392 : 60 }),
    ),
  }))
  const g = d.map.ground
  for (const k of patchKeys) g.layers[k] = g.base.slice()
  g.plates = Array.from({ length: size }, (_, cell) => ({
    cell,
    edge: 'leave',
    write: 'toggle',
    channel: 'A',
  }))
  const zip = unzipSync(new Uint8Array(tiledArchive(d, new Uint8Array())))
  const bytes = zip['pier.tmj']
  assert.ok(bytes.length < 1024 * 1024, bytes.length + ' bytes')
  const [change] = await checkMaps(d, [JSON.parse(strFromU8(bytes))])
  assert.deepEqual(change.paths, d.paths)
})
