/** @file 装备和角色适配规则。预览、实际穿戴和恢复存档共用同一个计算过程。 */
import { combineGraze, type GrazeBonus } from './arena/bonuses.ts'
import type { Hero, MemberRef } from './combat.ts'

/** @brief 第二防具槽由项目设置开启。两种防具槽共用物品类型。 */
export type Slot = 'weapon' | 'armor' | 'armor2'

/** @brief 装备目录条目。count 为初始库存，wearers 可限定能穿戴的角色。 */
export interface Gear {
  /** @brief 跨版本稳定编号。启用后所有装备均须提供，不能重复。 */
  id?: string
  name: string
  hint?: string
  slot: 'weapon' | 'armor'
  wearers?: readonly MemberRef[]
  attack?: number
  defense?: number
  grazeBonus?: GrazeBonus
  count?: number
}

/** @brief 每一槽位保存目录索引，未佩戴时不保存该键。 */
export type Loadout = Partial<Record<Slot, number>>

const one = Object.freeze(['weapon', 'armor'] as const)
const two = Object.freeze(['weapon', 'armor', 'armor2'] as const)

/** @brief 可用的槽位，保持武器在前。 */
export function gearSlots(armorSlots: 1 | 2): readonly Slot[] {
  if (armorSlots !== 1 && armorSlots !== 2) throw new RangeError('防具槽数应为 1 或 2')
  return armorSlots === 1 ? one : two
}

/** @brief 校验装备属性和可使用角色，避免未知 ID 让装备无法穿戴。 */
export function checkGear(piece: Gear, party: readonly Hero[]) {
  const refs = piece.wearers
  if (
    !one.includes(piece.slot) ||
    ![piece.attack ?? 0, piece.defense ?? 0].every((v) => Number.isSafeInteger(v) && v >= 0) ||
    (refs &&
      (!Array.isArray(refs) ||
        !refs.length ||
        !refs.every((ref) =>
          typeof ref === 'string'
            ? !!ref && party.some((h) => h.id === ref)
            : Number.isSafeInteger(ref) && ref >= 0 && ref < party.length,
        )))
  )
    throw RangeError('装备属性或适用角色无效 ' + piece.name)
  combineGraze(piece.grazeBonus)
}

/** @brief 只判断槽位和佩戴者，不检查库存。 */
export function accepts(piece: Gear, slot: Slot, hero: Hero, index: number) {
  return (
    piece.slot === (slot === 'armor2' ? 'armor' : slot) &&
    (!piece.wearers || piece.wearers.some((ref) => ref === index || ref === hero.id))
  )
}

/** @brief 从队员基础值与槽位生成属性。不把先前加成当作基础数值。 */
export function outfitted(base: Hero, catalog: readonly Gear[], loadout: Readonly<Loadout>) {
  const pieces = two.flatMap((slot) => (loadout[slot] === undefined ? [] : [catalog[loadout[slot]]]))
  const stat = (key: 'attack' | 'defense') =>
    pieces.reduce((n, p) => Math.min(Number.MAX_SAFE_INTEGER, n + (p[key] ?? 0)), base[key] ?? 0)
  const bonus = combineGraze(base.grazeBonus, ...pieces.map((p) => p.grazeBonus))
  return { attack: stat('attack'), defense: stat('defense'), grazeBonus: bonus }
}
