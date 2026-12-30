/** @file 选敌行的临时状态说明，跟随上回合真正出招的个体，不读取光标或菜单序号。 */
import type { GameScope } from '../../engine/index.ts'
import { styles } from '../../player/index.ts'
import { phraseKey } from './members.ts'
import { moveKey } from './reactions.ts'
import { activeMove, rulebooks } from './circuit.ts'
import { hasLineup } from './lineups.ts'
import type { Draft } from './draft.ts'

/** @brief 只在选招被采纳后启用，持续到下一次行动结束。预览可在独立试战中指定招式。 */
export function showNotices(scope: GameScope, draft: Draft, preview?: { actor: string; rule: number }) {
  const books = rulebooks(draft)
  return styles.target.patch(
    scope,
    (style, { battle, target }) => {
      if (!hasLineup(draft, battle.id) || target.side !== 'enemy') return style
      const id = target.id
      const move = activeMove(battle.combat.agents[target.index], battle.round)
      const rule = preview?.actor === id ? preview.rule : move && books.get(id)?.get(move)?.id
      if (!rule || !books.get(id)?.get(moveKey(rule))?.notice) return style
      const message = battle.i18n.t(phraseKey(id, 'notice-' + rule))
      if (!message) return style
      const badge = { id: 'notice', text: message, color: '#c4b4eb', maxWidth: 148 }
      return { ...style, badges: [...(style.badges ?? []), badge] }
    },
    -6,
  )
}
