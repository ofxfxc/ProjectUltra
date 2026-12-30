/** @file 跨地图落点查询不借道 travel，不触发入场和离场。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { World } from '../src/engine/index.ts'

const entry = { id: 'entry', spawn: { x: 230, y: 100 } }
const stage = {
  id: 'stage',
  spawn: { x: 265, y: 80 },
  bounds: { x: 12, y: 4, w: 308, h: 120 },
  tiles: [{ id: 'water', tileWidth: 32, tileHeight: 32, cols: 2, rows: 1, data: [1, 0], solid: [1] }],
  solids: [{ x: 62, y: 20, w: 44, h: 35, requires: 'raised' }],
  npcs: [{ id: 'guard', x: 131, y: 43, name: 'watch', lines: [], unless: 'away' }],
}
const water = { x: 22, y: 12 },
  bridge = { x: 87, y: 36 },
  guard = { x: 131, y: 43 }
test('目标房间检查地形、剧情门、占地和非数值点。惰性遍历在首个空位停止', () => {
  const world = new World([entry, stage])
  const events = []
  for (const kind of ['room:enter', 'room:before', 'room:leave', 'state:change'])
    world.events.on(kind, (e) => events.push(e.type))
  const save = world.save()
  const scene = world.scene
  function* candidates() {
    yield { x: 4, y: 4 }
    yield { x: Infinity, y: 8 }
    yield water
    yield guard
    yield bridge
    throw new Error('读取了多余的点')
  }
  const p = world.landing('stage', candidates())
  assert.deepEqual(p, bridge)
  p.x = 0
  assert.equal(bridge.x, 87)
  assert.deepEqual(world.landing('stage'), stage.spawn)
  assert.equal(world.landing('unknown'), undefined)
  assert.equal(world.landing('stage', []), undefined)
  assert.equal(world.scene, scene)
  assert.deepEqual(world.save(), save)
  assert.deepEqual(events, [])
  world.record({ set: 'raised' })
  assert.equal(world.landing('stage', [water, bridge, guard]), undefined)
  world.record({ set: 'away' })
  assert.deepEqual(world.landing('stage', [bridge, guard]), guard)
  assert.ok(world.travel('stage', guard))
  assert.equal(world.hero.x, guard.x)
})
test('插件查询目标房间占地时可以读到目的地。解除后恢复阻挡', () => {
  const world = new World([entry, stage])
  const dispose = world.bodies.patch(
    (shape, { room, npc }) => (room === 'stage' && npc.id === 'guard' ? null : shape),
    world.scene,
  )
  assert.deepEqual(world.landing('stage', [guard]), guard)
  dispose()
  assert.equal(world.landing('stage', [guard]), undefined)
})
