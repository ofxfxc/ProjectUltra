/** @file 可编辑地形的运行时语义，同一套剧本数据分别通过移动、交互和读档改变地面。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { gardenTiles, gardenKind, gardenSolids, gardenId } from '../src/kit/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { readDraft } from '../src/maker/project/draft.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { newPiece } from '../src/maker/project/pieces.ts'
import { wire } from '../src/maker/project/signals.ts'
import { blankGround, cols, size, cellAt, composite } from '../src/maker/project/ground.ts'

const land = gardenId('grass'),
  blocked = gardenId('pool', true),
  marker = gardenId('switch'),
  lit = gardenId('light')
const at = (x, y = 6) => y * cols + x
const off = new Set()
function garden() {
  const d = fresh()
  const ground = blankGround()
  d.map.ground = ground
  d.map.spawn = { x: 84, y: 156 }
  d.map.post = { x: 84, y: 240 }
  ground.base[at(4)] = marker
  ground.base[at(6)] = blocked
  const a = (ground.layers.A = Array(size).fill(0))
  a[at(4)] = lit
  a[at(6)] = land
  const ending = (ground.layers.safe = Array(size).fill(0))
  ending[at(6)] = gardenId('bloom')
  ground.plates.push(
    { cell: at(4), edge: 'enter', write: 'toggle', channel: 'A' },
    { cell: at(5), edge: 'leave', write: 'on', channel: 'B' },
  )
  d.pieces = [{ ...newPiece('prop-light', { x: 120, y: 86 }, 'switch'), write: 'toggle', channel: 'A' }]
  return d
}
const value = (g, col) => g.world.tiles.get('ground', col, 6)
const start = (d) => new Game(makeGame(readDraft(d)))
const walk = (g, key, frames) => {
  for (let i = 0; i < frames; i++) g.step(1 / 60, new Set([key]), off)
}

test('跨入时改格和撤墙同帧生效，开关物件也能关墙。战后覆盖、撤销与存读档不重复踩踏', () => {
  const d = garden(),
    g = start(d)
  const at4 = d.map.ground.plates[0].cell
  assert.equal(value(g, 6), blocked)
  assert.equal(g.world.room.solids.length, 1)
  walk(g, 'right', 8)
  assert.equal(cellAt(g.world.hero), at4)
  assert.equal(g.world.has(wire('A')), true)
  assert.equal(value(g, 4), lit)
  assert.deepEqual(g.world.room.solids, [])
  const snapshot = g.save()
  assert.ok(g.restore(snapshot))
  walk(g, 'right', 3)
  assert.equal(value(g, 4), lit)
  assert.ok(g.world.interact('prop-light'))
  assert.equal(value(g, 4), marker)
  assert.equal(value(g, 6), blocked)
  assert.ok(g.world.interact('prop-light'))
  walk(g, 'right', 25)
  assert.equal(g.world.has(wire('B')), true)
  assert.ok(g.world.hero.x > 144)
  g.world.record({ set: 'safe' })
  assert.equal(value(g, 6), gardenId('bloom'))
  g.world.record({ clear: 'safe' })
  assert.equal(value(g, 6), land)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('踩到开关前可以否决进度。恢复位置、原地改格和停留都不产生第二次踩踏', () => {
  const g = start(garden())
  const calls = []
  g.world.scene.on('script:before', (e) => {
    if (e.data.event.set === wire('A')) {
      calls.push('A')
      e.cancel()
    }
  })
  walk(g, 'right', 9)
  assert.deepEqual(calls, ['A'])
  assert.equal(value(g, 4), marker)
  g.world.tiles.paint([{ layer: 'ground', col: 4, row: 6, value: lit }])
  for (let i = 0; i < 90; i++) g.step(1 / 60, off, off)
  assert.deepEqual(calls, ['A'])
  assert.equal(g.world.has(wire('A')), false)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})

test('图案与通行分离、稳定编号、条件优先级和出发点保护', () => {
  for (const name of gardenTiles) {
    assert.equal(gardenKind(gardenId(name) + 0x80000000), name)
    assert.equal(gardenKind(gardenId(name, true)), name)
    assert.ok(gardenSolids.includes(gardenId(name, true)))
    assert.ok(!gardenSolids.includes(gardenId(name)))
  }
  const next = readDraft(garden()),
    ground = next.map.ground
  assert.equal(composite(ground, at(6), new Set(['A', 'safe'])), gardenId('bloom'))
  assert.equal(composite(ground, at(6), new Set()), blocked)
  const bad = [
    (g) => g.base.pop(),
    (g) => (g.base[1] = 0),
    (g) => (g.base[1] = 0x80000001),
    (g) => (g.base[at(3)] = blocked),
    (g) => (g.layers.A[at(3)] = blocked),
    (g) => (g.layers.outside = [1]),
    (g) => g.plates.push(g.plates[0]),
    (g) => (g.plates[0].cell = size),
    (g) => (g.plates[0].channel = 'X'),
    (g) => (g.plates[0].edge = 'stay'),
    (g) => (g.plates[0].write = 'pass'),
  ]
  for (const mutate of bad) {
    const d = garden()
    mutate(d.map.ground)
    assert.throws(() => readDraft(d), /ground/)
  }
  const d = garden()
  delete d.map.ground
  assert.throws(() => readDraft(d), /y/)
  const old = readDraft(fresh())
  assert.equal(old.map.ground, undefined)
  assert.equal(makeGame(old).rooms[0].tiles, undefined)
})
