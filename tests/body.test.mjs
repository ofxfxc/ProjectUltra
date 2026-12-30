import test from 'node:test'
import assert from 'node:assert/strict'
import { objectBody, openGround, World } from '../src/engine/index.ts'

const body = { x: -43, y: -18, w: 50, h: 45 }
const desk = { id: 'counter', x: 150, y: 110, body, name: 'desk', lines: [{ text: 'hello' }] }
const room = { id: 'r', spawn: { x: 30, y: 110 }, npcs: [desk] }
const walk = (w, dt, ...keys) => w.step(dt, new Set(keys), new Set())

test('占地相对脚底平移，行走、队列出生、最近落点和动态覆盖共用同一实体边界', () => {
  const w = new World([room])
  assert.deepEqual(objectBody(desk), { x: 107, y: 92, w: 50, h: 45 })
  const copy = objectBody(desk)
  copy.w = 0
  assert.equal(desk.body.w, 50)
  walk(w, 1, 'right')
  assert.equal(w.hero.x, 100)
  assert.equal(w.nearby.id, 'counter')
  const at = { x: 119, y: 110 }
  assert.equal(openGround(room, at, 18, w.npcs), undefined)
  assert.deepEqual(openGround(room, at, 19, w.npcs), { x: 100, y: 110 })
  walk(w, 21 / 128, 'up')
  walk(w, 1, 'right')
  assert.equal(w.hero.x, 228)
  const start = new World(
    [
      {
        ...room,
        spawn: { x: 187, y: 110 },
        follow: { formation: 'line', spacing: 31 },
        facing: 'right',
      },
    ],
    2,
  )
  for (const a of start.followers) assert.ok(openGround(room, a, 0, start.npcs))
  w.registerPrefab('bench', { name: 'bench', lines: [], body })
  assert.ok(w.place({ id: 'bench', prefab: 'bench', x: 300, y: 93 }))
  walk(w, 2, 'right')
  assert.equal(w.hero.x, 250)
})
test('保留原有大小和穿越规则，脚下临时出现的物件允许脱离', () => {
  for (const extra of [{ zone: { x: 150, y: 110, w: 1, h: 1 } }, { passable: true }]) {
    const w = new World([{ ...room, npcs: [{ ...desk, ...extra }] }])
    walk(w, 1, 'right')
    if (extra.zone) {
      assert.equal(w.hero.x, 150)
      assert.equal(w.dialogue?.text, 'hello')
      w.step(1 / 60, new Set(), new Set(['ok']))
      walk(w, 0.1, 'right')
    }
    assert.ok(w.hero.x > 150)
    assert.ok(openGround(room, desk, 0, w.npcs))
  }
  const w = new World([{ ...room, npcs: [{ ...desk, body: undefined }] }])
  walk(w, 1, 'right')
  assert.equal(w.hero.x, 134)
  w.registerPrefab('thin', { name: 'thin', lines: [], body: { x: -1, y: -1, w: 2, h: 2 } })
  assert.ok(w.place({ id: 'counter', x: 134, y: 110, prefab: 'thin' }))
  walk(w, 1, 'right')
  assert.equal(w.hero.x, 262)
  walk(w, 2, 'left')
  assert.equal(w.hero.x, 142)
})
test('非法矩形在房间预检或实例化被拒，替换失败不会移除已有物件', () => {
  for (const invalid of [
    null,
    [],
    { ...body, h: -1 },
    { ...body, w: 0 },
    { ...body, x: NaN },
    { ...body, w: Infinity },
  ]) {
    assert.throws(() => new World([{ ...room, npcs: [{ ...desk, body: invalid }] }]), /占地/)
    const w = new World([room])
    w.registerPrefab('bad', { ...desk, body: invalid })
    assert.equal(w.place({ id: 'counter', x: 48, y: 110, prefab: 'bad' }), false)
    assert.deepEqual(w.npcs[0].body, body)
  }
})

test('纯函数按状态改变实体而保留交互，异常层隔离、注销与场景退出还原', () => {
  const w = new World([room, { id: 'elsewhere', spawn: { x: 90, y: 44 } }])
  const location = w.scene.fork()
  const shift = location.fork()
  w.bodies.patch((r, { npc }) => (npc.id === 'counter' ? { ...r, x: r.x + 22 } : r), shift)
  const bad = w.bodies.patch(() => ({ x: 0, y: 0, w: 0, h: 14 }), location)
  const before = w.npcs[0]
  assert.equal(w.events.diagnostics.issues.at(-1)?.code, 'pipeline')
  bad()
  assert.equal(before.body.x, -21)
  assert.equal(desk.body.x, -43)
  walk(w, 1, 'right')
  assert.equal(w.hero.x, 122)
  shift.dispose()
  assert.equal(w.npcs[0].body.x, -43)
  w.bodies.patch((r, { world }) => (world.has('open') ? null : r), location)
  w.record({ set: 'open' })
  assert.equal(w.npcs[0].passable, true)
  assert.equal(w.nearby.id, 'counter')
  assert.ok(openGround(room, desk, 0, w.npcs))
  w.travel('elsewhere')
  assert.equal(w.bodies.size, 0)
  w.travel('r')
  assert.equal(w.npcs[0].passable, undefined)
})
