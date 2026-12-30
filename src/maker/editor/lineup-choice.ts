/** @file 场次选择器。地图与台词使用相同次序，显示名字，保存编号。 */
import { battleTitle, firstBattle, lineups } from '../project/lineups.ts'
import { options } from './dom.ts'
import type { Draft } from '../project/draft.ts'

export function battlePicker(field: HTMLSelectElement, d: Draft, id = firstBattle) {
  const groups = lineups(d)
  const entries = groups.map((g, i) => [g.id, i + 1 + ' · ' + battleTitle(d, g.id)])
  const key = JSON.stringify(entries)
  if (field.dataset.list !== key) {
    options(
      field,
      entries.map((row) => row[0]),
      (_, i) => entries[i][1],
    )
    field.dataset.list = key
  }
  field.value = id
  field.title = field.selectedOptions[0]?.text ?? ''
}
