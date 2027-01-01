/** @file 交互原点单独调整。零偏移省略字段，建议位置只在点击后接受。 */
import type { Point } from '../../engine/index.ts'
import { footprintLimits, limits, type Piece } from '../project/pieces.ts'
import { button, el, input, setText } from './dom.ts'
import { numeric } from './numeric.ts'
import type { ChangePiece } from './piece-fields.ts'
import { covered, suggestCenter } from './sensor.ts'
import type { Session } from './state.ts'

/** @brief 数字输入和自动建议走相同的物件编辑历史，不改贴图、占地或坐标。 */
export function sensorPanel(s: Session, edit: ChangePiece) {
  const reset = button('center-reset'),
    suggest = button('center-fix'),
    origin = { x: 0, y: 0 }
  const update = (d: Point, group?: string) => edit({ useOffset: d.x || d.y ? d : undefined }, group)
  const fields = (['x', 'y'] as const).map((k) => {
    const box = numeric(s, 'piece-use-' + k, (n, group) => {
      const p = s.board.selected(s.page)
      return !!p && update({ ...(p.useOffset ?? origin), [k]: n }, group)
    })
    el('center-field-' + k).append(box.node)
    return (d: Point) => box.draw(d[k], footprintLimits[k])
  })
  const rank = numeric(s, 'piece-priority', (value, group) =>
    edit({ priority: value || undefined }, group),
  )
  el('prompt-rank').append(rank.node)
  const custom = input('prompt-fixed')
  custom.onchange = () => {
    if (!edit({ prompt: custom.checked ? { x: 0, y: -103 } : undefined }))
      custom.checked = !custom.checked
  }
  const hints = (['x', 'y'] as const).map((k) => {
    const box = numeric(s, 'piece-prompt-' + k, (value, group) => {
      const p = s.board.selected(s.page)
      return !!p?.prompt && edit({ prompt: { ...p.prompt, [k]: value } }, group)
    })
    el('prompt-field-' + k).append(box.node)
    return (d: Point) => box.draw(d[k], footprintLimits[k])
  })
  reset.onclick = () => update(origin)
  suggest.onclick = () => {
    const p = s.board.selected(s.page)
    if (!p || !covered(s.page.map, p, s.board)) return
    const at = suggestCenter(s.page.map, p, s.board)
    if (at) update({ x: at.x - p.x, y: at.y - p.y })
  }
  return (p: Piece) => {
    el('piece-center').hidden = p.act === 'idle' || p.sensor === 'event'
    for (const draw of fields) draw(p.useOffset ?? origin)
    reset.disabled = !p.useOffset
    el('piece-key-options').hidden = p.sensor !== 'key'
    rank.draw(p.priority ?? 0, limits.priority)
    custom.checked = !!p.prompt
    el('prompt-position').hidden = !p.prompt
    if (p.prompt) for (const draw of hints) draw(p.prompt)
    const blocked = covered(s.page.map, p, s.board)
    el('center-warn').hidden = !blocked
    const at = blocked ? suggestCenter(s.page.map, p, s.board) : undefined
    suggest.hidden = !at
    if (at) setText(suggest, s.tr('piece.suggest') + ' (' + at.x + ', ' + at.y + ')')
  }
}
