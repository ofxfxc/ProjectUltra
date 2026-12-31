/** @file 队伍是一张固定槽位表和可共用的魔法、状态词典。成员数量只改变出场范围，不删除暂离角色。 */
import type { StatusSpec } from '../act-set.ts'
import type { Locale, Translation } from '../schema.ts'
import type { Draft } from '../draft.ts'

export const seats = ['lan', 'ember', 'crew-3', 'crew-4', 'crew-5', 'crew-6'] as const
export const memberLimits = {
  hp: [1, 99999],
  attack: [0, 9999],
  defense: [0, 999],
  reach: [-100, 200],
  tp: [-100, 200],
  time: [-100, 200],
} as const
export const maxSpells = 24
export const schools = ['enemy', 'party', 'pacify'] as const
/** @brief 名字、说明由字典提供。apply 和 dispel 指向整支队伍共用的状态编号。 */
export interface Spell {
  id: number
  name: Translation
  hint?: Translation
  cost: number
  side: (typeof schools)[number]
  all?: true
  damage?: number
  heal?: number
  mercy?: number
  fatigue?: number
  apply?: number
  dispel?: number
  freeze?: true
  cleanse?: true
}
/** @brief 前两席读取原剧本的 hero 与 friend 词条。support 保留随战斗设置变化的基础治疗和安抚。 */
export interface CrewMember {
  name?: Translation
  hp: number
  attack: number
  defense: number
  support?: true
  spells: number[]
  /** @brief 擦弹范围、TP 与缩时的百分数增量。正负可叠加，最后按引擎上限结算。 */
  reach?: number
  tp?: number
  time?: number
}
/** @brief count 指出场人数。减少人数保留未出场成员的图集、数值与魔法，恢复人数即可找回。 */
export interface Crew {
  count: number
  members: CrewMember[]
  spells: Spell[]
  statuses: StatusSpec[]
}

/** @brief 首两位与已有作品相同，新成员拥有独立的立绘槽、名字和技能列表。 */
export function newMember(i: number): CrewMember {
  if (i === 0) return { hp: 82, attack: 23, defense: 0, spells: [] }
  if (i === 1) return { hp: 70, attack: 21, defense: 0, spells: [], support: true }
  const n = i + 1
  return {
    hp: 76,
    attack: 20,
    defense: 0,
    spells: [],
    name: { 'zh-CN': '旅人' + n, en: 'Guest ' + n, ja: '旅人' + n },
  }
}

export function newCrew(): Crew {
  return { count: 2, members: [newMember(0), newMember(1)], spells: [], statuses: [] }
}

export function seatCount(d: Pick<Draft, 'crew'>) {
  return d.crew?.count ?? 2
}
export function crewName(d: Pick<Draft, 'lines' | 'crew'>, index: number, tag: Locale) {
  if (index <= 1) return d.lines[tag][index === 0 ? 'hero' : 'friend']
  return d.crew?.members[index]?.name?.[tag] ?? ''
}
/** @brief 战斗和走路图集使用固定字符串编号，地图的跟随目标使用队伍位置。 */
export function actorForSeat(i: number) {
  return i === 0 ? '$hero' : '$ally' + i
}
const positions = seats.map((_, i) => actorForSeat(i))
export const actorIndex = (id: string) => positions.indexOf(id)
/** @brief 首两位保留旧稿中的别名，后续席位共用房间事件的标识。 */
export const extraActors = positions.slice(2) as readonly `$ally${number}`[]
