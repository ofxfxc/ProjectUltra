/** @file 只读取上一次已提交的决策。光标、触碰与绘制多次采样也不会重复扣次数或抽签。 */
import type { MenuScript } from '../../engine/index.ts'
import type { Draft } from './draft.ts'
import { moveKey } from './reactions.ts'

/** @brief 带有效期的菜单变化在下一回合开始生效。保护指令仍由引擎决定。 */
export function menuFor(draft: Draft): MenuScript | undefined {
  const changes = new Map(draft.tactics?.rules.map((r) => [moveKey(r.id), r] as const))
  if (draft.menu === 'steady' && !changes.size) return
  return ({ time, stage, round, combat }) => {
    if (stage !== 'command') return {}
    const agent = changes.size ? combat.agents[0] : undefined
    const p = agent?.lastDecision
    const rule =
      p?.round === round - 1 && p.move && p.move === agent?.lastMove ? changes.get(p.move) : undefined
    const mode = rule && rule.menu !== 'inherit' ? rule.menu : draft.menu
    const locked = rule && rule.lock !== 'none' ? [rule.lock] : undefined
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
