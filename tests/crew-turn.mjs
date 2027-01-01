/** @file 多角色提交行动，跟随判定时钟确认攻击，收集各个敌方波次的控制模式。 */
import assert from 'node:assert/strict'
import { ok, off } from './one-act.mjs'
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
