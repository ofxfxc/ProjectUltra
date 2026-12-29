/** @file 背包的装备行和槽位对比。只在玩家确认时修改队伍。 */
import type { Game, Slot } from '../engine/index.ts'

/** @brief 由库存和队伍状态生成的一行选项。 */
export interface Entry {
  label: string
  meta: string
  hint?: string
  muted?: boolean
  accept: () => void
}

/** @brief 按目录顺序生成装备列表。显示已佩戴的防具数量，以便处理同款叠加。 */
export function gearRows(g: Game, actor: number, pick: (id: number) => void): Entry[] {
  const tr = g.i18n
  return (g.project.gear ?? []).map((piece, id) => {
    const worn = g.slots.filter((slot) => g.equipped[actor][slot] === id)
    const stat =
      piece.slot === 'armor'
        ? tr.t('bag.defense', { n: piece.defense ?? 0 })
        : tr.t('bag.attack', { n: piece.attack ?? 0 })
    const allowed = g.fits(actor, id, piece.slot)
    const choose = piece.slot === 'armor' && g.slots.includes('armor2')
    return {
      label: '◆'.repeat(worn.length) + (worn.length ? ' ' : '') + tr.resolve(piece.name),
      meta: !allowed
        ? tr.t('bag.blocked')
        : worn.length && !choose
          ? tr.t('bag.remove')
          : stat + ' ×' + g.gear[id],
      muted: !allowed || (!worn.length && !g.gear[id]),
      hint: piece.hint,
      accept: () => pick(id),
    }
  })
}

/** @brief 分别预览替换和卸下的结果。角色适配由引擎判断。 */
export function slotRows(g: Game, actor: number, id: number, pick: (slot: Slot) => void): Entry[] {
  const tr = g.i18n,
    hero = g.party[actor],
    gear = g.project.gear ?? []
  return g.slots
    .filter((s) => g.fits(actor, id, s))
    .map((slot, i) => {
      const old = g.equipped[actor][slot]
      const current = old === undefined ? tr.t('bag.emptySlot') : tr.resolve(gear[old].name)
      const take = old === id
      const preview = g.outfit(actor, slot, take ? undefined : id)!
      return {
        label: tr.t('bag.armor', { slot: i + 1 }) + '  ' + current,
        meta: tr.t(take ? 'bag.remove' : 'bag.wear'),
        muted: !take && !g.gear[id],
        hint: tr.t('bag.compare', {
          a: hero.attack,
          b: preview.attack,
          d: hero.defense ?? 0,
          e: preview.defense,
        }),
        accept: () => pick(slot),
      }
    })
}
