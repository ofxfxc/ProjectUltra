/** @file 有跨场景差异的物品在背包、寄存和店铺使用同一行说明。 */
import { fieldHealing, type I18n, type Item } from '../engine/index.ts'
/** @brief 自写说明保留优先级。无需为每份物品重复撰写两种回复量。 */
export function fieldHint(tr: I18n, item: Readonly<Item>) {
  if (item.kind === 'material') return item.hint || '@storage.material'
  if (item.fieldHeal === undefined || item.fieldHeal === item.heal) return item.hint
  const values = { field: fieldHealing(item), battle: item.heal }
  const split = tr.t('bag.splitHeal', values)
  return item.hint ? split + ' · ' + tr.resolve(item.hint) : split
}
