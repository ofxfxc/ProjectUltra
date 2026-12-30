/** @file 只读取上一次已提交的决策。光标、触碰与绘制多次采样也不会重复扣次数或抽签。 */
import type { MenuScript, Command } from '../../engine/index.ts'
import type { Draft } from './draft.ts'
import { activeMove, rulebooks } from './circuit.ts'
import type { Rule } from './tactics.ts'

/** @brief 带有效期的菜单变化在下一回合开始生效。保护指令仍由引擎决定。 */
export function menuFor(draft: Draft): MenuScript | undefined {
  const tables = rulebooks(draft)
  const active = [...tables.values()].some((t) => t.size)
  if (draft.menu === 'steady' && !active) return
  return ({ time, stage, round, combat }) => {
    if (stage !== 'command') return {}
    let dominant: Rule | undefined, locked: Command['kind'][] | undefined
    // 同优先级按编队顺序，动作锁合并。防御保底仍由核心引擎负责。
    if (active)
      for (const agent of combat.agents) {
        if (!agent.active) continue
        const move = activeMove(agent, round)
        const rule = move && tables.get(agent.id)?.get(move)
        if (!rule) continue
        if (rule.menu !== 'inherit' && (!dominant || rule.priority > dominant.priority)) dominant = rule
        if (rule.lock !== 'none' && !locked?.includes(rule.lock)) (locked ??= []).push(rule.lock)
      }
    const mode = dominant?.menu ?? draft.menu
    if (mode === 'steady') return locked ? { locked } : {}
    if (mode === 'reverse') return { reverse: true, locked }
    const bar = time / 4
    return {
      locked,
      offsets: Array.from({ length: 6 }, (_, i) => ({
        x: 0,
        y: Math.round(4 * Math.sin(time * 3.5 + i)),
      })),
      hazards:
        mode === 'attack'
          ? [
              {
                id: round + '-' + Math.floor(bar),
                x: 810 * (bar % 1) - 21,
                y: 316,
                radius: 8,
                damage: 3,
                warning: bar % 1 < 0.065,
              },
            ]
          : [],
    }
  }
}
