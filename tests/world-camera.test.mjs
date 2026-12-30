import test from 'node:test'
import assert from 'node:assert/strict'
import {
  World,
  WorldCamera,
  worldCamera,
  CameraRig,
  CameraDirector,
  Projection,
} from '../src/engine/index.ts'
const rooms = ['one', 'two'].map((id) => ({ id, spawn: { x: 198, y: 114 } }))
const director = (world, id) =>
  new CameraDirector(new CameraRig(world.scene, { id }), [
    { id: 'plane', pose: {} },
    { id: 'tent', pose: { tilt: 1 } },
    { id: 'town', pose: { yaw: 0.3 } },
  ])

test('多个视口独立登记、可改写方向、注销和换房自动清理', () => {
  const w = new World(rooms)
  const starts = []
  w.scene.on('camera:bind', ({ data, target }) => {
    assert.equal(worldCamera(w, target), data.view)
    starts.push(target)
  })
  const a = new WorldCamera(w, director(w, 'stage'))
  const b = new WorldCamera(w, director(w, 'mini'))
  assert.equal(worldCamera(w), a)
  assert.throws(() => new WorldCamera(w, director(w, 'stage')), /重复/)
  assert.throws(() => new WorldCamera(w, director(new World(rooms), 'unrelated')))
  for (const view of [a, b]) view.director.update(w, true)
  w.scene.on('camera:input', (e) => {
    if (e.target === 'mini') e.cancel()
    else e.data.direction = -1
  })
  assert.ok(a.cycle(1, 'key'))
  assert.equal(a.director.current, 'town')
  assert.ok(!b.cycle())
  assert.deepEqual(starts, ['stage', 'mini'])
  a.dispose()
  assert.equal(worldCamera(w), b)
  assert.equal(worldCamera(w, 'stage'), undefined)
  assert.ok(!a.cycle())
  assert.ok(w.travel('two'))
  assert.equal(worldCamera(w), undefined)
  assert.equal(b.pick({ x: 0, y: 0 }), undefined)
  assert.ok(!b.cycle())
})

test('屏幕像素、遮挡物和地面交点互不替代。查询无副作用，拦截时不补发默认交互', () => {
  const w = new World(rooms)
  const d = director(w, 'main')
  const projection = new Projection({ tilt: 0.7 })
  const point = projection.project({ x: 410, y: 227, z: 70 })
  const view = new WorldCamera(w, d, {
    projection: () => projection,
    pick: () => ({ id: 'handle', screen: point, world: { x: 410, y: 227, z: 70 }, depth: point.depth }),
  })
  let n = 0
  const stop = w.scene.on('world:pick', ({ data, target }) => {
    assert.equal(target, 'one')
    assert.equal(data.hit.id, 'handle')
    assert.equal(data.ground.z, 0)
    assert.ok(data.ground.y < 227)
    data.object = 'door'
    n++
  })
  assert.equal(view.pick(point).object, 'handle')
  assert.equal(n, 0)
  const seen = []
  assert.ok(
    !view.tap(point, ({ object }) => {
      seen.push(object)
      return false
    }),
  )
  assert.equal(n, 1)
  assert.deepEqual(seen, ['door'])
  stop()
  const off = w.scene.on('world:pick', (e) => e.cancel())
  assert.ok(view.tap(point, () => assert.fail('cancelled')))
  off()
  w.scene.on('world:pick', () => w.travel('two'))
  assert.ok(view.tap(point, () => assert.fail('left')))
  assert.equal(w.room.id, 'two')
  assert.deepEqual(w.events.diagnostics.issues, [])
})
