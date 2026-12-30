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

test('新建相连地图实际放门，撤销时两侧消失。复制不改指向原房间的入口', async () => {
  const { addRoom, eraseRoom, network } = await import('../src/maker/editor/rooms.ts')
  const s = new Session()
  let next
  s.edit((d) => {
    next = addRoom(d, 'pier', 'pair')
  })
  assert.ok(s.focusRoom(next))
  const outgoing = s.draft.pieces[0]
  assert.equal(outgoing.route.to, next)
  assert.equal(outgoing.route.anchor, s.page.pieces[0].id)
  assert.equal(s.page.pieces[0].route.anchor, outgoing.id)
  s.undo()
  assert.equal(s.board.room, 'pier')
  assert.ok(!s.draft.rooms)
  assert.ok(!s.draft.pieces)
  s.undo(true)
  const start = s.draft.pieces[0].id
  let clone
  s.edit((d) => {
    clone = addRoom(d, next, 'copy')
  })
  const graph = network(s.draft)
  assert.ok(graph.forward.has(next))
  assert.ok(graph.back.has(next))
  assert.ok(!graph.forward.has(clone))
  assert.ok(graph.back.has(clone))
  assert.notEqual(s.draft.rooms[0].pieces[0].id, s.draft.rooms[1].pieces[0].id)
  assert.equal(s.draft.pieces[0].id, start)
  s.edit((d) => eraseRoom(d, next))
  assert.equal(s.draft.rooms.length, 1)
  assert.equal(s.draft.pieces[0].route, undefined)
  assert.equal(s.draft.rooms[0].pieces[0].route.to, 'pier')
  s.undo()
  assert.equal(s.draft.pieces[0].route.to, next)
  assert.equal(eraseRoom(fresh(), 'pier'), false)
})
test('同房传送在复制时改用新编号。门锁、开关和地形副本不共享可变数据', async () => {
  const { addRoom } = await import('../src/maker/editor/rooms.ts')
  const s = new Session()
  s.edit((d) => {
    d.rooms = [other()]
    const p = d.rooms[0].pieces[0]
    d.rooms[0].pieces.push({
      ...newPiece('prop-shop', { x: 450, y: 330 }, 'door'),
      route: { to: id, anchor: p.id, facing: 'up', require: 'B', effect: 'instant' },
    })
  })
  let sibling
  s.edit((d) => {
    sibling = addRoom(d, id, 'copy')
  })
  const [a, b] = s.draft.rooms
  assert.notEqual(a.map.ground.base, b.map.ground.base)
  assert.notEqual(a.pieces[0].id, b.pieces[0].id)
  assert.equal(a.pieces[1].route.anchor, a.pieces[0].id)
  assert.equal(b.pieces[1].route.anchor, b.pieces[0].id)
  assert.equal(b.pieces[1].route.to, sibling)
  assert.equal(b.pieces[1].route.require, 'B')
  assert.equal(a.pieces[1].route.to, id)
})
test('向导隐藏时可以在旧站位画墙。恢复时绕开墙或说明没有空位', async () => {
  const { setGuide } = await import('../src/maker/editor/rooms.ts')
  const { gardenId } = await import('../src/kit/index.ts')
  const { cellAt, openFoot } = await import('../src/maker/project/ground.ts')
  const d = other()
  const { ground } = d.map
  const old = { ...d.map.post }
  ground.base[cellAt(old)] = gardenId('wall', true)
  assert.ok(setGuide(d, true))
  assert.ok(openFoot(ground, d.map.post))
  assert.notDeepEqual(d.map.post, old)
  setGuide(d, false)
  ground.base.fill(gardenId('wall', true))
  assert.equal(setGuide(d, true), false)
  assert.equal(d.map.guide, false)
})
