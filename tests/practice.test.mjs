import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, WaveRun } from '../src/engine/index.ts'
import { Practice } from '../src/player/practice.ts'
import { project } from '../src/example/project.ts'

test('普通练习可按括号换波，录制与回放时换波和确认不会悄悄丢掉时间线', () => {
  const game = new Game(project)
  const session = new Practice(() => game.encounter('maestro'))
  const none = new Set()
  function press(key) {
    const active = new Set([key])
    session.step(1 / 60, active, active)
    session.step(1 / 60, none, none)
  }
  press('next')
  assert.equal(session.index, 1)
  const run = new WaveRun(project, 'maestro', 1)
  session.attach(run)
  press('previous')
  press('next')
  press('back')
  assert.equal(session.index, 1)
  assert.equal(session.run, run)
  assert.equal(run.frames, 6)
  const replay = WaveRun.replay(project, run.tape())
  session.attach(replay)
  press('next')
  press('previous')
  press('ok')
  press('ok')
  assert.equal(session.run, replay)
  assert.equal(replay.verified, true)
  session.cycle(1)
  assert.equal(session.index, 2)
  assert.equal(session.run, undefined)
})
