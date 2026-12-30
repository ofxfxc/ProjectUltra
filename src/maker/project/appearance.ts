/** @file 对手私有外观和全局外观在取读数前合并，避免先遮住数值又无法恢复。 */
import type { Plugin } from '../../engine/index.ts'
import { styles, applyBattleLook, type LookContext } from '../../player/index.ts'
import { hasLineup } from './lineups.ts'
import type { Draft } from './draft.ts'
import { showNotices } from './notices.ts'
import { castRules, members, type PersonalLook } from './members.ts'

/** @brief 分开判断说话人和选敌行，不用当前光标代替正在绘制的对象。 */
function subject(draft: Draft, row: LookContext) {
  if (!hasLineup(draft, row.battle.id)) return
  if (row.part === 'list') return row.owner
  if (row.part === 'target') return row.target.side === 'enemy' ? row.target.id : undefined
  if (row.part === 'bubble') return row.battle.combat.agents[row.line.source]?.id
}

/** @brief 用同一套画笔派发全局外观与局部覆盖。后装的作者插件仍可接管。 */
export function appearance(draft: Draft): Plugin | undefined {
  const look = draft.look
  const personal = new Map<string, PersonalLook>()
  for (const { key, role } of members(draft)) {
    const value = role.localLook
    if (!value) continue
    const patch: PersonalLook = {}
    if (value.bubble) patch.bubble = { ...look?.bubble, ...value.bubble }
    if (value.list) patch.list = { ...look?.list, ...value.list }
    if (value.target) patch.target = { ...look?.target, ...value.target }
    personal.set(key, patch)
  }
  const notices = castRules(draft).some((r) => r.notice)
  const songs = new Map(
    draft.lineups?.filter((g) => g.song && g.song !== 'auto').map((g) => [g.id, g.song]),
  )
  if (!look && !personal.size && !notices && !songs.size) return
  return {
    id: 'pier/appearance',
    api: 1,
    setup(scope) {
      if (songs.size)
        styles.score.patch(
          scope,
          (base, { battle, scene }) => {
            if (!battle || (scene !== 'battle' && scene !== 'boss')) return base
            const song = songs.get(battle.id)
            return song && song !== 'auto' ? { track: song } : base
          },
          -10,
        )
      if (notices) showNotices(scope, draft)
      if (look)
        applyBattleLook(scope, look, {
          priority: -10,
          when: personal.size
            ? (row) => {
                if (row.part !== 'bubble' && row.part !== 'target' && row.part !== 'list') return true
                const id = subject(draft, row)
                return !id || !personal.get(id)?.[row.part]
              }
            : undefined,
        })
      for (const [id, style] of personal)
        applyBattleLook(scope, style, {
          priority: -10,
          when: (row) => subject(draft, row) === id,
        })
    },
  }
}
