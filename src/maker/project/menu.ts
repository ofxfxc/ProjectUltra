/** @file 只读取上一次已提交的决策。光标、触碰与绘制多次采样也不会重复扣次数或抽签。 */
import type { MenuScript, Command } from '../../engine/index.ts'
import { defaults } from './tuning.ts'
import type { Draft } from './draft.ts'
import { activeMove, rulebooks } from './circuit.ts'
import { phraseKey } from './members.ts'
import type { Rule } from './tactics.ts'

/** @brief 带有效期的菜单变化在下一回合开始生效。保护指令仍由引擎决定。 */
export function menuFor(draft: Draft): MenuScript | undefined {
  const tables = rulebooks(draft)
  const active = [...tables.values()].some((t) => t.size)
  const target = draft.tuning?.singleTargets ?? defaults().singleTargets
  const list = draft.tuning?.singleLists ?? defaults().singleLists
  if (draft.menu === 'steady' && !active && !target && !list) return
  return ({ time, stage, round, combat, battle }) => {
    if (stage !== 'command') {
      const field = stage === 'target' ? 'targetPage' : 'listPage'
      let single = stage === 'target' ? target : list
      let rank = -Infinity
      if (active)
        for (const agent of combat.agents) {
          if (!agent.active) continue
          const key = activeMove(agent, round)
          const rule = key ? tables.get(agent.id)?.get(key) : undefined
          if (rule?.[field] && rule.priority > rank) {
            rank = rule.priority
            single = rule[field] === 'single'
          }
        }
      return { columns: single ? 1 : 2 }
    }
    let dominant: Rule | undefined, locked: Command['kind'][] | undefined
    let hint: string | undefined,
      priority = -Infinity
    const lockHints: Partial<Record<Command['kind'], string>> = {}
    const rank: Partial<Record<Command['kind'], number>> = {}
    // 同优先级按编队顺序，动作锁合并。防御保底仍由核心引擎负责。
    if (active)
      for (const agent of combat.agents) {
        if (!agent.active) continue
        const move = activeMove(agent, round)
        const rule = move && tables.get(agent.id)?.get(move)
        if (!rule) continue
        if (rule.menu !== 'inherit' && (!dominant || rule.priority > dominant.priority)) dominant = rule
        const key = (field: 'menuLine' | 'lockHint') => {
          const label = phraseKey(agent.id, field + '-' + rule.id)
          if (rule[field] && battle.i18n.t(label)) return '@' + label
        }
        if (rule.menuLine && rule.priority > priority) {
          const next = key('menuLine')
          if (next) {
            hint = next
            priority = rule.priority
          }
        }
        const kind = rule.lock
        if (kind !== 'none') {
          if (!locked?.includes(kind)) (locked ??= []).push(kind)
          if (rule.lockHint && rule.priority > (rank[kind] ?? -Infinity)) {
            const reason = key('lockHint')
            if (reason) {
              lockHints[kind] = reason
              rank[kind] = rule.priority
            }
          }
        }
      }
    const mode = dominant?.menu ?? draft.menu
    const frame = {
      ...(hint ? { hint } : {}),
      ...(locked ? { locked } : {}),
      ...(Object.keys(rank).length ? { lockHints } : {}),
    }
    if (mode === 'steady') return frame
    if (mode === 'reverse') return { reverse: true, ...frame }
    const bar = time / 4
    return {
      ...frame,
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
