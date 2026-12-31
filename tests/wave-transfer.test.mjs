/** @file 只迁移按键，原场验错、短片段、安全补帧和提前结束相互独立。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { WaveRun } from '../src/engine/index.ts'
import { transferWave, reviewWave } from '../src/author/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'

function game(duration) {
  const game = makeGame(fresh())
  const wave = () => ({ box: { left: 270, right: 498, top: 48, bottom: 224 }, duration })
  game.encounters.dusk.waves = [wave, wave]
  return game
}
function record(project, n = 480) {
  const run = new WaveRun(project, 'dusk', 0)
  try {
    for (let i = 0; i < n && !run.done; i++)
      run.step(new Set(['ok', 'left']), i % 4 ? { x: 360.5, y: 161 } : undefined)
    return run.tape()
  } finally {
    run.dispose()
  }
}

test('原工程完整复现后才能创建接收场。短片段和指针不自动延长', () => {
  const source = game(3),
    target = game(4),
    clip = record(source, 27)
  const input = structuredClone(clip)
  const { source: s, tape } = transferWave(source, clip, target, { idleFrames: 90, wave: 1 })
  assert.equal(s.verified, true)
  assert.equal(s.complete, false)
  assert.deepEqual(tape.runs, clip.runs)
  assert.equal(tape.project, target.id)
  assert.equal(tape.wave, 1)
  assert.equal(tape.frames, 27)
  assert.equal(reviewWave(target, tape).verified, true)
  assert.deepEqual(clip, input)
  clip.result.grazes++
  const bad = transferWave(source, clip, target, { encounter: 'does-not-exist' })
  assert.equal(bad.source.verified, false)
  assert.equal(bad.tape, undefined)
  for (const idleFrames of [NaN, 12.7, -1, 18001])
    assert.throws(() => transferWave(source, clip, target, { idleFrames }), RangeError)
})

test('目标场可以提前结束，也能松键等待更长的尾声。长场只补允许的帧数', () => {
  const source = game(0.6),
    original = record(source)
  for (const [duration, pad, complete] of [
    [0.34, 0, true],
    [1.5, 10, false],
    [1.5, 90, true],
  ]) {
    const target = game(duration)
    const { source: s, tape } = transferWave(source, original, target, { idleFrames: pad })
    assert.equal(s.complete, true)
    const pass = reviewWave(target, tape)
    assert.equal(pass.complete, complete)
    assert.ok(pass.verified)
    if (!pad) assert.ok(tape.frames < original.frames)
    else {
      assert.ok(tape.frames > original.frames)
      assert.equal(tape.runs.at(-1)[1], 0)
      assert.ok(tape.frames <= original.frames + pad)
      if (!complete) assert.equal(tape.frames, original.frames + pad)
    }
  }
})
