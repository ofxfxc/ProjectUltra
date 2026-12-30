import test from 'node:test'
import assert from 'node:assert/strict'
import { PoseTrack, Animator, EventScope, EventBus, World } from '../src/engine/index.ts'
const owner = () => new EventScope(new EventBus(), 'test')
const pose = (y, angle = 0, duration = 0.1, cue, ease) => ({ value: { y, angle }, duration, cue, ease })
const options = {
  id: 'wing',
  initial: 'idle',
  angles: ['angle'],
  clips: {
    idle: { frames: [pose(0), pose(4)], repeat: 'loop', pingPong: true },
    windup: {
      frames: [pose(-2, 3, 0.1, 'pull'), pose(5, -3, 0.1, 'impact'), pose(12, -2, 0.2, 'release')],
      next: 'idle',
    },
    fade: { frames: [pose(10, 0, 0.1, 'gone')] },
    run: {
      frames: [pose(1, 0, 0.1, 'step-a', 'hold'), pose(2, 0, 0.1, 'step-b'), pose(3, 0, 0.15, 'step-c')],
      repeat: 'loop',
      pingPong: true,
    },
  },
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' != ' + b)
test('下一个真实帧服从往返、循环、队列和默认后继。离散帧不被插值改变', () => {
  const a = new Animator(options.clips, 'run')
  a.update(0.07)
  assert.equal(a.value.y, 1)
  assert.equal(a.next.y, 2)
  assert.equal(a.weight, 0)
  near(a.remaining, 0.03)
  a.update(0.2)
  assert.equal(a.frame, 2)
  assert.equal(a.next.y, 2)
  a.update(0.1)
  assert.equal(a.next.y, 1)
  a.queue('windup')
  assert.equal(a.next.y, -2)
  a.update(0.29)
  assert.equal(a.frame, 2)
  assert.equal(a.next.y, 0)
  a.play('fade')
  a.update(1)
  assert.equal(a.next.y, 10)
  assert.equal(a.remaining, Infinity)
})
test('短弧角度插值、半途混合后再次中断、临时修正和原地保持', () => {
  const p = new PoseTrack(owner(), options)
  p.play('windup')
  p.step(0.05)
  near(Math.abs(p.pose.angle), Math.PI)
  near(p.pose.y, 1.5)
  p.play('fade', { duration: 0.2, ease: 'linear' })
  near(p.pose.y, 1.5)
  p.step(0.1)
  assert.ok(p.done && p.blending)
  near(p.pose.y, 5.75)
  const off = p.effects.patch((v) => ({ ...v, y: v.y + 2 }))
  near(p.pose.y, 7.75)
  p.play('idle', { duration: 0.1, ease: 'linear' })
  near(p.pose.y, 7.75)
  near(p.pose.y, 7.75)
  off()
  near(p.pose.y, 5.75)
  p.step(0.05)
  near(p.pose.y, 3.875)
  p.speed = 0
  p.step(4)
  near(p.pose.y, 3.875)
  p.speed = 1
  p.step(0.05)
  near(p.pose.y, 4)
  assert.equal(p.blending, false)
})
test('一次跨越多个标记，标记内切换动作会取消后续旧标记。播放倍率改变余量且动作只结束一次', () => {
  const s = owner(),
    p = new PoseTrack(s, options),
    marks = [],
    end = []
  s.on('animation:cue', ({ data }) => {
    marks.push([data.cue, data.at, data.track.pose.y])
    if (data.cue === 'impact') {
      p.speed = 2
      p.play('fade')
    }
  })
  s.on('animation:end', (e) => end.push(e.data.clip))
  p.play('windup')
  p.step(0.3)
  p.step(4)
  assert.deepEqual(
    marks.map((m) => m[0]),
    ['pull', 'impact', 'gone'],
  )
  near(marks[1][1], 0.1)
  near(marks[2][1], 0.1)
  assert.equal(marks[1][2], 5)
  assert.deepEqual(end, ['fade'])
  assert.ok(p.done)
})

test('保存混合姿势并恢复游标，不重放打击点。损坏的过渡不改变时钟', () => {
  const w = new World([{ id: 'deck', spawn: { x: 30, y: 70 } }])
  const create = () => new PoseTrack(w.scene, { ...options, phases: ['world'], snapshots: w.snapshots })
  const marks = []
  w.events.on('animation:cue', (e) => marks.push(e.data.cue))
  let p = create()
  p.speed = 0.75
  p.play('windup', { duration: 0.3 })
  w.step(0.2, new Set(), new Set())
  assert.deepEqual(marks, ['pull', 'impact'])
  const saved = JSON.parse(JSON.stringify(w.save()))
  function trace() {
    marks.length = 0
    const rows = []
    for (let i = 0; i < 85; i++) {
      w.step(1 / 120, new Set(), new Set())
      rows.push([p.name, p.frame, p.pose.angle, p.pose.y])
    }
    return { rows, marks: [...marks] }
  }
  const expected = trace()
  assert.deepEqual(expected.marks, ['release'])
  assert.ok(w.restore(saved))
  assert.ok(p.scope.disposed)
  p = create()
  const clean = p.save()
  for (const row of [
    { cursor: {} },
    { speed: -2 },
    { fade: { ...clean.fade, start: { x: 0.2 } } },
    { fade: { ...clean.fade, duration: 0.01 } },
    { fade: { ...clean.fade, ease: 'bad' } },
  ]) {
    assert.equal(p.restore({ ...clean, ...row }), false)
    assert.deepEqual(p.save(), clean)
  }
  assert.deepEqual(trace(), expected)
})
test('插值中途调速，帧内标记的实际触发偏移准确。循环、队列与分步播放一致', () => {
  function trace(hz) {
    const s = owner(),
      p = new PoseTrack(s, options)
    let t = 0
    const marks = []
    s.on('animation:cue', (e) => marks.push([e.data.cue, Math.round((t + e.data.at) * 1000000)]))
    p.play('run')
    p.queue('windup')
    p.speed = 2
    for (let i = 0; i < hz; i++) {
      p.step(1 / hz)
      t += 1 / hz
    }
    return marks
  }
  const expected = trace(1)
  assert.deepEqual(
    expected.map((m) => m[0]),
    ['step-a', 'step-b', 'step-c', 'step-b', 'pull', 'impact', 'release'],
  )
  for (const hz of [30, 60, 120, 144]) assert.deepEqual(trace(hz), expected)
})
test('无效通道、取消切换、失效目标与零时长连锁均有界', () => {
  const s = owner(),
    p = new PoseTrack(s, options)
  assert.throws(() => new PoseTrack(s, { ...options, angles: ['z'] }))
  assert.throws(
    () =>
      new PoseTrack(s, {
        ...options,
        clips: { ...options.clips, bad: { frames: [{ value: { x: 0 }, duration: 1 }] } },
      }),
  )
  const off = s.on('animation:before', (e) => e.cancel())
  assert.equal(p.play('run'), false)
  off()
  assert.equal(p.play('missing'), false)
  assert.equal(p.name, 'idle')
  assert.equal(p.play('run', { duration: -1 }), false)
  const stop = s.on('animation:before', (e) => {
    e.data.to = 'fade'
  })
  assert.ok(p.play('run'))
  assert.equal(p.name, 'fade')
  stop()
  const cycle = s.on('animation:cue', () => p.play('fade', { restart: true }))
  p.step(0)
  assert.ok(s.diagnostics.issues.at(-1).message.includes('重复'))
  cycle()
  p.step(1)
  assert.ok(p.done)
})
