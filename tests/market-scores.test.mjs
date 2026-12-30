/** @file 夜市的每一份独立弹谱都有固定输入可无伤走完。换向、跳跃和回放都走引擎自己的时钟。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { WaveRun } from '../src/engine/index.ts'
import { whalelight } from '../src/maker/examples/market.ts'
import { makeGame } from '../src/maker/project/game.ts'

const scripts = [
  [[0, 36, 'down']],
  [[0, 36, 'up']],
  [[0, 36, 'down']],
  [
    [0, 36, 'up'],
    [68, 136, 'down'],
    [151, 221, 'up'],
    [230, 298, 'down'],
  ],
  [[0, 36, 'down']],
  ['up', 'right', 'down', 'left', 'right', 'left'].map((k, i) => [i * 41, (i + 1) * 41, k]),
  [[0, 36, 'down']],
  [[0, 36, 'down', 'left']],
  [[0, 36, 'up']],
  [[0, 36, 'left']],
  [
    [51, 81, 'ok'],
    [223, 253, 'ok'],
  ],
]

test('独练十一张夜市谱，每张都能无伤重放。鼓阵能挡六次，翻船能从两侧起跳', () => {
  const draft = whalelight(),
    project = makeGame(draft)
  assert.equal(draft.waves.length, scripts.length)
  for (const [i, inputs] of scripts.entries()) {
    const run = new WaveRun(project, i < 6 ? 'dusk' : 'battle-1', i)
    while (!run.done) {
      const keys = inputs.find(([from, to]) => run.frames >= from && run.frames < to)
      run.step(new Set((keys ?? []).slice(2)))
    }
    const id = 'wave ' + (i + 1)
    assert.equal(run.hits, 0, id)
    assert.ok(run.frames > 170, id)
    if (i === 5)
      assert.equal(
        run.arena.recent.filter((e) => e.kind === 'guard' || e.kind === 'perfect').length,
        6,
        id,
      )
    if (i === 6) assert.ok(run.result.grazes > 0, id)
    if (i === 10) assert.equal(run.result.jumps, 2, id)
    const tape = JSON.parse(JSON.stringify(run.tape()))
    run.dispose()
    const copy = WaveRun.replay(project, tape, tape.frames)
    assert.equal(copy.verified, true, id)
    copy.dispose()
  }
})
