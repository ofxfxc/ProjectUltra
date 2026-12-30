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

test('练习复用战斗或切到回放时及时撤销旧战场，不接管外部录像的所有权', () => {
  const game = new Game(project)
  const b = game.encounter('maestro')
  const p = new Practice(() => b)
  const first = p.arena
  p.cycle(1)
  assert.ok(first.scope.disposed)
  assert.deepEqual(game.arenas, [p.arena])
  const run = new WaveRun(project, 'maestro', 1)
  p.attach(run)
  assert.equal(game.arenas.length, 0)
  p.cycle(1)
  assert.equal(run.arena.scope.disposed, false)
  assert.deepEqual(game.arenas, [p.arena])
  p.dispose()
  assert.equal(game.arenas.length, 0)
})
test('换波抛错不留新战斗并保留原练习', () => {
  const game = new Game(project)
  let calls = 0
  const p = new Practice(() => {
    const b = game.encounter('maestro')
    if (calls++)
      b.spec = {
        ...b.spec,
        waves: [
          () => {
            throw Error('blocked')
          },
        ],
      }
    return b
  })
  const first = p.arena
  assert.throws(() => p.cycle(0), /blocked/)
  assert.deepEqual(game.arenas, [first])
  assert.equal(game.battles.length, 1)
  assert.equal(p.arena, first)
  p.dispose()
})
