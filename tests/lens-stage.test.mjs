import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { gardenId } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { blankGround, size } from '../src/maker/project/ground.ts'
import { send } from '../src/maker/project/signals.ts'
import { freshLens } from '../src/maker/project/lens/model.ts'
import { lensIn } from '../src/maker/project/lens/binding.ts'
import { ridges, groundStamp } from '../src/maker/project/lens/relief.ts'

test('凸起地形取同一帧的活动图层。相邻合并，机关换格时重排，读档时恢复', () => {
  const d = fresh()
  const floor = (d.map.ground = blankGround())
  const plan = (d.lens = freshLens())
  floor.base.fill(gardenId('hedge', true), 1, 5)
  floor.layers.B = Array(size).fill(0)
  floor.layers.B[2] = gardenId('rail')
  const g = new Game(makeGame(readDraft(d)))
  const row = (col, span) => ({ tile: 'hedge', col, row: 0, height: 28, span })
  const before = g.save()
  assert.deepEqual(ridges(plan, g.world), [row(1, 4)])
  assert.equal(send(g.world, 'B', 'on'), true)
  assert.deepEqual(ridges(plan, g.world), [
    row(1, 1),
    { tile: 'rail', col: 2, row: 0, height: 18, span: 1 },
    row(3, 2),
  ])
  assert.ok(g.restore(before))
  assert.deepEqual(ridges(plan, g.world), [row(1, 4)])
})

test('选择提示和精灵共用交互规则。目标已移走时旧提示不会误触新的物件', () => {
  const d = fresh()
  d.lens = freshLens()
  const g = new Game(makeGame(readDraft(d))),
    w = g.world
  const state = lensIn(w)
  const npc = w.npcs.find((n) => !n.zone && !n.hidden)
  w.hero.x = npc.x
  w.hero.y = npc.y + 18
  w.hero.facing = 'up'
  assert.equal(w.nearby?.id, npc.id)
  state.prompt = { npc, x: 12, y: 30, w: 64, h: 36 }
  assert.equal(w.tap({ x: 13, y: 32 }), false)
  assert.equal(w.tap({ x: 76, y: 33 }), true)
  state.prompt.npc = { ...npc, id: 'old' }
  assert.equal(w.tap({ x: 13, y: 32 }), true)
})

import { Projection } from '../src/engine/index.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { anchorMap, frontWall } from '../src/maker/project/lens/mount.ts'
import { wardrobeBounds } from '../src/maker/project/lens/bounds.ts'
import { foldPanel } from '../src/kit/index.ts'
test('偏移转轴和抬升同样投影到标签，切回平面保留原来的交互坐标', () => {
  const d = fresh()
  const p = newPiece('prop-banner', { x: 310, y: 254 }, 'talk')
  p.solid = false
  p.lift = 34
  p.fold = { ...frontWall(), x: -38, y: 12, yaw: 32 }
  d.map.ground = blankGround()
  d.pieces = [p]
  assert.deepEqual(readDraft(d).pieces[0].fold, p.fold)
  const project = anchorMap([p]),
    appearance = wardrobeBounds(undefined, [p])
  const flat = new Projection()
  assert.deepEqual(project(flat)(p), flat.project(p))
  const eye = new Projection({ tilt: 0.93, roll: 0.7, yaw: -1.7, perspective: 0.0008 })
  const { panel, lift } = appearance({ who: { kind: 'npc', npc: p } }, eye)
  const pos = foldPanel({ x: p.x, y: p.y, z: lift }, { x: p.x, y: p.y, w: 1, h: 1 }, panel).at
  assert.deepEqual(project(eye)(p), eye.project(pos))
  assert.deepEqual(project(eye)({ x: p.x, y: p.y }), eye.project(p))
  assert.equal(p.x, 310)
  for (const bad of [{ pitch: 91 }, { yaw: -185 }, { x: 1000 }, { y: 1.3 }]) {
    assert.throws(
      () => readDraft({ ...d, pieces: [{ ...p, fold: { ...p.fold, ...bad } }] }),
      /pieces\.0\.fold/,
    )
  }
  assert.throws(() => readDraft({ ...d, pieces: [{ ...p, lift: -1 }] }), /pieces\.0\.lift/)
})

test('静止地面只采样一次。格子、墙高、底图或水光变动时按版本失效', () => {
  const plan = freshLens()
  const d = fresh()
  const game = new Game(makeGame(d))
  assert.equal(groundStamp(plan, game.world.tiles, 0), undefined)
  game.dispose()
  d.map.ground = blankGround()
  const g = new Game(makeGame(readDraft(d)))
  const w = g.world
  const key = (t) => groundStamp(plan, w.tiles, t)
  const paint = (tile) =>
    assert.ok(w.tiles.paint([{ layer: 'ground', col: 0, row: 0, value: gardenId(tile) }]))
  assert.equal(key(0), key(120))
  const flat = key(0)
  paint('hedge')
  assert.notEqual(key(0), flat)
  assert.equal(key(0), key(120))
  plan.relief.hedge = 16
  assert.equal(ridges(plan, w)[0].height, 16)
  ridges(plan, w)[0].height = 70
  assert.equal(ridges(plan, w)[0].height, 16)
  plan.relief.hedge = 23
  assert.equal(ridges(plan, w)[0].height, 23)
  for (const effect of ['pool', 'deep', 'light', 'star']) {
    paint(effect)
    assert.equal(key(0), key(0.01))
    assert.notEqual(key(0), key(1))
  }
  paint('wood')
  assert.equal(key(0), key(120))
  g.dispose()
})
