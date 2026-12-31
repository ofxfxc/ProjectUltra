/** @file 物件、战后结算与逻辑编辑共用的奖励目录。保持旧工程的三个选项顺序。 */
import type { Session } from '../state.ts'
import { options } from '../dom.ts'
import type { Gift } from '../../project/supplies/model.ts'
import { findProduct } from '../../project/supplies/refs.ts'

export function grantList(s: Session): Gift[] {
  const book = s.draft.supplies
  if (!book) return ['gold', 'tea', 'heal']
  return ['gold', ...book.items.map((p) => p.id), 'heal', ...book.gear.map((p) => p.id)]
}
export function grantLabel(s: Session, id: Gift) {
  if (id === 'gold' || id === 'heal' || (id === 'tea' && !s.draft.supplies)) return s.tr(`gift.${id}`)
  const row = findProduct(s.draft.supplies, id)
  return row?.name[s.draft.locale].trim() || id
}
export function rewardOptions(s: Session, node: HTMLSelectElement, none = false) {
  const list = grantList(s)
  options(node, none ? ['', ...list] : list, (value) =>
    value ? grantLabel(s, value as Gift) : s.tr('line.nothing'),
  )
}
