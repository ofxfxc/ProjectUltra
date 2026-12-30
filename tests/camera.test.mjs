import test from 'node:test'
import assert from 'node:assert/strict'
import { CameraRig, World, advanceTime, flatView } from '../src/engine/index.ts'
const rooms = ['pier', 'port'].map((id) => ({ id, spawn: { x: 24, y: 40 } }))
const fresh = () => new World(rooms)
const panorama = {
  x: 510,
  y: 190,
  z: 21,
  tilt: Math.PI / 3,
  yaw: Math.PI * 2,
  perspective: 1 / 830,
  zoom: 0.86,
}
const none = new Set()
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b)
test('手动和多场景镜头独立计时。绘制采样、逆投影和滤镜都不会再次触发转场', () => {
  const w = fresh()
  const main = new CameraRig(w.scene)
  const manual = new CameraRig(w.scene, { id: 'mini', phases: false })
  const both = new CameraRig(w.scene, { id: 'wide', phases: ['world', 'battle'] })
  const log = []
  for (const signal of ['before', 'start', 'step', 'end'])
    w.scene.on('camera:' + signal, (e) => log.push(signal + '/' + e.data.id), { target: 'main' })
  for (const rig of [main, manual, both]) rig.move('look', panorama, 1)
  advanceTime(w.events, 0.5, 'battle')
  w.step(0.5, none, none)
  near(main.pose.yaw, Math.PI)
  near(main.progress, 0.5)
  assert.equal(manual.progress, 0)
  assert.equal(both.progress, 1)
  const undo = main.effects.patch((p) => ({ ...p, x: p.x + 8 }))
  for (let i = 0; i < 40; i++) {
    const lens = main.projection()
    const p = lens.project({ x: 532, y: 200 })
    near(lens.unproject(p).x, 532)
    near(lens.pose.x, main.pose.x + 8)
  }
  assert.deepEqual(log, ['before/look', 'start/look', 'step/look'])
  undo()
  w.step(0.5, none, none)
  manual.step(1)
  assert.deepEqual(manual.pose, main.pose)
  assert.deepEqual(log.slice(-2), ['step/look', 'end/look'])
  assert.equal(w.travel('port'), true)
  assert.equal(main.scope.disposed, true)
  assert.equal(manual.move('restart', flatView), false)
})
test('可改写和取消的前置事件。过渡从当前位姿连续接上，同帧的结束处理能开启下一段', () => {
  const w = fresh(),
    cam = new CameraRig(w.scene, { phases: false })
  const log = []
  w.scene.on('camera:before', (e) => {
    if (e.data.id === 'hold') e.cancel()
    if (e.data.id === 'flat') e.data.to = { ...flatView, x: 333 }
  })
  w.scene.on('camera:end', ({ data: e }) => {
    log.push([e.id, e.reason])
    if (e.id === 'flat' && e.reason === 'complete') cam.move('pulse', { roll: 0.3 }, 0.2)
  })
  cam.move('high', panorama, 1, 'linear')
  cam.step(0.5)
  const at = cam.pose
  assert.equal(cam.move('hold', flatView), false)
  assert.equal(cam.shot, 'high')
  assert.ok(cam.move('flat', {}, 0.4))
  assert.deepEqual(cam.pose, at)
  cam.step(0.4)
  assert.equal(cam.pose.x, 333)
  assert.equal(cam.shot, 'pulse')
  assert.equal(cam.moving, true)
  assert.ok(cam.stop())
  assert.deepEqual(log, [
    ['high', 'replaced'],
    ['flat', 'complete'],
    ['pulse', 'cancelled'],
  ])
  assert.equal(cam.stop(), false)
})
test('保存到转场中间。恢复不重发进入事件，终点与滤镜前的连续取样吻合', () => {
  const w = fresh(),
    cam = new CameraRig(w.scene)
  w.snapshots.bind('camera', cam, cam.scope)
  cam.move('test', panorama, 0.85, 'out')
  w.step(0.23, none, none)
  const data = JSON.parse(JSON.stringify(w.save()))
  w.step(0.11, none, none)
  const mid = cam.pose
  assert.ok(w.restore(data))
  assert.ok(!cam.moving)
  const next = new CameraRig(w.scene)
  const log = []
  w.scene.on('camera:start', () => log.push('start'))
  w.scene.on('camera:end', () => log.push('end'))
  w.snapshots.bind('camera', next, next.scope)
  w.step(0.11, none, none)
  assert.deepEqual(next.pose, mid)
  w.step(0.6, none, none)
  assert.equal(next.moving, false)
  assert.deepEqual(log, ['end'])
  assert.equal(next.pose.tilt, panorama.tilt)
})
test('拒绝不完整的数字、坏曲线与负时长。监听中改写的动作优先，坏滤镜只产生诊断', () => {
  const w = fresh(),
    cam = new CameraRig(w.scene)
  cam.move('arc', panorama, 1)
  const data = cam.save()
  for (const bad of [
    { ...data, pose: {} },
    { ...data, motion: { ...data.motion, ease: 'other' } },
    { ...data, motion: { ...data.motion, duration: -1 } },
  ]) {
    assert.equal(cam.restore(bad), false)
    assert.deepEqual(cam.save(), data)
  }
  assert.throws(() => cam.step(NaN))
  assert.throws(() => cam.move('out', { zoom: -2 }))
  assert.deepEqual(cam.save(), data)
  cam.effects.patch((p) => ({ ...p, zoom: 0 }))
  assert.deepEqual(cam.projection().pose, cam.pose)
  assert.equal(w.events.diagnostics.issues.at(-1).site, 'camera.main')
  w.scene.on('camera:end', (e) => {
    if (e.data.id === 'arc') cam.move('nested', { x: 4 })
  })
  assert.equal(cam.move('outer', { x: 6 }), false)
  assert.equal(cam.shot, 'nested')
  assert.equal(cam.pose.x, 4)
})
