/** @file 时间、来源和预算提示。只在增删轨道或修改属性时重算。 */
import { eventLimit, kinds, projectileLimit } from '../../project/chart/model.ts'
import { budget } from '../../project/chart/read.ts'
import { button, el, input, setText } from '../dom.ts'
import { earliest, unreachable, lastStart, type ChartBook } from './book.ts'
import { title, type Translate } from './ui.ts'

export function status(b: ChartBook, tr: Translate) {
  const alert = el('chart-notice')
  const { row: c, chart, error } = b
  let note = ''
  if (error) {
    note = tr(`err.${error}`)
    if (error === 'dependent') note += ' · ' + b.used.map((c) => title(tr, c)).join(' / ')
  } else if (c) {
    const at = earliest(chart.cues, c)
    const fail = unreachable(chart, c)
    if (fail && c.enabled) note = tr(fail)
    else if (at + lastStart(c) >= chart.duration) note = tr('more')
  }
  setText(alert, note)
  alert.hidden = !note
  alert.classList.toggle('error', !!error)
  button('chart-undo').disabled = !b.canUndo
  button('chart-redo').disabled = !b.canRedo
  input('chart-grid').checked = b.chart.grid
  for (const key of kinds) button('chart-add-' + key).disabled = b.full
  const { shots, events } = budget(chart.cues)
  setText(el('chart-total-rows'), tr('tracks') + '  ' + chart.cues.length)
  setText(
    el('chart-budget'),
    tr('used') +
      ' ' +
      shots +
      '/' +
      projectileLimit +
      ' · ' +
      tr('actions') +
      ' ' +
      events +
      '/' +
      eventLimit,
  )
}
