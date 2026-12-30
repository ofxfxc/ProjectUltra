import test from 'node:test'
import assert from 'node:assert/strict'
import { World } from '../src/engine/index.ts'
import { walkable } from '../src/engine/world/terrain.ts'
const runner = {
  name: 'Rook',
  id: 'a',
  x: 40,
  y: 80,
  passable: true,
  patrol: { speed: 90, waypoints: [{ x: 40, y: 230 }] },
  lines: [{ text: 'hey' }],
}
const level = {
  id: 'hall',
  spawn: { x: 160, y: 80 },
  bounds: { x: 0, y: 0, w: 300, h: 240 },
  npcs: [runner, { ...runner, id: 'b', x: 20 }],
}
const run = (w, t = 1 / 120) => w.step(t, new Set(), new Set())
const pilot = (w, fn) => w.events.on('npc:drive', fn, { target: 'a' })
const pt = (p) => [p.x, p.y]
test('各自接管角色，绕障、到达和原地转向。解除后恢复原始巡逻', () => {
  const rooms = [{ ...level, solids: [{ x: 92, y: 40, w: 18, h: 80 }] }]
  const w = new World(rooms),
    baseline = new World(rooms)
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) {
      run(w)
      run(baseline)
      assert.deepEqual(w.agent('b'), baseline.agent('b'))
    }
  }
  const log = []
  const off = pilot(w, (e) => {
    e.data.order = { goal: { x: 180, y: 80 }, speed: 128, running: true, facing: 'left' }
  })
  w.events.on('npc:motion', (e) =>
    log.push([
      e.target,
      e.data.result,
      e.data.actor.dir,
      walkable(w.room, e.data.npc),
      e.data.actor.running,
    ]),
  )
  advance(30)
  assert.equal(w.agent('a').running, true)
  assert.equal(w.agent('a').dir, 'left')
  assert.ok(w.agent('b').y > 80)
  advance(240)
  assert.deepEqual(pt(w.agent('a')), [180, 80])
  assert.ok(log.every((r) => r[3]))
  assert.ok(log.some(([id, r]) => id === 'a' && r === 'arrived'))
  assert.ok(log.every(([id, r]) => id === 'a' || r === 'default'))
  off()
  const hold = pilot(w, (e) => {
    e.data.order = { facing: 'up' }
  })
  advance(12)
  assert.equal(w.agent('a').dir, 'up')
  assert.equal(log.at(-2)[1], 'holding')
  hold()
  advance(12)
  assert.ok(w.agent('a').y > 80)
})
test('动墙变化清掉旧路线。目标在墙上、断路、取消或非法时保持原地', () => {
  const w = new World([
    { ...level, tiles: [{ id: 'gate', tileWidth: 20, tileHeight: 240, cols: 15, rows: 1, solid: [1] }] },
  ])
  const out = []
  let order
  pilot(w, (e) => {
    if (order === false) e.cancel()
    else e.data.order = order
  })
  w.events.on('npc:motion', (e) => out.push(e.data.result), { target: 'a' })
  w.tiles.fill('gate', { x: 5, y: 0, w: 1, h: 1 }, 1)
  for (const x of [110, 200, -10]) {
    order = { goal: { x, y: 80 } }
    run(w)
    assert.equal(out.at(-1), 'blocked')
  }
  order = false
  run(w)
  order = { goal: { x: 100, y: NaN } }
  run(w)
  assert.deepEqual(out.slice(-2), ['paused', 'paused'])
  assert.equal(w.agent('a').x, 40)
  assert.equal(w.events.diagnostics.issues.at(-1).code, 'motion')
  order = { goal: { x: 200, y: 80 } }
  w.tiles.fill('gate', { x: 5, y: 0, w: 1, h: 1 }, 0)
  run(w, 0.4)
  assert.ok(w.agent('a').x > 40)
  assert.equal(out.at(-1), 'moving')
})
test('高速追击穿过半径不到一像素的对象也会触发，关闭接触不触发', () => {
  for (const contact of [true, false]) {
    const w = new World([{ ...level, npcs: [{ ...runner, touch: 0.1 }] }])
    pilot(w, (e) => {
      e.data.order = { goal: { x: 280, y: 80 }, speed: 36000, contact }
    })
    run(w)
    assert.equal(!!w.dialogue, contact)
  }
  const w = new World([{ ...level, npcs: [{ ...runner, x: 160.3, touch: 0.01, patrol: undefined }] }])
  w.step(0.05, new Set(['right']), new Set())
  assert.equal(w.dialogue.text, 'hey')
})
test('决策期间移除、同名重建或换场景不让旧代理再执行一步', () => {
  const w = new World([level, { ...level, id: 'there' }])
  w.registerPrefab('new', runner)
  const out = []
  w.events.on('npc:motion', (e) => out.push(e.target))
  let remove = pilot(w, () => w.remove('a'))
  run(w)
  assert.equal(w.agent('a'), undefined)
  assert.deepEqual(out, [])
  remove()
  w.place({ id: 'a', prefab: 'new', x: 30, y: 30 })
  remove = pilot(w, () => w.place({ id: 'a', prefab: 'new', x: 55, y: 55 }))
  run(w)
  assert.deepEqual(pt(w.agent('a')), [55, 55])
  remove()
  pilot(w, () => w.travel('there'))
  run(w, 0.5)
  assert.equal(w.room.id, 'there')
  assert.deepEqual(pt(w.agent('b')), [20, 80])
})
