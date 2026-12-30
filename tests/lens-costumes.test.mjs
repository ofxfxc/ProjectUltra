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
  assert.equal(artStamp({ who: { ...item.who, npc: { ...npc, data: { active: true } } } }), version)
  assert.equal(artStamp({ who: { ...item.who, npc: { ...npc, id: 'prop-heron' } } }), undefined)
  assert.equal(artStamp({ who: { kind: 'walker' } }), undefined)
  game.dispose()
  assert.equal(artStamp(item), undefined)
})

test('角色相对画幅复用，换向、倒地和插件插入时更新。新像素锚点包含图集偏移', async () => {
  const { mapStamp } = await import('../src/maker/project/costumes.ts')
  const { library } = await import('./art-helper.mjs')
  const { fresh } = await import('../src/maker/defaults.ts')
  const draft = fresh()
  const art = library()
  art.bindings = {
    'walker/lan': {
      source: 'art-1',
      dx: -10,
      dy: 8,
      flip: true,
      aliases: { ko: '挨打', 'idle.left': '高兴' },
    },
  }
  draft.art = art
  const g = new Game(makeGame(draft))
  const actor = { ...g.world.hero, x: 33.24, y: 40.82, dir: 'right' }
  const item = { who: { kind: 'walker', game: g, actor, index: 0, time: 0 } }
  const original = mapStamp(item)
  assert.equal(original.x, 23)
  assert.equal(original.y, 49)
  actor.x += 17
  assert.deepEqual(mapStamp(item), { ...original, x: 40 })
  actor.dir = 'left'
  assert.notEqual(mapStamp(item).local, original.local)
  actor.dir = 'right'
  g.party[0].hp = 0
  assert.notEqual(mapStamp(item).local, original.local)
  const layer = g.scope.fork()
  layers.walker.wrap(layer, () => {})
  assert.equal(mapStamp(item), undefined)
  layer.dispose()
  assert.ok(mapStamp(item))
  g.dispose()
})

test('绑定开关的美术按真实图集帧复用，过渡、持续和熄灭状态的印记彼此隔离', async () => {
  const { library } = await import('./art-helper.mjs')
  const { fresh } = await import('../src/maker/defaults.ts')
  const { newPiece } = await import('../src/maker/project/pieces.ts')
  const { send } = await import('../src/maker/project/signals.ts')
  const d = fresh()
  const plate = newPiece('prop-switch', { x: 130, y: 280 }, 'idle')
  Object.assign(plate, { pose: 'B', solid: false, show: 'always', plane: 'floor' })
  d.pieces = [plate]
  const art = library()
  art.bindings = { 'npc/prop-switch': { source: 'art-1', aliases: { turnOn: '挨打', on: '高兴' } } }
  const game = new Game(makeGame({ ...d, art }))
  const world = game.world
  const npc = world.npcs.find((n) => n.id === plate.id)
  const key = () => artStamp({ who: { kind: 'npc', game, npc, time: 0 } })
  const off = key()
  assert.ok(off)
  send(world, 'B', 'on')
  const during = key()
  assert.ok(during)
  for (let i = 0; i < 36; i++) game.step(1 / 60, new Set(), new Set())
  const on = key()
  assert.equal(new Set([on, off, during]).size, 3)
  assert.equal(on, key())
  send(world, 'B', 'off')
  assert.equal(key(), off)
  game.dispose()
})
