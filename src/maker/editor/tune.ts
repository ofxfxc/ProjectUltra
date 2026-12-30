/** @file 在同一页调整各个对手与整场战斗，全部变更经过草稿校验和撤销记录。 */
import { numbers, switches, actions, defaults } from '../project/tuning.ts'
import { numeric } from './numeric.ts'
import { button, el } from './dom.ts'
import type { Session } from './state.ts'
import type { Label } from './labels.ts'

function field(id: string, title: Label, node: HTMLInputElement) {
  const row = document.createElement('label')
  const caption = document.createElement('span')
  caption.dataset.t = title
  if (node.type === 'checkbox') row.append(node, caption)
  else row.append(caption, node)
  el(id).append(row)
  return row
}

/** @brief 切换角色只影响个人字段，隐藏的固定收入和魔法花费仍保留最近的输入。 */
export function tuningPanel(s: Session) {
  const individual = (['spareGain', 'tiredAt'] as const).map((k) => {
    const input = numeric(s, 'tune-' + k, (n, g) =>
      s.edit((d) => {
        s.role(d)[k] = n
      }, g),
    )
    field('tune-foe', `tune.${k}`, input.node)
    return () => input.draw(s.role()[k] ?? (k === 'spareGain' ? 0 : 50), [0, 100])
  })
  const shared = numbers.map((k) => {
    const control = numeric(s, 'tune-' + k, (n, g) =>
      s.edit((d) => {
        ;(d.tuning ??= {})[k] = n
      }, g),
    )
    field('tune-shared', `tune.${k}`, control.node)
    return () => {
      const tuning = s.draft.tuning
      control.draw(tuning?.[k] ?? defaults(tuning?.darkness)[k], [0, 100])
      control.node.disabled = (k === 'cost' && !tuning?.pacify) || (k === 'attackTP' && !tuning?.fixed)
    }
  })
  const flags = switches.map((k) => {
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.id = 'tune-' + k
    box.onchange = () =>
      s.edit((d) => {
        ;(d.tuning ??= {})[k] = box.checked
      })
    field('tune-switches', `tune.${k}`, box)
    return () => {
      box.checked = s.draft.tuning?.[k] ?? defaults()[k]
    }
  })
  const ranks = actions.map((k) => {
    const input = numeric(s, 'rank-' + k, (n, g) =>
      s.edit((d) => {
        const tuning = (d.tuning ??= {})
        const ranks = (tuning.ranks ??= {})
        ranks[k] = n
      }, g),
    )
    field(
      'tune-order',
      k === 'pacify' ? 'tune.soothe' : k === 'defend' ? 'tune.defend' : `seal.${k}`,
      input.node,
    )
    return () => input.draw(s.draft.tuning?.ranks?.[k] ?? 0, [0, 6])
  })
  button('tune-reset').onclick = () =>
    s.edit((d) => {
      delete d.tuning
    })
  const fields = [...individual, ...shared, ...flags, ...ranks]
  return () => {
    for (const draw of fields) draw()
    button('tune-reset').disabled = !s.draft.tuning
  }
}
