/** @file 挂件相对地面定位，不改变任何可碰撞的游戏对象。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { layers } from '../src/player/index.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { defaultPin } from '../src/maker/project/pin.ts'
import { pinPose } from '../src/maker/project/attachments.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
import { send } from '../src/maker/project/signals.ts'
import { Board } from '../src/maker/editor/board.ts'

function project() {
  const d = fresh()
  const pin = {
    ...defaultPin('leader'),
    dy: -17,
    dx: 8,
    bob: 2,
    period: 2000,
    turn: true,
    angle: 45,
    across: true,
  }
  d.pieces = [
    { ...newPiece('prop-hat', { x: 108, y: 322 }, 'idle'), show: 'on', watch: 'D', solid: false, pin },
    newPiece('prop-host', { x: 222, y: 326 }, 'talk'),
    {
      ...newPiece('prop-star', { x: 239, y: 326 }, 'idle'),
      show: 'always',
      solid: false,
      pin: defaultPin('prop-host'),
    },
  ]
  return d
}
test('挂件按开关、朝向、时间与真实宿主绘制。过门、读档不重复挂载，不占用互动或碰撞体', () => {
  const d = project()
  const id = addRoom(d, 'pier', 'blank')
  const g = new Game(makeGame(readDraft(d))),
    w = g.world
  const log = []
  const c = {
    save() {},
    restore() {},
    translate(x, y) {
      log.push([x, y])
    },
    rotate() {},
    scale() {},
  }
  layers.npc.wrap(
    g.scope,
    ({ npc }, next) => {
      if (npc.id === 'prop-hat' || npc.id === 'prop-star') log.push(npc.id)
      else next()
    },
    -1,
  )
  const render = (dir) => {
    log.length = 0
    layers.walker.draw(
      g.events,
      { c, game: g, index: 0, time: 0.5, actor: { x: 130, y: 170, dir } },
      () => log.push('lead'),
    )
    return [...log]
  }
  assert.deepEqual(render('left'), ['lead'])
  assert.ok(w.npcs.every((n) => !['prop-hat', 'prop-star'].includes(n.id)))
  send(w, 'D', 'on')
  assert.deepEqual(render('left'), [[122, 155], 'prop-hat', 'lead'])
  assert.equal(pinPose(d.pieces[0].pin, 0.5, 'left').angle, -Math.PI / 4)
  log.length = 0
  layers.npc.draw(
    g.events,
    { c, game: g, npc: w.npcs.find((n) => n.id === 'prop-host'), time: 0.5 },
    () => log.push('base'),
  )
  assert.deepEqual(log, [[222, 284], 'prop-star', 'base'])
  assert.ok(w.travel(id))
  assert.deepEqual(render('right'), [[138, 155], 'prop-hat', 'lead'])
  const saved = g.save()
  for (let i = 0; i < 5; i++) {
    send(w, 'D', 'off')
    assert.deepEqual(render('up'), ['lead'])
    assert.ok(g.restore(saved))
    assert.deepEqual(render('right'), [[138, 155], 'prop-hat', 'lead'])
  }
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
  assert.ok(!layers.walker.active(g.events))
})
test('复制房间只复制本地挂件，并改用本地宿主。拖曳参考脚底不随动画浮动', () => {
  const d = project()
  const room = addRoom(d, 'pier', 'copy')
  const result = readDraft(d)
  assert.equal(result.rooms[0].id, room)
  const items = result.rooms[0].pieces
  assert.equal(items.length, 2)
  assert.equal(items[1].pin.to, items[0].id)
  const g = new Game(makeGame(result))
  const b = new Board()
  b.preview(g)
  const p = b.display(result.pieces[2])
  assert.deepEqual([p.x, p.y], [222, 284])
  g.dispose()
})
test('导入时拒绝挂件环、悬空绑定、实心挂件和把移动装饰当作门的落点', () => {
  const change = (fn, pattern) => {
    const d = project()
    fn(...d.pieces)
    assert.throws(() => readDraft(d), pattern)
  }
  change((p) => (p.pin.period = 0), /pin.period/)
  change((p) => (p.solid = true), /pin/)
  change((p, h, s) => (s.pin.to = p.id), /pin.to/)
  change((p, h, s) => (s.pin.to = s.id), /pin.to/)
  change((p, h, s) => (s.pin.to = 'prop-missing'), /pin.to/)
  change((p, h, s) => (s.pin.across = true), /pin.across/)
  change((p, h) => {
    h.act = 'door'
    h.route = { to: 'pier', anchor: p.id, effect: 'iris', facing: 'down' }
  }, /route.anchor/)
})
