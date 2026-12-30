/** @file 在多房间草稿中检查历史共享和外部更新的隔离。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fresh } from '../src/maker/defaults.ts'
import { History } from '../src/maker/editor/history.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
import { blankGround, readGround, size } from '../src/maker/project/ground.ts'

function project() {
  const d = fresh(),
    g = blankGround()
  g.layers.A = g.base.slice()
  g.layers.quiet = g.base.slice()
  g.plates = [{ cell: 20, edge: 'enter', channel: 'A', write: 'toggle' }]
  d.map.ground = g
  addRoom(d, 'pier', 'copy')
  return d
}

test('输入一个字或改变一格地面只占用相应的快照，保留上一次可撤销的笔画', () => {
  const src = project(),
    h = new History(src)
  const first = h.draft.map.ground,
    second = h.draft.rooms[0].map.ground
  assert.equal(
    h.edit(() => {}),
    false,
  )
  h.edit((d) => {
    d.lines.en.title = 'A'
  })
  assert.equal(h.draft.map.ground, first)
  assert.equal(h.draft.rooms[0].map.ground, second)
  let temp
  h.edit((d) => {
    temp = d.map.ground
    temp.layers.A[38] = 0
  })
  const changed = h.draft.map.ground
  assert.equal(first.base, changed.base)
  assert.notEqual(first.layers.A, changed.layers.A)
  assert.equal(first.layers.quiet, changed.layers.quiet)
  assert.equal(first.plates, changed.plates)
  temp.layers.A[38] = 2
  assert.equal(changed.layers.A[38], 0)
  assert.throws(() => {
    changed.layers.quiet[2] = 2
  })
  assert.throws(() => {
    changed.plates[0].cell = 42
  })
  h.edit((d) => {
    d.map.ground.plates[0].edge = 'leave'
  })
  assert.notEqual(h.draft.map.ground.plates, changed.plates)
  assert.equal(h.draft.map.ground.layers.A, changed.layers.A)
  assert.equal(h.draft.rooms[0].map.ground, second)
  assert.equal(h.move(false), true)
  assert.equal(h.draft.map.ground, changed)
  h.move(false)
  assert.deepEqual(h.draft.map.ground, src.map.ground)
  h.move(false)
  assert.deepEqual(h.draft, src)
  assert.equal(h.canUndo, false)
  assert.equal(h.move(true), true)
  assert.equal(h.draft.lines.en.title, 'A')
})

test('重排、删层、整图替换和非法修改都不与别的房间混淆', () => {
  const h = new History(project())
  const old = h.draft
  h.edit((d) => {
    delete d.map.ground.layers.quiet
  })
  assert.notEqual(h.draft.map.ground, old.map.ground)
  h.edit((d) => {
    delete d.map.ground
  })
  assert.ok(!h.draft.map.ground)
  const room = h.draft.rooms[0]
  assert.throws(
    () =>
      h.edit((d) => {
        delete d.rooms[0].map.ground.base[2]
      }),
    /ground.base.2/,
  )
  assert.equal(h.draft.rooms[0], room)
  assert.throws(
    () =>
      h.edit((d) => {
        d.rooms[0].map.ground.plates[0].cell = NaN
      }),
    /ground.plates.0.cell/,
  )
  assert.ok(h.replace(old))
  assert.deepEqual(h.draft, old)
  assert.equal(h.replace(old), false)
})

test('踏板按格号保留顺序，错误定位到原下标和字段', () => {
  const g = project().map.ground
  g.plates.push({ ...g.plates[0], cell: 0 })
  assert.deepEqual(
    readGround(g).plates.map((p) => p.cell),
    [0, 20],
  )
  for (const [field, value] of [
    ['cell', 20],
    ['cell', size],
    ['edge', 'off'],
    ['channel', 11],
    ['write', ''],
  ]) {
    const copy = structuredClone(g)
    copy.plates[1][field] = value
    assert.throws(() => readGround(copy), new RangeError('ground.plates.1.' + field))
  }
  delete g.plates[0]
  assert.throws(() => readGround(g), new RangeError('ground.plates.0'))
})
