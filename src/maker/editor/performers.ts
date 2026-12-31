/** @file 行动参与名单。保留暂离者供移除或还原，选中顺序不影响结算次序。 */
import { crewName, seats, seatCount } from '../project/crew/model.ts'
import type { ActSpec } from '../project/act-set.ts'
import type { Modify } from './act-inputs.ts'
import { part } from './inputs.ts'
import { el, setText } from './dom.ts'
import type { Session } from './state.ts'

export function performers(s: Session, edit: Modify<ActSpec>) {
  const panel = el('act-group')
  const labels = seats.map((_, i) => {
    const node = part('label', 'crew-check'),
      box = part('input'),
      name = part('span')
    box.type = 'checkbox'
    box.id = 'act-seat-' + i
    box.onchange = () =>
      edit((a) => {
        if (a.actor !== 'group') return
        const ids = new Set(a.group)
        if (box.checked) ids.add(i)
        else ids.delete(i)
        if (ids.size) a.group = [...ids].sort((x, y) => x - y)
      })
    node.append(box, name)
    return { node, box, name }
  })
  el('act-members').replaceChildren(...labels.map((x) => x.node))
  return (a: ActSpec) => {
    panel.hidden = a.actor !== 'group'
    if (panel.hidden) return
    for (const [i, { node, box, name }] of labels.entries()) {
      const active = i < seatCount(s.draft)
      box.checked = !!a.group?.includes(i)
      box.disabled = box.checked && a.group?.length === 1
      node.hidden = !active && !box.checked
      node.dataset.away = String(!active)
      const title = crewName(s.draft, i, s.draft.locale) || seats[i]
      setText(name, i + 1 + ' · ' + title + (!active ? ' · ' + s.tr('actBook.away') : ''))
    }
  }
}
