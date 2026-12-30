/** @file 场次增删与换阵。剧情引用绑定稳定编号，移除时不替作者改写原有事件。 */
import type { Draft } from './project/draft.ts'
import {
  firstBattle,
  lineups,
  lineupFor,
  maxOnstage,
  maxBattles,
  type Lineup,
} from './project/lineups.ts'
import { findRole } from './project/members.ts'
import { battleLinks } from './project/read-lineups.ts'

/** @brief 第一次编辑名单时固定当时的角色顺序。旧稿无需预先转换。 */
export function fixCast(d: Draft): Lineup[] {
  if (!d.lineups) d.lineups = Array.from(lineups(d))
  return d.lineups
}

export function addBattle(d: Draft, from = firstBattle) {
  const source = lineups(d).find((a) => a.id === from)
  if (!source || lineups(d).length >= maxBattles) return
  const list = fixCast(d)
  let index = 1
  while (list.some((a) => a.id === 'battle-' + index)) index++
  const id = 'battle-' + index
  // 不默认复制奖励与场次开关。它们会改变故事进度。
  list.push({
    id,
    actors: [...source.actors],
    ...(source.conduct && { conduct: source.conduct }),
    ...(source.menu && { menu: source.menu }),
    ...(source.tp !== undefined && { tp: source.tp }),
  })
  return id
}

export function battleUse(d: Draft, id: string) {
  for (const link of battleLinks(d)) if (link.id === id) return link
}

export function removeBattle(d: Draft, id: string) {
  if (!d.lineups || id === firstBattle || !lineupFor(d, id) || battleUse(d, id)) return false
  d.lineups = d.lineups.filter((g) => g.id !== id)
  return true
}

/** @brief 撤下角色只影响选中的场次。至少保留一名对手，库中的角色可以暂不上场。 */
export function assignRole(d: Draft, id: string, key: string, include: boolean) {
  const group = lineups(d).find((a) => a.id === id)
  if (!group || !findRole(d, key) || include === group.actors.includes(key)) return false
  if (include ? group.actors.length >= maxOnstage : group.actors.length <= 1) return false
  const list = fixCast(d).find((g) => g.id === id)!.actors
  if (include) list.push(key)
  else list.splice(list.indexOf(key), 1)
  return true
}

/** @brief 只交换本场两名相邻演员，不改动库的顺序。 */
export function swapSeats(d: Draft, id: string, key: string, delta: -1 | 1) {
  const group = lineupFor(d, id)
  const list = group?.actors
  if (!list) return false
  const at = list.indexOf(key)
  if (at < 0 || !list[at + delta]) return false
  list.splice(at, 1)
  list.splice(at + delta, 0, key)
  return true
}
