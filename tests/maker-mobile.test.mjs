/** @file 共用行程、移动交互与读档。直接从可交换的作品数据编译并运行。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { addRoom } from '../src/maker/editor/rooms.ts'
import { fresh } from '../src/maker/defaults.ts'
import { newMotion, newWatch, newCourse, newStop, readPaths } from '../src/maker/project/movement.ts'
import { prize, opened } from '../src/maker/project/fixtures.ts'

const none = new Set()
const run = (g, n = 1) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, none, none)
}
const launch = (d) => new Game(makeGame(readDraft(d)))
const at = (x, y = 330) => ({ x, y })
const make = () => {
  const d = fresh()
  const path = newCourse([], at(520))
  path.title = '一班车'
  path.finish = 'stay'
  path.points[0].wait = 400
  path.points[0].cue = '剪票'
  path.points[0].dir = 'up'
  path.points.push({ ...newStop(at(660)), run: true, pace: 200 })
  d.paths = [path]
  d.pieces = ['drop', 'talk'].map((act, i) => ({
    ...newPiece('prop-' + i, at(420), act),
    solid: false,
    motion: { ...newMotion(), speed: i ? 50 : 100, path: path.id },
  }))
  return d
}
test('同一份行程分给两个演员。快的先开箱，奖品停在移动后的落点，读档不会重跑或二次领取', () => {
  const d = make()
  const g = launch(d),
    w = g.world
  run(g, 66)
  assert.equal(w.npcStatus('prop-0'), 'waiting')
  assert.equal(w.agent('prop-0').dir, 'up')
  assert.equal(w.npcStatus('prop-1'), 'moving')
  assert.ok(Math.abs(w.agent('prop-1').x - 475) < 1e-6)
  assert.ok(w.interact('prop-0'))
  const key = prize('prop-0')
  const spot = (g) => g.world.npcs.find((n) => n.id === key)?.x
  assert.equal(spot(g), 477)
  const snapshot = JSON.stringify(g.save())
  const game = launch(d)
  assert.ok(game.restore(JSON.parse(snapshot)))
  assert.deepEqual(game.world.agent('prop-0'), w.agent('prop-0'))
  assert.deepEqual(game.world.agent('prop-1'), w.agent('prop-1'))
  run(game, 38)
  assert.equal(game.world.agent('prop-0').running, true)
  assert.equal(spot(game), 477)
  assert.ok(game.world.interact(key))
  assert.equal(game.gold, 7)
  run(game, 140)
  assert.ok(game.world.has(opened('prop-0')))
  assert.equal(game.world.npcStatus('prop-0'), 'arrived')
  assert.equal(game.world.npcStatus('prop-1'), 'arrived')
  assert.equal(game.world.agent('prop-0').x, 660)
  assert.ok(game.world.interact('prop-0'))
  assert.equal(spot(game), undefined)
  assert.deepEqual(game.diagnostics.issues, [])
  g.dispose()
  game.dispose()
})
test('插入追击不改变按键交互方式。卸下初始路线再读档也不自动重发', () => {
  const d = make(),
    p = d.pieces[0]
  p.motion.chase = { ...newWatch(), radius: 296, fov: 360 }
  const g = launch(d)
  run(g, 135)
  assert.equal(g.world.agent(p.id).state, 'chase')
  assert.equal(g.world.nearby.id, p.id)
  assert.equal(g.world.has(opened(p.id)), false)
  assert.ok(g.world.orderNpc(p.id, { mode: 'patrol' }))
  const saved = g.save()
  assert.ok(g.restore(saved))
  assert.equal(g.world.npcStatus(p.id), 'patrol')
  g.step(1 / 60, none, new Set(['ok']))
  assert.ok(g.world.has(opened(p.id)))
  assert.ok(g.world.npcs.find((n) => n.id === prize(p.id)).x > g.world.hero.x)
  g.dispose()
})
test('复制房间同时复制路线，不共享可写点集。行程属于房间，每次重进重新出发', () => {
  const d = make(),
    id = addRoom(d, 'pier', 'copy')
  const copy = d.rooms[0]
  copy.paths[0].points[0].x = 480
  const next = readDraft(JSON.parse(JSON.stringify(d)))
  assert.equal(next.paths[0].points[0].x, 520)
  assert.equal(next.rooms[0].paths[0].points[0].x, 480)
  assert.notEqual(copy.pieces[0].id, 'prop-0')
  const g = launch(next)
  run(g, 48)
  assert.ok(g.world.travel(id))
  run(g, 48)
  assert.equal(g.world.npcStatus(copy.pieces[0].id), 'waiting')
  assert.ok(g.world.travel('pier'))
  assert.equal(g.world.agent('prop-0').x, 420)
  assert.equal(g.world.npcStatus('prop-0'), 'moving')
  g.dispose()
})
test('错误的 ID、越界路点、负等待、错别动作、缺失路线与损坏的警戒精确到字段', () => {
  const bad = (edit, where) => {
    const d = make()
    edit(d)
    assert.throws(() => readDraft(d), where)
  }
  bad((d) => d.paths.push(d.paths[0]), /paths.1.id/)
  bad((d) => (d.paths[0].points[0].x = 10), /paths.0.points.0.x/)
  bad((d) => (d.paths[0].points[1].wait = -10), /paths.0.points.1.wait/)
  bad((d) => (d.paths[0].points[1].cue = '未 填'), /points.1.cue/)
  bad((d) => (d.paths[0].finish = 'end'), /paths.0.finish/)
  bad((d) => delete d.paths, /pieces.0.motion.path/)
  bad((d) => (d.pieces[1].motion.chase = { ...newWatch(), fov: 400 }), /pieces.1.motion.chase.fov/)
  const d = make()
  d.paths[0].points[0].cue = 'e\u0301'
  assert.equal(readPaths(d.paths, d.map)[0].points[0].cue, 'é')
})
