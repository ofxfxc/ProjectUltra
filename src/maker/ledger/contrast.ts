/** @file 只比较公开清单字段。旧版备注和合同位置不会出现在这两栏。 */
import { display } from '../publish/credits.ts'
import { differences, type ItemChange } from './compare.ts'
import type { Translate } from './language.ts'
import type { Material } from './model.ts'

function text(tag: string, value: string) {
  const node = document.createElement(tag)
  node.textContent = value
  return node
}

/** @brief 标题和审读表使用同一套比较规则。整份 ZIP 可能因为排版或插件变动而不同。 */
export function changeLabel(change: ItemChange | undefined, translate: Translate, detail = false) {
  if (!change) return ''
  const reason = detail ? differences(change).map(translate) : []
  return [translate(change.kind), ...reason].join(' · ')
}

/** @brief 并排陈列两份清单的实际值，跳过缺失项。在窄屏和打印时按样式表切换布局。 */
export function versions(
  box: HTMLDetailsElement,
  target: HTMLElement,
  change: ItemChange | undefined,
  t: Translate,
) {
  target.replaceChildren()
  box.hidden = true
  if (!change?.then || !change.now || change.kind === 'same') return
  const edition = (title: string, row: Material) => {
    const group = document.createElement('section')
    group.append(
      text('strong', title),
      text('p', display(row.label) || display(row.id)),
      text('p', t('creditDiff') + ' · ' + (display(row.credit) || t('empty'))),
      text('p', t('byteCount') + ' · ' + row.bytes),
      text('code', row.sha256 ?? t('noDigest')),
    )
    return group
  }
  target.append(edition(t('before'), change.then), edition(t('after'), change.now))
  box.hidden = false
}

/** @brief 旧版独有的项保留作对账参考，不能修改成现版授权。 */
export function removed(
  box: HTMLDetailsElement,
  target: HTMLElement,
  changes: ItemChange[],
  t: Translate,
) {
  const rows = changes.flatMap((c) => (c.kind === 'removed' && c.then ? [c.then] : []))
  target.replaceChildren(
    ...rows.map((m) =>
      text(
        'li',
        [t(`release.${m.kind}`), display(m.id), display(m.label), display(m.credit)]
          .filter(Boolean)
          .join(' · '),
      ),
    ),
  )
  box.hidden = !rows.length
}
