/** @file 锚点由稳定编号选择，移动和打字使用同一条历史。 */
import { scenery } from '../project/atlas.ts'
import type { Session } from './state.ts'
import { actorName } from './actor-name.ts'
import { extraActors, seatCount } from '../project/crew/model.ts'
import { anchors, defaultPin, pinLimits, type Pin } from '../project/pin.ts'
import type { Piece } from '../project/pieces.ts'
import type { ChangePiece } from './piece-fields.ts'
import { el, input, select } from './dom.ts'
import { roomOptions } from './room-options.ts'
import { numeric } from './numeric.ts'

/** @brief 通用角色可以跨房跟随。房间内的物件编号只在该房间有效。 */
export function pinPanel(s: Session, edit: ChangePiece) {
  const host = select('pin-to')
  const current = () => s.board.selected(s.page)?.pin
  function patch(values: Partial<Pin>, group?: string) {
    const p = current()
    return !!p && edit({ pin: { ...p, ...values } }, group)
  }
  const flags = (['behind', 'turn', 'across'] as const).map((k) => {
    const node = input('pin-' + k)
    node.onchange = () => patch({ [k]: node.checked })
    return (p: Pin) => {
      node.checked = p[k]
    }
  })
  const fields = (Object.keys(pinLimits) as (keyof typeof pinLimits)[]).map((k) => {
    const n = numeric(s, 'pin-' + k, (v, g) => patch({ [k]: v }, g))
    el('pin-field-' + k).append(n.node)
    return (p: Pin) => n.draw(p[k], pinLimits[k])
  })
  host.onchange = () => {
    const to = host.value,
      pin = current()
    if (!to) {
      edit({ pin: undefined })
      return
    }
    edit({
      solid: false,
      pin: { ...(pin ?? defaultPin(to)), to, across: !!pin?.across && !to.startsWith('prop-') },
    })
  }
  return (p: Piece) => {
    el('piece-place').hidden = el('body-check').hidden = !!p.pin
    if (p.pin) el('body-controls').hidden = true
    el('piece-pin').hidden = p.act !== 'idle'
    if (p.act !== 'idle') return
    const others = s.page.pieces ?? []
    const lang = s.draft.locale
    const entries: [string, string][] = [
      ['', s.tr('pin.fixed')],
      ...anchors
        .filter((a) => a !== 'ally' || seatCount(s.draft) > 1)
        .map((a): [string, string] => [a, a === 'ally' ? actorName(s, '$ally1') : s.tr(`pin.${a}`)]),
      ...extraActors
        .slice(0, Math.max(0, seatCount(s.draft) - 2))
        .map((v): [string, string] => [v, actorName(s, v)]),
    ]
    for (const [i, q] of others.entries()) {
      if (q === p || q.pin) continue
      entries.push([q.id, i + 1 + ' · ' + (q.label?.[lang] || s.tr(`act.${q.act}`))])
    }
    if (p.pin && !entries.some(([to]) => p.pin?.to === to)) entries.push([p.pin.to, '× ' + p.pin.to])
    roomOptions(host, entries, p.pin?.to ?? '')
    host.disabled = scenery(s.draft).some((q) => q.pin?.to === p.id || q.route?.anchor === p.id)
    el('pin-used').hidden = !host.disabled
    el('pin-fields').hidden = !p.pin
    if (!p.pin) return
    input('pin-across').disabled = p.pin.to.startsWith('prop-')
    for (const draw of [...fields, ...flags]) draw(p.pin)
  }
}
