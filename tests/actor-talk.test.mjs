/** @file 对话朝向只改变演出，背后的物理朝向、移动状态和时钟应可无损接回。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { World } from '../src/engine/index.ts'
import { costumeOf } from '../src/player/wardrobe.ts'
import { patrol, newMotion, readMotion } from '../src/maker/project/movement.ts'
const none = new Set()
const step = (w, ok = false) => w.step(1 / 120, none, ok ? new Set(['ok']) : none)
function room(talk) {
  const n = {
    id: 'guard',
    name: '巡灯人',
    x: 80,
    y: 80,
    passable: true,
    patrol: { facing: 'down', speed: 120, talk },
    lines: [{ text: '站住！' }],
  }
  return new World([{ id: 'pier', spawn: { x: 190, y: 75 }, npcs: [n, { ...n, id: 'friend', x: 128 }] }])
}
function actor(world, i = 0) {
  return costumeOf({ game: { world }, npc: world.npcs[i], place: 'npc', time: 0 }).poses
}
test('说话时主客分明，方向和口型独立于巡逻、跑步和镜像，收句接回当时那一步', () => {
  const world = room('hero')
  const to = { x: 80, y: 245, running: true, speed: 80 }
  world.orderNpc('guard', { mode: 'path', points: [to] })
  for (let i = 0; i < 5; i++) step(world)
  const a = structuredClone(world.agent('guard'))
  const view = actor(world)
  assert.equal(a.running, true)
  assert.ok(view.some((p) => p.name === 'run.down'))
  assert.equal(world.npcFacing(world.npcs[0]), 'down')
  assert.ok(world.interact('guard'))
  for (let i = 0; i < 35; i++) step(world)
  assert.deepEqual(world.agent('guard'), a)
  assert.equal(world.npcFacing(world.npcs[0]), 'right')
  assert.deepEqual(
    actor(world).map((p) => p.name),
    ['speak.right', 'speak.left', 'speak', 'idle.right', 'idle.left', 'idle'],
  )
  assert.equal(actor(world)[1].mirror, true)
  assert.ok(actor(world).every((p) => p.walkPixels === undefined))
  assert.ok(!actor(world, 1).some((p) => p.name.startsWith('speak')))
  for (let i = 0; i < 3 && world.dialogue; i++) step(world, true)
  assert.equal(world.dialogue, undefined)
  assert.deepEqual(actor(world), view)
  step(world)
  assert.ok(world.agent('guard').y > a.y)
})
test('可指定始终看向柜台，或原地说话。脚底重合不乱转身，未配置时延续已有作品', () => {
  for (const [mode, dir] of [
    [undefined, 'down'],
    ['keep', 'down'],
    ['hero', 'right'],
    ['up', 'up'],
    ['left', 'left'],
  ]) {
    const w = room(mode)
    const n = w.npcs[0]
    assert.ok(w.interact('guard'))
    assert.equal(w.npcFacing(n), dir)
    if (mode === 'hero') {
      w.hero.x = n.x
      w.hero.y = n.y
      assert.equal(w.npcFacing(n), 'down')
    }
  }
  assert.throws(() => room(['left']), RangeError)
  assert.equal(patrol(newMotion()).talk, 'hero')
  const m = { ...newMotion(), talk: 'left' }
  assert.deepEqual(readMotion(m, 'actor'), m)
  assert.equal(patrol(m).talk, 'left')
  assert.throws(() => readMotion({ ...m, talk: 'forward' }, 'actor'))
})
