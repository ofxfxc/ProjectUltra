/** @file 名称、匹配方式、计时与概率。局部数值修改保留光标与中文输入法组合状态。 */
import { comparisons, limits } from '../../project/logic/model.ts'
import { el, options, select, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import { Controls, numberControl, part } from './controls.ts'
import type { RuleBook } from './book.ts'
import type { Refresh } from './rows.ts'

export function settings(s: Session, b: RuleBook, ui: Refresh) {
  const { tr } = s
  const r = b.rule
  const meta = el('logic-meta'),
    time = el('logic-time')
  meta.replaceChildren()
  time.replaceChildren()
  if (!r) return
  const head = new Controls(meta, 'logic', () => b.split())
  const title = part('input')
  title.type = 'text'
  title.maxLength = limits.title
  title.autocomplete = 'off'
  title.value = r.title
  title.placeholder = tr('logic.untitled') + ' ' + (b.index + 1)
  title.oninput = () => {
    b.edit((row) => (row.title = title.value.slice(0, limits.title)), 'name')
    ui.preview()
  }
  title.onblur = () => b.split()
  head.add('name', tr('logic.name'), title, 'logic-ref')
  head.tick('enabled', tr('logic.enabled'), r.enabled, (v) => {
    b.edit((row) => (row.enabled = v))
    ui.preview()
  })
  head.tick('once', tr('logic.once'), r.once, (v) => {
    b.edit((row) => (row.once = v))
    ui.preview()
  })
  const match = select('logic-match')
  options(match, comparisons, (_, i) => tr(`logic.${comparisons[i]}`))
  match.value = r.match
  match.onchange = () => {
    b.edit((row) => (row.match = comparisons[match.selectedIndex]))
    ui.preview()
  }
  const clock = head.child(time)
  for (const k of ['rise', 'fall', 'period', 'chance'] as const) {
    const node = part('input')
    clock.add(k, tr(`logic.${k}`), node)
    const shortest = k === 'period' ? limits.period : 0
    const pulse = r.actions.some((a) => a.phase === 'pulse')
    numberControl(
      node,
      r[k],
      [pulse ? shortest : 0, k === 'chance' ? 100 : limits.ms],
      (v) => {
        b.edit((row) => (row[k] = v), k)
        ui.preview()
      },
      () => b.split(),
      (n) => !n || n >= shortest,
    )
    if (k === 'period' && pulse) node.required = true
  }
}

/** @brief 即使折叠也显示实际生效的定时设置。 */
export function times(b: RuleBook) {
  const r = b.rule
  if (!r) return
  setText(
    el('logic-when'),
    [
      '↑ ' + r.rise + ' ms',
      '↓ ' + r.fall + ' ms',
      ...(r.period ? ['↻ ' + r.period + ' ms'] : []),
      r.chance + '%',
    ].join('   ·   '),
  )
}
