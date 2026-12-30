import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { layers } from '../src/player/index.ts'
import { oneMoreFrame } from '../src/maker/examples/film.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { artStamp } from '../src/maker/project/costumes.ts'

test('布景重复帧可复用。作者在运行中插入另一层、标记或演出时恢复逐帧绘制', () => {
  const game = new Game(makeGame(oneMoreFrame()))
  const npc = game.world.npcs.find((n) => n.id === 'prop-aisle0')
  assert.ok(npc)
  const item = { who: { kind: 'npc', game, npc, time: 0 } }
  const version = artStamp(item)
  assert.equal(typeof version, 'string')
  item.who.time = 0.001
  assert.equal(artStamp(item), version)
  const override = game.scope.fork()
  const cancel = layers.npc.wrap(override, (_, next) => next())
  assert.equal(artStamp(item), undefined)
  cancel()
  assert.equal(artStamp(item), version)
  layers.npc.wrap(override, () => {})
  override.dispose()
  assert.equal(artStamp(item), version)
  assert.notEqual(artStamp({ who: { ...item.who, npc: { ...npc, x: npc.x + 0.25 } } }), version)
  assert.equal(artStamp({ who: { ...item.who, npc: { ...npc, data: { active: true } } } }), undefined)
  assert.equal(artStamp({ who: { ...item.who, npc: { ...npc, id: 'prop-heron' } } }), undefined)
  assert.equal(artStamp({ who: { kind: 'walker' } }), undefined)
  game.dispose()
  assert.equal(artStamp(item), undefined)
})
