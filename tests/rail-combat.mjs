/** @file 实际走到尾厢，按战斗命令执行。同一套路径供结局和战后物件测试使用。 */
import assert from 'node:assert/strict'
import { ride } from './rail.mjs'
import { move, use, tick, tap, has } from './walk.mjs'
import { act, spare, defend, ok, off } from './one-act.mjs'

export function inspect(tag = 'zh-CN', wait = true) {
  const g = ride(tag, wait)
  move(g, 384)
  move(g, 283, 'y')
  assert.equal(use(g, 'brake').length, 6)
  assert.equal(g.battle.stage, 'command')
  return g
}
export const at = (cmd, target = 1) => ({ ...cmd, target })
export const magic = (index, target = 0) => ({ kind: 'magic', index, target })

export function round(g, ...actions) {
  const b = g.battle
  for (const a of actions) assert.ok(b.submit(a), JSON.stringify(a))
  const modes = new Set()
  for (let j = 0; j < 1500 && !b.finished && b.stage !== 'command'; j++) {
    if (b.stage === 'wave') modes.add(b.arena.mode)
    if (b.stage === 'timing') g.step(b.timing.next.at - b.timing.time, off, ok)
    else
      g.step(1 / 60, b.arena?.mode === 'shot' ? ok : off, ['log', 'speech'].includes(b.stage) ? ok : off)
  }
  assert.ok(b.finished || b.stage === 'command', b.stage)
  return [...modes]
}
export function leave(g) {
  for (let i = 0; i < 240 && g.battle; i++) tap(g)
  tick(g, 48)
  assert.ok(!g.battle)
  assert.ok(has(g, 'H'))
  assert.deepEqual(g.events.diagnostics.issues, [])
}
export function peace(g) {
  assert.deepEqual(round(g, act(0), at(act(0)), defend), ['free'])
  const c = g.battle.combat
  assert.deepEqual(
    c.agents.map((a) => a.lastMove),
    ['rule-4', 'rule-5'],
  )
  assert.deepEqual(
    c.enemies.map((e) => e.mercy),
    [40, 50],
  )
  assert.deepEqual(round(g, act(1), at(act(1))), [])
  assert.deepEqual(
    c.enemies.map((e) => e.mercy),
    [100, 100],
  )
  round(g, spare, at(spare), defend)
  leave(g)
}
