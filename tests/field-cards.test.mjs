import test from 'node:test'
import assert from 'node:assert/strict'
import { Projection } from '../src/engine/index.ts'
import { fieldCards } from '../src/kit/field/cards.ts'

const item = (id, x, foot, plane = 0) => ({
  x,
  foot,
  y: foot,
  alpha: 1,
  plane,
  who: { kind: 'npc', npc: { id } },
})
test('物件随旋转镜头换序，地面、挂在前面的树冠与隐藏物件不参与角色深度', () => {
  const field = [
    item('tree', 220, 260, 1),
    item('lamp', 250, 210),
    item('b', 400, 190),
    item('puddle', 100, 262, -1),
    item('h', 120, 66),
  ]
  const cast = (eye) =>
    fieldCards(eye, field, (e) => (e.who.npc.id === 'h' ? { kind: 'hidden' } : undefined))
  const flat = cast(new Projection())
  assert.deepEqual(flat.terrain, [field[3]])
  assert.deepEqual(
    flat.cards.map((c) => c.id),
    ['b', 'lamp', 'tree'],
  )
  const turned = cast(new Projection({ tilt: 1, yaw: -Math.PI / 2 }))
  assert.deepEqual(
    turned.cards.map((c) => c.id),
    ['lamp', 'b', 'tree'],
  )
  assert.ok(turned.cards[1].depth > turned.cards[0].depth)
})
test('高度只改变画的位置，不会使处于远处的跳跃者盖住近处队员', () => {
  const camera = new Projection({ tilt: 1, perspective: 1 / 800 })
  const flying = item('bird', 122.8, 126.2)
  const look = { lift: 182, bounds: { x: -27, y: -104, w: 54, h: 109 }, id: 'player' }
  const { cards } = fieldCards(camera, [item('guard', 129, 161), flying], (i) =>
    i === flying ? look : undefined,
  )
  assert.equal(cards[0].id, 'player')
  assert.equal(cards[0].order.z, 0)
  assert.deepEqual(cards[0].bounds, { x: 95, y: 22, w: 54, h: 109 })
  assert.ok(cards[0].screen.y < cards[1].screen.y)
  assert.equal(fieldCards(camera, [flying], () => ({ lift: 3000 })).cards.length, 0)
})

test('布景从地板展开，立起和旋转后铰链位置保持固定。镜头近面后仍允许画面局部出现', () => {
  const flat = new Projection()
  const x = 190,
    y = 234,
    back = item('house', x, y, -1)
  const pose = (camera, pitch, yaw, flip = false) =>
    fieldCards(camera, [back], (a, lens) => {
      assert.equal(a, back)
      assert.equal(lens, camera)
      return {
        panel: { pitch, yaw, dy: -10 },
        bounds: { x: -80, y: -90, w: 160, h: 100 },
        lift: 7,
        flip,
      }
    })
  const a = pose(flat, 0, 0)
  assert.equal(a.cards.length + a.terrain.length, 0)
  assert.equal(a.panels[0].id, 'house')
  assert.deepEqual(a.panels[0].face.at, { x: x - 80, y: y - 90, z: 7 })
  for (const yaw of [0, 0.2, Math.PI, Math.PI / 2])
    for (const flip of [true, false]) {
      const { at, across, down } = pose(flat, Math.PI / 2, yaw, flip).panels[0].face
      const hinge = (k) => at[k] + across[k] / 2 + down[k] * 0.8
      assert.ok(Math.abs(at.z - 87) < 1e-6)
      assert.ok(Math.abs(hinge('x') - x) < 1e-6)
      assert.ok(Math.abs(hinge('y') - (y - 10)) < 1e-6)
      assert.ok(Math.abs(hinge('z') - 7) < 1e-6)
    }
  assert.equal(pose(new Projection({ perspective: 1 }), 0, 0).panels.length, 1)
  assert.throws(() => pose(flat, NaN, 0), RangeError)
})
