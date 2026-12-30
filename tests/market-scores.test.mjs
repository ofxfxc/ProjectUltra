/** @file 夜市的每一份独立弹谱都有固定输入可无伤走完。换向、跳跃和回放都走引擎自己的时钟。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { WaveRun } from '../src/engine/index.ts'
import { whalelight } from '../src/maker/examples/market.ts'
import { makeGame } from '../src/maker/project/game.ts'

import { scripts } from '../tools/maker/market-input.mjs'

test('独练十一张夜市谱，每张都能无伤重放。鼓阵能挡六次，翻船能从两侧起跳', () => {
  const draft = whalelight(),
    project = makeGame(draft)
  assert.equal(draft.waves.length, scripts.length)
  for (const [i, inputs] of scripts.entries()) {
    const run = new WaveRun(project, i < 6 ? 'dusk' : 'battle-1', i)
    const contacts = []
    while (!run.done) {
      const keys = inputs.find(([from, to]) => run.frames >= from && run.frames < to)
      run.step(new Set((keys ?? []).slice(2)))
      for (const { kind } of run.arena.contacts) contacts.push(kind)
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
    if (i === 6) assert.equal(run.result.grazes, 3, id)
    if (i === 7) {
      assert.equal(contacts.filter((kind) => kind === 'break').length, 3, id)
      assert.equal(contacts.filter((kind) => kind === 'pickup').length, 3, id)
      assert.equal(run.result.emitted, 6, id)
    }
    if (i === 9) {
      assert.equal(contacts.filter((kind) => kind === 'pickup').length, 6, id)
      assert.ok(run.result.grazes > 0, id)
    }
    if (i === 10) assert.equal(run.result.jumps, 2, id)
    const tape = JSON.parse(JSON.stringify(run.tape()))
    run.dispose()
    const copy = WaveRun.replay(project, tape, tape.frames)
    assert.equal(copy.verified, true, id)
    copy.dispose()
  }
})

test('两位摊主独立出手，原地能被双方击中，两段合奏各有无伤路线', () => {
  const project = makeGame(whalelight()),
    duo = project.encounters.dusk
  const turns = [0, 1].map((index) => ({
    commands: [0, 1].map((target) => ({ kind: 'act', index, target })),
  }))
  duo.scenarios = turns.map((_, i) => ({
    name: 'Duet ' + (i + 1),
    reactive: true,
    turns: turns.slice(0, i + 1),
  }))
  const routes = [
    [
      [0, 36, 'up'],
      [76, 125, 'right'],
      [140, 186, 'down'],
      [186, 191, 'down', 'left'],
      [191, 235, 'left'],
      [249, 275, 'up'],
    ],
    [
      [0, 40, 'down'],
      [89, 178, 'up'],
      [188, 277, 'down'],
      [281, 300, 'up'],
    ],
  ]
  for (const [i, seq] of routes.entries()) {
    const run = () => new WaveRun(project, 'dusk', duo.waves.length + i)
    const still = run(),
      hits = new Set()
    while (!still.done) {
      still.step()
      for (const e of still.arena.contacts) if (e.kind === 'hit') hits.add(e.source)
    }
    assert.deepEqual(hits, new Set([0, 1]))
    still.dispose()
    const active = run()
    while (!active.done) {
      const step = seq.find(([start, end]) => start <= active.frames && active.frames < end)
      active.step(new Set(step?.slice(2)))
    }
    assert.equal(active.hits, 0)
    assert.ok(active.result.grazes >= 2)
    const tape = active.tape()
    active.dispose()
    const replay = WaveRun.replay(project, tape, tape.frames)
    assert.equal(replay.verified, true)
    replay.dispose()
  }
})
