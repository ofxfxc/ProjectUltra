/** @file 选择、编辑和历史的身份边界。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Session } from '../src/maker/editor/state.ts'
import { fresh } from '../src/maker/defaults.ts'
import { originalMap } from '../src/maker/project/placement.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { markers } from '../src/maker/editor/paths.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { spareWire } from '../src/maker/editor/court.ts'

const id = 'room-market'
const other = () => ({
  id,
  map: { ...originalMap(), ground: blankGround(), guide: false },
  pieces: [newPiece('prop-sun', { x: 148, y: 238 }, 'switch')],
})
test('移动第二张地图的角色和物件不改首张。切换仅结束笔画，不占用撤销步数', () => {
  const s = new Session()
  const d = fresh()
  d.rooms = [other()]
  s.replace(d)
  const a = s.draft
  s.board.id = ''
  assert.ok(s.focusRoom(id))
  assert.equal(s.draft, a)
  assert.equal(s.board.selected(s.page).id, 'prop-sun')
  assert.deepEqual(markers(s.page.map), ['spawn'])
  s.editPage((p) => (p.map.spawn.x += 50), 'drag')
  s.editPage((p) => (p.map.spawn.x += 25), 'drag')
  const x = d.map.spawn.x
  assert.equal(s.page.map.spawn.x, x + 75)
  assert.equal(s.draft.map.spawn.x, x)
  assert.ok(s.focusRoom('pier'))
  s.editPage((p) => (p.map.spawn.x -= 20), 'drag')
  s.undo()
  assert.equal(s.page.map.spawn.x, x)
  assert.ok(s.focusRoom(id))
  assert.equal(s.page.map.spawn.x, x + 75)
  s.undo()
  assert.equal(s.page.map.spawn.x, x)
  s.undo(true)
  assert.equal(s.page.map.spawn.x, x + 75)
  assert.equal(s.focusRoom('room-none'), false)
  assert.equal(s.board.room, id)
})
test('撤销新增时选中有效地图。选新通道也会检查其他房间的踏板、门和地形层', () => {
  const s = new Session()
  s.edit((d) => {
    d.rooms = [other()]
  })
  s.focusRoom(id)
  s.editPage((p) => {
    p.map.ground.plates.push({ cell: 18, channel: 'H', write: 'on', edge: 'enter' })
    p.pieces[0].route = { to: 'pier', facing: 'up', effect: 'instant', require: 'G' }
    p.pieces[0].act = 'door'
  })
  assert.equal(spareWire(s.draft), 'F')
  s.undo()
  assert.equal(s.board.room, id)
  s.undo()
  assert.equal(s.board.room, 'pier')
  assert.equal(s.page, s.draft)
})
