import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WaveRun, practiceCount } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'

test('逐一录制全部练习，变更语言后从 JSON 重放。逐帧接触、计时和最终摘要一致', () => {
  let waves = 0,
    hits = 0,
    grazes = 0
  for (const [id, spec] of Object.entries(project.encounters))
    for (let i = 0; i < practiceCount(spec); i++) {
      const record = new WaveRun(project, id, i)
      const events = []
      while (!record.done) {
        const frame = record.frames
        const held = new Set([['left', 'up', 'right', 'down'][Math.floor(frame / 31) % 4]])
        if (frame % 41 < 29) held.add('ok')
        if (frame % 65 < 13) held.add('back')
        const p = frame % 100 < 12 ? { x: 320 + (frame % 80), y: 100 + (frame % 50) } : undefined
        record.step(held, p)
        events.push(record.arena.contacts.map((e) => [e.kind, e.id, e.time, e.amount]))
      }
      const tape = JSON.parse(JSON.stringify(record.tape()))
      const replay = WaveRun.replay({ ...project, locale: 'ja' }, tape)
      assert.ok(replay.replaying)
      assert.equal(replay.verified, undefined)
      assert.ok(tape.runs.length * 2 < tape.frames)
      tape.runs.length = 0
      while (replay.step(new Set(['ignore', 'down']), { x: 80, y: 91 })) {
        assert.deepEqual(
          replay.arena.contacts.map((e) => [e.kind, e.id, e.time, e.amount]),
          events[replay.frames - 1],
          id + ' / ' + i + ' / ' + replay.frames,
        )
      }
      assert.equal(replay.step(), false)
      assert.equal(replay.verified, true, id + ' / ' + i)
      assert.deepEqual(replay.result, record.result)
      assert.deepEqual(replay.tape(), record.tape())
      hits += replay.hits
      grazes += replay.result.grazes
      waves++
    }
  assert.ok(waves >= 30 && hits > 0 && grazes > 0)
  console.log('回放核对', waves, '波，受击', hits, '次，擦弹', grazes, '次')
})

test('部分回放冻结在导出时的帧，导出结果互相隔离，数值改变时报告不一致', () => {
  const run = new WaveRun(project, 'warden', 0)
  assert.equal(run.tape(), undefined)
  for (let i = 0; i < 75; i++) run.step()
  const data = run.tape()
  assert.deepEqual(data.runs, [[75, 0]])
  run.step()
  const replay = WaveRun.replay(project, data)
  while (replay.step()) {}
  assert.equal(replay.frames, 75)
  assert.equal(replay.total, 75)
  assert.ok(replay.arena.remaining > 0 && replay.verified)
  data.result.x++
  const different = WaveRun.replay(project, data)
  while (different.step()) {}
  assert.equal(different.verified, false)
  assert.equal(replay.verified, true)
})

test('无效输入在运行项目前拒绝。不得按原型键、外部项目或任意帧数发起回放', () => {
  const r = new WaveRun(project, 'warden', 0)
  r.step()
  const tape = r.tape()
  for (const patch of [
    { format: 'v0' },
    { project: 'other' },
    { encounter: '__proto__' },
    { encounter: 'constructor' },
    { wave: -1 },
    { wave: 100 },
    { frames: 18001 },
    { frames: Infinity },
    { frames: 1.1 },
    { frames: 0 },
    { runs: [] },
    { runs: [[0, 0]] },
    { runs: [[1, 64]] },
    { runs: [[2, 3]] },
    { runs: [[1, 0, 2]] },
    { runs: [[1, 0, NaN, 0]] },
    { runs: [[1, 0, 0, 1e7]] },
    { result: {} },
    { result: { ...tape.result, x: null } },
  ])
    assert.throws(() => WaveRun.replay(project, { ...tape, ...patch }), RangeError)
  assert.throws(() => r.step(new Set(), { x: NaN, y: 0 }), RangeError)
  assert.equal(r.frames, 1)
})

test('定位与接手涵盖首帧、段边界、长按中途和片段结尾。原录像与输入快照互不影响', () => {
  const source = new WaveRun(project, 'maestro', 9)
  const keys = new Set(['ok', 'left'])
  const point = { x: 302, y: 156 }
  for (let i = 0; i < 120; i++)
    i < 44 ? source.step(keys, point) : i < 80 ? source.step() : source.step(keys)
  const tape = source.tape()
  const original = structuredClone(tape)
  for (const n of [-1, 1.2, '1', NaN, 121])
    assert.throws(() => WaveRun.replay(project, tape, n), RangeError)
  for (const frame of [0, 1, 43, 44, 45, 79, 80, 81, 120]) {
    const replay = WaveRun.replay(project, tape, frame)
    const control = new WaveRun(project, 'maestro', 9)
    for (let i = 0; i < frame; i++)
      i < 44 ? control.step(keys, point) : i < 80 ? control.step() : control.step(keys)
    assert.equal(replay.frames, frame)
    assert.deepEqual(replay.lastInput, control.lastInput)
    if (frame === 0) assert.equal(replay.lastInput, undefined)
    if (frame > 0 && frame <= 44) {
      const view = replay.lastInput
      view.held.clear()
      view.pointer.x = -100
      assert.deepEqual(replay.lastInput, { held: keys, pointer: point })
    }
    assert.deepEqual(replay.result, control.result)
    const arena = replay.arena
    assert.equal(replay.canTakeOver, true)
    assert.equal(replay.takeOver(), true)
    assert.equal(replay.takeOver(), false)
    assert.equal(replay.replaying, false)
    assert.equal(replay.done, false)
    assert.equal(replay.arena, arena)
    assert.equal(replay.total, undefined)
    assert.equal(replay.verified, undefined)
    assert.deepEqual(replay.tape(), control.tape())
    for (let i = 0; i < 60; i++) {
      replay.step(keys, point)
      control.step(keys, point)
    }
    assert.deepEqual(replay.tape(), control.tape())
    const check = WaveRun.replay(project, replay.tape(), replay.frames)
    assert.equal(check.verified, true)
    assert.deepEqual(tape, original)
  }
})

test('完整波次结束后不能接手，数据漂移导致提前结束时定位也会停止', () => {
  const source = new WaveRun(project, 'warden', 0)
  while (source.step()) {}
  const tape = source.tape()
  const before = WaveRun.replay(project, tape, tape.frames - 1)
  assert.equal(before.takeOver(), true)
  assert.equal(before.step(), true)
  assert.deepEqual(before.tape(), tape)
  const end = WaveRun.replay(project, tape, tape.frames)
  assert.equal(end.canTakeOver, false)
  assert.equal(end.takeOver(), false)
  assert.equal(end.verified, true)
  const longer = { ...tape, frames: tape.frames + 3, runs: [[tape.frames + 3, 0]] }
  const changed = WaveRun.replay(project, longer, longer.frames)
  assert.equal(changed.frames, tape.frames)
  assert.equal(changed.verified, false)
  assert.equal(changed.takeOver(), false)
})
