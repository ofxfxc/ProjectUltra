/** @file 角色库与出场名单。角色资料共享，战斗中的 HP、招式记忆和冷却只属于一次遭遇。 */
import type { BattleScene } from './backdrop.ts'
import type { Mix } from './mix.ts'
import type { musicChoices } from './climate.ts'
import type { Event } from '../../engine/index.ts'
import type { Draft } from './draft.ts'
import { members, parts, type Role } from './members.ts'
import { menus, type Locale, type Translation } from './schema.ts'
import type { Settlement } from './settlement.ts'

export const firstBattle = 'dusk'
export const maxBattles = 24
export const maxOnstage = 6
export const maxCast = 24
export const titleLimit = 36

/** @brief actors 的顺序决定初始站位与同优先级次序。省略的设置沿用剧本。 */
export interface Lineup {
  id: string
  actors: string[]
  name?: Translation
  /** @brief 当前语言留空就沿用全局提示。配乐不覆盖结算或商店音乐。 */
  flavor?: Translation
  song?: (typeof musicChoices)[number]
  mix?: Mix
  backdrop?: BattleScene
  darkness?: boolean
  conduct?: (typeof parts)[number]
  menu?: (typeof menus)[number]
  tp?: number
  settlement?: Settlement
  /** @brief 按实例编号匹配，撤下再重新上场时仍保留。 */
  payouts?: Record<string, Settlement>
}

/** @brief 没有单独安排场次的旧稿，继续使用全队与原出场顺序。 */
export function lineups(d: Draft): readonly Lineup[] {
  return d.lineups ?? [{ id: firstBattle, actors: members(d).map((a) => a.key) }]
}

export function lineupFor(d: Draft, id: string) {
  return d.lineups?.find((a) => a.id === id)
}
export function hasLineup(d: Draft, id: string) {
  return id === firstBattle || !!lineupFor(d, id)
}

/** @brief 仅从当前编队提供敌方角色。错误引用不能悄悄替换成另一名角色。 */
export function onstage(d: Draft, id = firstBattle): { key: string; role: Role }[] {
  const order = lineupFor(d, id)
  if (!order && id === firstBattle) return members(d)
  if (!order) throw new RangeError('lineup.' + id)
  const cast = new Map(members(d).map(({ key, role }) => [key, role]))
  return order.actors.map((key) => {
    const role = cast.get(key)
    if (!role) throw new RangeError('lineup.' + id + '.actors.' + key)
    return { key, role }
  })
}

export function battleTitle(d: Draft, id: string, locale: Locale = d.locale) {
  const group = lineupFor(d, id)
  return (
    group?.name?.[locale].trim() ||
    onstage(d, id)
      .map((a) => a.role.lines[locale].moth.trim() || a.key)
      .join(' · ')
  )
}

/** @brief 首场保留旧稿的三个进度名。其它场次的结果按稳定编号分别写进存档。 */
export function challenge(
  id = firstBattle,
): Required<Pick<Event, 'encounter' | 'set' | 'onSpare' | 'onDefeat'>> {
  const prefix = id === firstBattle ? '' : 'pier.battle.' + id + '.'
  return { encounter: id, set: prefix + 'done', onSpare: prefix + 'safe', onDefeat: prefix + 'quiet' }
}
