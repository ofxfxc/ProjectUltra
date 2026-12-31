/** @file 在地图、对话和角色分别校验后检查所有跨组件引用。 */
import { readBackdrop } from './backdrop.ts'
import { readMix } from './mix.ts'
import { musicChoices } from './climate.ts'
import { textLimits } from './limits.ts'
import { firstBattle, maxBattles, maxOnstage, titleLimit, type Lineup } from './lineups.ts'
import { parts, members } from './members.ts'
import { districts } from './atlas.ts'
import { readSettlement } from './settlement.ts'
import type { Draft } from './draft.ts'
import { integer, object, translated, valid, pick, menus } from './schema.ts'

/** @brief 既供导入报错，也用于删除前定位到引用这场遭遇的房间与台词。 */
export function* battleLinks(draft: Draft) {
  for (const [room, page] of districts(draft)) {
    if (page.map.hunt) yield { id: page.map.hunt, room, path: room + '.map.hunt' }
    if (page.map.talkBattle) yield { id: page.map.talkBattle, room, path: room + '.map.talkBattle' }
    for (const p of page.pieces ?? []) {
      for (const [index, row] of (p.speech ?? []).entries()) {
        const path = room + '.' + p.id + '.speech.' + index
        if (row.battle) yield { room, id: row.battle, path, piece: p.id, line: index }
        for (const [n, a] of (row.answers ?? []).entries())
          if (a.battle)
            yield {
              room,
              id: a.battle,
              path: path + '.answers.' + n,
              piece: p.id,
              line: index,
              answer: n,
            }
      }
    }
  }
}

export function readLineups(value: unknown, draft: Draft): Lineup[] | undefined {
  const cast = new Set(members(draft).map((a) => a.key))
  const names = new Set([firstBattle])
  let result: Lineup[] | undefined
  if (value !== undefined) {
    valid(Array.isArray(value) && value.length >= 1 && value.length <= maxBattles, 'lineups')
    result = value.map((v, index) => {
      const at = 'lineups.' + index
      const row = object(v, at)
      const { id, actors } = row
      valid(
        typeof id === 'string' &&
          (index === 0 ? id === firstBattle : /^battle-[1-9][0-9]{0,7}$/.test(id) && !names.has(id)),
        at + '.id',
      )
      names.add(id)
      valid(
        Array.isArray(actors) &&
          actors.length > 0 &&
          actors.length <= maxOnstage &&
          new Set(actors).size === actors.length &&
          actors.every((a) => cast.has(a)),
        at + '.actors',
      )
      const group: Lineup = { id, actors: [...actors] }
      if (row.name !== undefined) {
        const name = translated(row.name, titleLimit, at + '.name')
        valid(!Object.values(name).some((t) => t.includes('\n')), at + '.name')
        group.name = name
      }
      if (row.flavor !== undefined)
        group.flavor = translated(row.flavor, textLimits.flavor, at + '.flavor')
      if (row.song !== undefined) group.song = pick(musicChoices, row.song, at + '.song')
      if (row.mix !== undefined) group.mix = readMix(row.mix, at + '.mix', cast)
      if (row.backdrop !== undefined)
        group.backdrop = readBackdrop(row.backdrop, at + '.backdrop', draft, cast)
      if (row.darkness !== undefined) {
        valid(typeof row.darkness === 'boolean', at + '.darkness')
        group.darkness = row.darkness
      }
      if (row.tp !== undefined) group.tp = integer(row.tp, [0, 100], at + '.tp')
      if (row.conduct !== undefined) group.conduct = pick(parts, row.conduct, at + '.conduct')
      if (row.menu !== undefined) group.menu = pick(menus, row.menu, at + '.menu')
      if (row.settlement !== undefined)
        group.settlement = readSettlement(row.settlement, at + '.settlement')
      if (row.payouts !== undefined) {
        const table = object(row.payouts, at + '.payouts')
        const payouts: NonNullable<Lineup['payouts']> = {}
        for (const [id, value] of Object.entries(table)) {
          const path = at + '.payouts.' + id
          valid(cast.has(id), path)
          payouts[id] = readSettlement(value, path)
        }
        group.payouts = payouts
      }
      return group
    })
  }
  for (const link of battleLinks(draft)) valid(names.has(link.id), link.path + '.battle')
  return result
}
