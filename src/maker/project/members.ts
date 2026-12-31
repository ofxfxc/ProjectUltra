/** @file 同场对手的编辑模型。首位沿用早期草稿结构，其他角色各有稳定 ID。 */
import type { Draft, Lines, Locale } from './draft.ts'
import type { BattleLook, LookPart } from '../../player/index.ts'
import type { Gate } from './phases.ts'
import type { ActSet } from './act-set.ts'
import type { Tactics } from './tactics.ts'

/** @brief 一幕剧场的可视编队上限。首位在原有剧本里，不另存一份。 */
export const capacity = 3
export const firstId = 'enemy-0'
export const parts = ['together', 'rotate', 'solo'] as const
export const entrances = ['right', 'left'] as const
export const foeFields = ['moth', 'dance', 'sing', 'taunt'] as const
export type FoeField = (typeof foeFields)[number]
export type Verse = Pick<Lines, FoeField>
/** @brief direction 指来弹从哪边入场。delay 使用毫秒，shift 表示沿 8 条发射道循环移位。 */
export type Part = { direction: (typeof entrances)[number]; delay: number; shift: number }

/** @brief 普通与弹幕站位的屏幕偏移、同台与独处的显示百分比、留白半径与换位毫秒。 */
export const defaultBlocking = {
  dx: 0,
  dy: 0,
  size: 100,
  alone: 100,
  waveX: 0,
  waveY: 0,
  waveSize: 100,
  waveAlone: 100,
  edge: 116,
  travel: 240,
}
export type Blocking = Partial<typeof defaultBlocking>
/** @brief 角色私有的选敌行、瞄准标记、行动列表和对白样式。缺失字段从全局主题逐项继承。 */
const privateParts = ['target', 'aim', 'bubble', 'list'] as const satisfies readonly LookPart[]
export type PersonalLook = Pick<BattleLook, (typeof privateParts)[number]>
export function isPersonalLook(part: LookPart): part is keyof PersonalLook {
  return privateParts.some((key) => key === part)
}

/** @brief 选招、台词、声音与弹幕起点都属于单个角色。 */
export interface Role {
  lines: Record<Locale, Verse>
  hp: number
  mercy: number
  enemyVoice: number
  spareGain?: number
  tiredAt?: number
  /** @brief 详细行动与状态。省略时仍使用两项基础行动。 */
  actSet?: ActSet
  /** @brief 按次序跨越的阶段门槛。最后一段不设门槛。 */
  gates?: Gate[]
  tactics?: Tactics
  part?: Part
  blocking?: Blocking
  localLook?: PersonalLook
}
export interface Guest extends Role {
  id: string
}

export interface Roster {
  foes?: Guest[]
  order?: string[]
  conduct?: (typeof parts)[number]
}

/** @brief 候选位置只决定排列和出手顺序，不作为角色的长期标识。 */
export function members(d: Draft): { key: string; role: Role }[] {
  const rows = [{ key: firstId, role: d }, ...(d.foes ?? []).map((role) => ({ key: role.id, role }))]
  const order = d.order
  return order ? rows.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)) : rows
}
export function findRole(d: Draft, id: string): Role | undefined {
  if (id === firstId) return d
  return d.foes?.find((a) => a.id === id)
}
export function castRules(d: Draft) {
  return members(d).flatMap(({ role }) => role.tactics?.rules ?? [])
}
export function verse(l: Verse): Verse {
  return { moth: l.moth, dance: l.dance, sing: l.sing, taunt: l.taunt }
}

/** @brief 角色的关卡文案使用各自的前缀，旧稿的首位保留原有词条。 */
export function phraseKey(key: string, field: string) {
  return key === firstId ? field : key + '-' + field
}

/** @brief 编号相邻的角色从不同侧进入。每对错两轨，长名单仍给同侧成员不同的起拍，作者可随时改回。 */
export function staging(index: number): Part {
  const pair = Math.floor(index / 2)
  return {
    direction: index % 2 ? 'left' : 'right',
    delay: (index % 6) * 175 + (Math.floor(index / 6) % 4) * 28,
    shift: (pair * 2 + Math.floor(pair / 4)) % 8,
  }
}
