/** @file 独立路线历史、共享运动、排练隔离和地图编辑边界。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { newMotion, newStop, newCourse, stopLimit } from '../src/maker/project/movement.ts'
import { blankGround } from '../src/maker/project/ground.ts'
import { fitsPier } from '../src/maker/editor/court.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { defaultPin } from '../src/maker/project/pin.ts'
import { Board } from '../src/maker/editor/board.ts'
import { History } from '../src/maker/editor/history.ts'
import { RouteBook } from '../src/maker/editor/motion/book.ts'
import { WalkTrial } from '../src/maker/editor/motion/trial.ts'
import { inspectRoute, nearestStop } from '../src/maker/editor/motion/paths.ts'
import { roles } from '../src/maker/editor/motion/players.ts'
const blank = () => {
  const d = fresh()
  d.map.guide = false
  d.map.behavior = 'absent'
  delete d.pieces
  delete d.paths
  delete d.logic
  delete d.art
  return d
}
const init = (d) => ({ draft: d, board: new Board(), page: d })
test('添加演员时行走、跑姿、朝向、声线和说话头像都能单页往返。重复添加复用图像，取消不污染原稿', () => {
  const source = blank(),
    h = new History(source)
  const b = new RouteBook(h.draft, 'pier')
  assert.equal(b.actor, undefined)
  for (const key of [...roles, ...roles]) assert.ok(b.addPlayer(source, key))
  assert.equal(b.pieces.length, 8)
  assert.equal(h.draft.art, undefined)
  const d = b.preview(source)
  assert.equal(d.art.sources.length, 8)
  assert.equal(new Set(d.pieces.map((p) => p.id)).size, 8)
  const g = new Game(makeGame(d))
  for (const actor of d.pieces) {
    const entry = d.art.bindings['npc/' + actor.id]
    const { asset } = d.art.sources.find((v) => v.id === entry.source)
    for (const dir of ['down', 'up', 'right'])
      for (const pose of ['walk', 'run', 'idle']) assert.ok(asset.clips[pose + '.' + dir])
    const row = g.world.npcs.find((p) => p.id === actor.id)
    assert.equal(row.lines[0].portrait, actor.id)
    assert.equal(row.lines[0].voice, actor.speech[0].voice)
    assert.ok(d.art.bindings['portrait/' + actor.id])
    assert.deepEqual(actor.motion, newMotion())
  }
  assert.ok(h.edit((d) => b.write(d)))
  assert.deepEqual(h.draft, d)
  assert.ok(h.move())
  assert.equal(h.draft.art, undefined)
  assert.equal(h.draft.pieces, undefined)
  assert.ok(h.move(true))
  assert.deepEqual(h.draft, d)
  g.dispose()
})

test('一笔拖动与新增合并，改写、移位、断开和复制都可逆。被事件使用的路线不能意外删掉', () => {
  const d = blank(),
    p = newPiece('prop-lamp', { x: 450, y: 309 }, 'save')
  const pin = {
    ...newPiece('prop-pin', { x: 590, y: 318 }, 'idle'),
    solid: false,
    pin: defaultPin('leader'),
  }
  d.pieces = [p, pin]
  const b = new RouteBook(d, 'pier', pin.id)
  assert.equal(b.actor.id, p.id)
  assert.ok(b.insert({ x: 345, y: 310 }, 'draw'))
  b.set({ x: 350 }, 'draw')
  b.set({ x: 370 }, 'draw')
  assert.equal(b.path.points[0].x, 370)
  assert.ok(b.bound)
  assert.equal(p.motion, undefined)
  assert.ok(b.undo())
  assert.equal(b.path, undefined)
  assert.equal(b.actor.motion, undefined)
  assert.ok(b.undo(true))
  assert.equal(b.reorder(0), false)
  b.insert({ x: 400, y: 310 })
  b.reorder(-1)
  b.set({ wait: 400, cue: '见面' })
  b.update({ title: '一条路' })
  assert.equal(b.path.points[0].cue, '见面')
  assert.ok(b.add(true))
  assert.equal(b.path.title, '一条路')
  const old = b.actor.motion.path
  assert.notEqual(b.path.id, old)
  b.set({ cue: '别处' })
  assert.equal(b.paths[0].points[0].cue, '见面')
  assert.ok(b.bind(b.path.id))
  assert.ok(b.drop())
  assert.equal(b.actor.motion.path, undefined)
  assert.ok(b.undo())
  assert.equal(b.actor.motion.path, b.paths[1].id)
  const copy = b.preview(d)
  copy.logic = [
    {
      ...newRule([]),
      actions: [{ type: 'course', actor: p.id, phase: 'enter', path: old, watch: false }],
    },
  ]
  const blocked = new RouteBook(copy, 'pier')
  blocked.focus(0)
  assert.equal(blocked.refs.length, 1)
  assert.equal(blocked.drop(), false)
  assert.ok(blocked.changeMotion())
  assert.equal(blocked.actor.motion, undefined)
  assert.ok(blocked.undo())
  for (let i = 2; i < stopLimit; i++) assert.ok(blocked.insert())
  assert.equal(blocked.insert(), false)
  assert.equal(blocked.path.points.length, stopLimit)
})

test('单人试走与全场排练互不影响。实际移动、标记、房间规则和接触均在独立世界采样', () => {
  const d = blank()
  const path = newCourse([], { x: 440, y: 328 })
  path.points[0].cue = '铃'
  path.finish = 'stay'
  d.paths = [path]
  d.pieces = [0, 1].map((i) => ({
    ...newPiece('prop-' + i, { x: 400 - i * 30, y: 328 }, 'take'),
    motion: { ...newMotion(), speed: 120, path: path.id },
  }))
  d.logic = [{ ...newRule([]), tests: [{ type: 'always' }] }]
  d.map.spawn = { x: 415, y: 328 }
  const before = JSON.stringify(d)
  const b = new RouteBook(d, 'pier')
  const solo = new WalkTrial(init(d), b, true)
  const cast = new WalkTrial(init(d), b, false)
  solo.step(60)
  cast.step(60)
  const l = solo.game.world,
    r = cast.game.world
  assert.equal(l.agent('prop-1').x, 370)
  assert.equal(r.agent('prop-1').x, 440)
  assert.equal(l.agent('prop-0').x, 440)
  assert.equal(solo.log.length, 1)
  assert.equal(cast.log.length, 2)
  assert.equal(solo.log[0].cue, '铃')
  assert.equal(solo.game.gold, 0)
  assert.equal(cast.game.gold, 0)
  assert.equal(l.has('pier.circuit.A'), false)
  assert.equal(r.has('pier.circuit.A'), true)
  assert.equal(JSON.stringify(d), before)
  solo.dispose()
  cast.dispose()
})

test('路线越过码头边界阻止缩图。长度含起程，回环独立查路，重叠路点保留当前选择', () => {
  const d = blank()
  d.map.ground = blankGround()
  const p = newCourse([], { x: 500, y: 200 })
  p.points[0].wait = 250
  p.points.push({ ...newStop({ x: 600, y: 200 }), pace: 200 })
  p.finish = 'loop'
  d.paths = [p]
  assert.equal(fitsPier(d), false)
  const g = new Game(makeGame(readDraft(d)))
  const route = inspectRoute(g.world, p, { x: 390, y: 200 }, 110)
  assert.deepEqual(route.blocked, [])
  assert.equal(route.legs.length, 3)
  assert.equal(route.legs[2].repeat, true)
  assert.equal(route.pixels, 210)
  assert.equal(route.seconds, 1.75)
  const at = { x: 100, y: 110 }
  assert.equal(nearestStop([at, at], 1, at, 15), 1)
  assert.equal(nearestStop([at, at], 0, { x: 120, y: 110 }, 15), -1)
  g.dispose()
})

test('新路线避开主角和队友，沿原方向续写，手动放点仍可穿越人群', () => {
  const d = blank()
  const p = newPiece('prop-visitor', { x: 200, y: 334 }, 'talk')
  d.pieces = [p]
  d.map.spawn = { x: 288, y: 334 }
  const b = new RouteBook(d, 'pier', p.id, [{ x: 250, y: 334 }])
  b.add()
  assert.equal(b.point.x, 104)
  assert.equal(b.point.y, 334)
  b.insert(d.map.spawn)
  assert.equal(b.point.x, 288)
  const v = new RouteBook(d, 'pier', p.id, [
    { x: 130, y: 334 },
    { x: 250, y: 334 },
  ])
  v.add()
  assert.notEqual(v.point.y, 334)
})
