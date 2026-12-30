/** @file 事件记录要能分辨暂存、同帧反复改写、抽签落空和真实生效的动作。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { fresh } from '../src/maker/defaults.ts'
import { newRule } from '../src/maker/project/logic/model.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { send, wire } from '../src/maker/project/signals.ts'
import { Journal } from '../src/maker/editor/monitor/journal.ts'
import { limit } from '../src/maker/editor/monitor/notes.ts'
const off = new Set()
function sample() {
  const d = fresh()
  d.id = 'pier-1111222233334444'
  const r = newRule([], 'A')
  r.tests = [{ type: 'always' }]
  r.actions.push({ type: 'wire', channel: 'A', write: 'toggle', phase: 'enter' })
  d.logic = [r, { ...r, id: 'other', chance: 0 }]
  return new Game(makeGame(d))
}
test('同一帧开关两次，保留两次真实变化、动作和触发器，断点只请求一次', () => {
  const g = sample(),
    log = new Journal(),
    times = []
  const f = g.scope.fork()
  log.watch = 'A'
  log.attach(
    g,
    f,
    () => 14,
    () => times.push(log.stopped.frame),
  )
  g.step(1 / 60, off, off)
  assert.equal(g.world.has(wire('A')), false)
  assert.deepEqual(
    log.recent.map((r) => r.kind),
    ['rule', 'rule', 'map', 'order', 'map', 'order'],
  )
  assert.deepEqual(
    log.recent.filter((r) => r.result).map((r) => r.result),
    ['accepted', 'miss', 'applied', 'applied'],
  )
  assert.deepEqual(
    log.recent.filter((r) => r.kind === 'map').map((r) => [r.before, r.after]),
    [
      [false, true],
      [true, false],
    ],
  )
  assert.deepEqual(times, [14])
  assert.match(log.stopped.chain.join(' '), /user:pier.order.*script:before.*script:after/)
  assert.equal(log.stopped.room, 'pier')
  assert.equal(log.stopped.id, log.recent[2].id)
  f.dispose()
  assert.equal(g.diagnostics.tracing, false)
  send(g.world, 'A', 'on')
  assert.equal(log.recent.length, 6)
  assert.deepEqual(g.diagnostics.issues, [])
  g.dispose()
})
test('有界追踪不覆盖外部诊断，卸载不改变模拟结果，导出只包含数据', () => {
  const g = sample(),
    original = sample(),
    log = new Journal(),
    hits = []
  const f = g.scope.fork()
  g.diagnostics.trace(7)
  log.watch = 'P'
  let frame = 0
  log.attach(
    g,
    f,
    () => frame,
    () => hits.push(frame),
  )
  for (let i = 0; i < 80; i++) for (const game of [g, original]) game.step(1 / 60, off, off)
  assert.deepEqual(g.save(), original.save())
  log.clear()
  for (frame = 0; frame < limit + 40; frame++) {
    send(g.world, 'C', 'toggle')
    if (frame === 20) send(g.world, 'P', 'toggle')
  }
  assert.equal(log.recent[0].frame, 40)
  assert.deepEqual(hits, [20])
  assert.equal(log.recent.length, limit)
  assert.deepEqual(structuredClone(log.recent), log.recent)
  const version = log.version
  g.events.emit('user:pier.rule', { edge: null })
  g.events.emit('user:pier.ordered', { rule: 'x', index: 4, result: 'fault', action: {} })
  g.events.emit('user:pier.staged', { channel: 'Z', after: false })
  assert.equal(log.version, version)
  f.dispose()
  assert.equal(g.diagnostics.history().length, 7)
  assert.deepEqual(g.diagnostics.issues, [])
  assert.equal(g.diagnostics.tracing, true)
  g.dispose()
  original.dispose()
})
