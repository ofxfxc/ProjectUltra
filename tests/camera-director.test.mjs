import assert from 'node:assert/strict'
import test from 'node:test'
import { CameraDirector, CameraRig, World, flatView } from '../src/engine/index.ts'

const shots = [
  { id: 'paper', pose: {}, duration: 0.5 },
  { id: 'stage', pose: { tilt: 1, yaw: 0.35, zoom: 0.91 }, duration: 2, ease: 'linear' },
  { id: 'yard', pose: { tilt: 0.7, perspective: 0.001 }, when: (x) => x >= 300, duration: 1 },
  { id: 'gate', pose: { x: 701 }, when: (x) => x >= 500, lock: true, duration: 0.4 },
]
function setup(rows = shots) {
  const world = new World([{ id: 'test', spawn: { x: 32, y: 32 } }])
  const rig = new CameraRig(world.scene)
  const lens = new CameraDirector(rig, rows)
  return { world, rig, lens }
}
test('切换覆盖、条件抢镜、锁定、返场，重绘和持续满足条件不会重启时间轴', () => {
  const { lens, rig, world } = setup()
  const log = []
  world.scene.on('camera:start', (e) => log.push(e.data.id))
  assert.ok(lens.update(80, true))
  assert.ok(lens.cycle(-1))
  rig.step(1)
  assert.equal(rig.pose.tilt, 0.5)
  assert.equal(rig.pose.yaw, 0.175)
  assert.ok(!lens.update(100))
  assert.equal(lens.current, 'stage')
  assert.ok(lens.update(301))
  assert.equal(rig.pose.tilt, 0.5)
  rig.step(1)
  assert.equal(rig.pose.yaw, 0)
  assert.deepEqual(lens.choices, ['paper', 'stage', 'yard'])
  assert.ok(lens.cycle())
  assert.ok(!lens.update(320))
  assert.equal(lens.current, 'paper')
  assert.ok(lens.update(510))
  assert.deepEqual(lens.choices, ['gate'])
  assert.ok(!lens.cycle())
  rig.step(1)
  assert.deepEqual(rig.pose, { ...flatView, x: 701 })
  assert.ok(lens.update(290))
  assert.deepEqual(log, ['paper', 'stage', 'yard', 'paper', 'gate', 'paper'])
})
test('转向中途恢复快照，保留手动覆盖，未知镜头和失效轨道不会污染当前状态', () => {
  const { lens, rig } = setup()
  lens.update(320, true)
  lens.cycle(-1)
  rig.step(0.71)
  const save = JSON.parse(JSON.stringify(lens.save()))
  const next = setup().lens
  assert.ok(next.restore(save))
  assert.equal(next.current, 'stage')
  assert.equal(next.matched, 'yard')
  assert.ok(!next.update(310))
  assert.deepEqual(next.save(), save)
  for (const corrupt of [
    null,
    {},
    { ...save, automatic: 'missing' },
    { ...save, active: 'missing' },
    { ...save, rig: { ...save.rig, motion: {} } },
  ])
    assert.ok(!next.restore(corrupt))
  assert.deepEqual(next.save(), save)
  rig.step(0.87)
  next.rig.step(0.87)
  assert.deepEqual(next.rig.pose, rig.pose)
})
test('条件异常、拦截、重入和生命周期互不串扰', () => {
  const { lens, world, rig } = setup([
    ...shots,
    {
      id: 'oops',
      pose: {},
      when: () => {
        throw Error('missing lead')
      },
    },
  ])
  let count = 0
  const stop = world.scene.on('camera:before', (e) => {
    count++
    assert.equal(lens.cycle(), false)
    if (e.data.id === 'gate') e.cancel()
  })
  assert.ok(lens.update(400))
  assert.ok(!lens.update(520))
  for (let i = 0; i < 20; i++) assert.ok(!lens.update(520))
  assert.equal(count, 2)
  assert.equal(lens.current, 'yard')
  assert.equal(lens.matched, 'gate')
  stop()
  assert.ok(lens.select('gate', true))
  assert.equal(rig.pose.x, 701)
  assert.ok(world.events.diagnostics.issues.some((e) => e.site === 'main/oops'))
  rig.dispose()
  assert.ok(!lens.update(5))
  assert.ok(!lens.select('yard'))
  assert.ok(!lens.restore(lens.save()))
})
test('空列表、重复标识、条件默认项、无效姿态和时间在使用前报告', () => {
  for (const rows of [
    [],
    [shots[2]],
    [shots[0], shots[0]],
    [{ id: '', pose: {} }],
    [{ id: 'x', pose: { zoom: 0 } }],
    [{ id: 's', pose: {}, duration: -1 }],
  ])
    assert.throws(() => setup(rows), RangeError)
})
