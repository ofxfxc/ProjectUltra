/** @file 对手私有外观和全局外观在取读数前合并，避免先遮住数值又无法恢复。 */
import type { Plugin } from '../../engine/index.ts'
import { scenePainter } from './scene-painter.ts'
import { arrangement } from './mix.ts'
import { styles, BattleLookStack, targetGuide } from '../../player/index.ts'
import { hasLineup } from './lineups.ts'
import { belongs, moveLooks, type LookPreview } from './move-look.ts'
import type { Draft } from './draft.ts'
import { showNotices } from './notices.ts'
import { castRules, members } from './members.ts'

/** @brief 用同一套画笔派发全局外观与局部覆盖。后装的作者插件仍可接管。 */
export function appearance(draft: Draft, preview?: LookPreview): Plugin | undefined {
  const look = draft.look
  const personal = members(draft).flatMap(({ key, role }) =>
    role.localLook ? [{ id: key, look: role.localLook }] : [],
  )
  const changes = castRules(draft).some((r) => r.look)
  const notices = castRules(draft).some((r) => r.notice)
  const songs = new Map(
    draft.lineups?.flatMap((g) =>
      g.song && g.song !== 'auto' ? [[g.id, arrangement(g.song, g.mix)] as const] : [],
    ),
  )
  const bindScenes = scenePainter(draft)
  if (
    !look &&
    !personal.length &&
    !changes &&
    !notices &&
    !songs.size &&
    !bindScenes &&
    !draft.tuning?.inspect
  )
    return
  return {
    id: 'pier/appearance',
    api: 1,
    setup(scope) {
      bindScenes?.(scope)
      if (draft.tuning?.inspect)
        scope.forBattles((b, owner) => {
          targetGuide(b, {}, owner)
        })
      if (songs.size)
        styles.score.patch(
          scope,
          (base, { battle, scene }) => {
            if (!battle || (scene !== 'battle' && scene !== 'boss')) return base
            const song = songs.get(battle.id)
            return song ? { track: song(battle) } : base
          },
          -10,
        )
      if (notices) showNotices(scope, draft)
      if (!look && !personal.length && !changes) return
      const stack = BattleLookStack.forGame(scope.game)
      if (look) stack.add(scope, look)
      for (const row of personal)
        stack.add(scope, row.look, {
          priority: 1,
          when: (ctx) => hasLineup(draft, ctx.battle.id) && belongs(row.id, ctx),
        })
      if (changes) moveLooks(scope, stack, draft, preview)
    },
  }
}
