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
import { ridges } from '../src/maker/project/lens/relief.ts'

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
