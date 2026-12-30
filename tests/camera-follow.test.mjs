import test from 'node:test'
import assert from 'node:assert/strict'
import { CameraFollow, CameraRig, World } from '../src/engine/index.ts'

test('跟随半宽、边界与高度三轴独立。目标停在死区内不漂移，瞬移可直接对焦', () => {
  const limits = { x: [0, 120], y: [-100, 50], z: [5, 5] }
  const f = new CameraFollow({ x: -20, y: 2 }, { margin: { x: 20, y: 10 }, limits })
  limits.x[1] = 10
  assert.deepEqual(f.point, { x: 0, y: 2, z: 5 })
  const anchor = f.point
  anchor.y = 4
  assert.equal(f.point.y, 2)
  assert.deepEqual(f.step({ x: 17, y: -6 }, 1), { x: 0, y: 2, z: 5 })
  assert.deepEqual(f.step({ x: 100, y: 120, z: 44 }, 1), { x: 80, y: 50, z: 5 })
  assert.deepEqual(f.step({ x: 61, y: 40 }, 1), { x: 80, y: 50, z: 5 })
  assert.deepEqual(f.step({ x: 48, y: 20 }, 1), { x: 68, y: 30, z: 5 })
  assert.deepEqual(f.snap({ x: 155, y: 22, z: 25 }), { x: 120, y: 22, z: 5 })
})

test('平滑时间与步频无关。存档同时恢复理想焦点和正在过渡的坐标，坏值不会破坏轨迹', () => {
  const follow = () =>
    new CameraFollow({ x: 0, y: 0 }, { halfLife: 0.5, margin: { x: 5 }, limits: { x: [0, 50] } })
  const one = follow(),
    many = follow()
  const end = { x: 29, y: -2, z: 64 }
  assert.deepEqual(one.step(end, 0.5), { x: 12, y: -1, z: 32 })
  for (let i = 0; i < 120; i++) many.step(end, 1 / 240)
  for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(one.point[k] - many.point[k]) < 1e-10)
  const save = one.save()
  const recover = follow()
  assert.ok(recover.restore(JSON.parse(JSON.stringify(save))))
  const move = { x: 24, y: -5 }
  assert.deepEqual(one.step(move, 0.125), recover.step(move, 0.125))
  for (const invalid of [
    null,
    {},
    { ...save, point: { x: 400, y: 0, z: 0 } },
    { ...save, goal: { x: 4, y: Infinity, z: 0 } },
  ]) {
    const now = one.save()
    assert.ok(!one.restore(invalid))
    assert.deepEqual(one.save(), now)
  }
  const before = one.save()
  one.step({ x: 0, y: 80 }, 0)
  assert.deepEqual(one.save(), before)
  assert.throws(() => one.step(move, -1))
  assert.throws(() => one.snap({ x: 1, y: NaN }))
  assert.throws(() => new CameraFollow(end, { margin: { z: -1 } }))
  assert.throws(() => new CameraFollow(end, { limits: { x: [4, 1] } }))
  assert.deepEqual(one.save(), before)
})

test('相机请求只复制坐标。可改目标、撤销、隔离异常和按视口卸载', () => {
  const w = new World([{ id: 'port', spawn: { x: 31, y: 50 } }])
  const rig = new CameraRig(w.scene, { id: 'a' })
  const second = new CameraRig(w.scene, { id: 'b' })
  const actor = { x: 31, y: 50, name: 'map' }
  const handle = w.scene.fork()
  handle.on('camera:aim', (e) => {
    if (e.target !== 'a') return
    assert.deepEqual(Object.keys(e.data.point), ['x', 'y', 'z'])
    if (e.data.subject === 'hero') e.data.point.x += 9
    if (e.data.subject === 'off') e.cancel()
    if (e.data.subject === 'bad') e.data.point.z = Infinity
  })
  assert.equal(rig.aim('hero', actor).x, 40)
  assert.equal(actor.x, 31)
  assert.equal(second.aim('hero', actor).x, 31)
  assert.equal(rig.aim('off', actor), undefined)
  const count = w.scene.diagnostics.issues.length
  assert.equal(rig.aim('bad', actor), undefined)
  assert.equal(w.scene.diagnostics.issues.length, count + 1)
  handle.dispose()
  assert.equal(rig.aim('hero', actor).x, 31)
  rig.dispose()
  assert.equal(rig.aim('hero', actor), undefined)
})
