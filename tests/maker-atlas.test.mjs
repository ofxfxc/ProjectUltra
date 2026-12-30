/** @file 地图引用在读入时统一校验，不依赖地址、数组次序或编辑时所选的语言。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { district, districts, nameOfRoom, maxRooms, scenery } from '../src/maker/project/atlas.ts'
import { originalMap } from '../src/maker/project/placement.ts'

const title = { 'zh-CN': '二楼', en: 'Upstairs', ja: '二階' }
const hall = 'room-hall'
function door(id, x, to, anchor, facing = 'right') {
  return { ...newPiece(id, { x, y: 330 }, 'door'), route: { to, anchor, facing, effect: 'iris' } }
}
function house() {
  const d = fresh()
  d.pieces = [door('prop-up', 666, hall, 'prop-home')]
  d.rooms = [
    {
      id: hall,
      map: { ...originalMap(), guide: false },
      place: { ...title },
      pieces: [door('prop-home', 128, 'pier', 'prop-up', 'left')],
    },
  ]
  return d
}

test('第一张场景维持旧编号。循环连接、译名和读写视图都引用自身副本', () => {
  const d = house()
  const a = readDraft(d)
  assert.deepEqual(
    districts(a).map(([id]) => id),
    ['pier', hall],
  )
  assert.equal(nameOfRoom(a, 'pier'), a.lines[a.locale].title)
  assert.equal(nameOfRoom(a, hall, 'en'), 'Upstairs')
  assert.equal(district(a, 'room-unknown'), undefined)
  district(a, hall).place.ja = '屋上'
  scenery(a)[0].route.to = 'pier'
  assert.equal(d.rooms[0].place.ja, '二階')
  assert.equal(d.pieces[0].route.to, hall)
  assert.equal(district(a, 'pier'), a)
  assert.equal(district(a, hall), a.rooms[0])
  assert.equal(district(a, 'pier').pieces[0].route.to, 'pier')
  const single = fresh()
  assert.deepEqual(readDraft(single), single)
})
test('拒绝重复物件、跨房间误连、错误朝向和超出预算的房间集合', () => {
  function reject(edit, pattern) {
    const d = house()
    edit(d, d.rooms[0], d.pieces[0].route)
    assert.throws(() => readDraft(d), pattern)
  }
  reject((d) => (d.rooms = null), /rooms/)
  reject((d) => d.rooms.push(d.rooms[0]), /rooms.1.id/)
  reject((_, r) => (r.id = 'pier'), /rooms.0.id/)
  reject((_, r) => (r.map.guide = 0), /rooms.0.guide/)
  reject((_, r) => (r.place.en = 'two\nlines'), /rooms.0.place/)
  reject((d, r) => (r.pieces = d.pieces), /room-hall.pieces.prop-up.id/)
  reject((_, r) => delete r.map, /rooms.0.map/)
  reject((_, r) => (r.pieces = []), /prop-up.route.anchor/)
  reject((_d, _r, p) => (p.to = 'room-missing'), /prop-up.route.to/)
  reject((_d, _r, p) => (p.anchor = 'prop-up'), /prop-up.route.anchor/)
  for (const key of ['unless', 'effect', 'facing', 'require'])
    reject((_d, _r, p) => (p[key] = 'invalid'), new RegExp('route.' + key))
  const d = fresh()
  d.rooms = Array.from({ length: maxRooms - 1 }, (_, i) => ({ map: originalMap(), id: 'room-' + i }))
  assert.equal(districts(readDraft(d)).length, maxRooms)
  d.rooms.push({ map: originalMap(), id: 'room-plus' })
  assert.throws(() => readDraft(d), /rooms/)
})
