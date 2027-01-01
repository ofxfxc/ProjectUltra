/** @file 物件编辑器中的占地。虚线只表示尺寸参考，无阻挡效果。 */
import { footprintLimits, footprint, type Piece } from '../project/pieces.ts'
import { numeric } from './numeric.ts'
import { el, input } from './dom.ts'
import type { ChangePiece } from './piece-fields.ts'
import type { Session } from './state.ts'

/** @brief 从当前默认占地开始微调，取消勾选后重新跟随图标。 */
export function bodyPanel(s: Session, edit: ChangePiece) {
  const check = input('body-on')
  const current = () => s.board.selected(s.page)
  check.onchange = () => {
    const p = current()
    if (!p || !edit({ body: check.checked ? footprint(p) : undefined })) check.checked = !check.checked
  }
  const fields = (['x', 'y', 'w', 'h'] as const).map((k) => {
    const box = numeric(s, 'body-' + k, (v, group) => {
      const p = current()
      return !!p?.body && edit({ body: { ...p.body, [k]: v } }, group)
    })
    el('body-field-' + k).append(box.node)
    return (b: NonNullable<Piece['body']>) => box.draw(b[k], footprintLimits[k])
  })
  return (p: Piece) => {
    const b = p.body
    check.checked = !!b
    el('body-controls').hidden = !b
    if (!b) return
    for (const draw of fields) draw(b)
    const { x, y } = p.useOffset ?? { x: 0, y: 0 }
    const gap = Math.min(7 - b.x + x, 7 + b.x + b.w - x, 3 - b.y + y, 3 + b.y + b.h - y)
    el('body-warn').hidden = p.act === 'idle' || p.sensor === 'event' || !p.solid || gap <= p.reach
  }
}
