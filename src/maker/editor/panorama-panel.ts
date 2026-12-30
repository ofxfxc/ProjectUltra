/** @file 绑定布景的视差、自动漂移和循环。挂到人物或换成交互物时保留数值。 */
import { freeLayer, freshScroll, scrollKeys, scrollLimits } from '../project/lens/panorama.ts'
import type { Piece } from '../project/pieces.ts'
import type { Session } from './state.ts'
import { el, input, setText } from './dom.ts'
import { numeric } from './numeric.ts'
import type { ChangePiece } from './piece-fields.ts'

export function panoramaPanel(s: Session, edit: ChangePiece) {
  const enabled = input('piece-pan')
  enabled.onchange = () => edit({ scroll: enabled.checked ? freshScroll() : undefined })
  const controls = scrollKeys.map((k) => {
    const input = numeric(s, 'pan-' + k, (v, group) => {
      const current = s.board.selected(s.page)?.scroll
      if (!current) return false
      return edit({ scroll: { ...current, [k]: v } }, group)
    })
    const label = document.createElement('label')
    const name = document.createElement('span')
    label.append(name, input.node)
    return { k, label, name, input }
  })
  const settings = el('piece-pan-fields')
  settings.replaceChildren(...controls.map((c) => c.label))
  return (p: Piece) => {
    const available = freeLayer(p)
    enabled.checked = !!p.scroll
    enabled.disabled = !available && !p.scroll
    settings.hidden = !p.scroll
    const note = el('piece-pan-hint')
    setText(
      note,
      s.tr(!available ? 'piece.panDisabled' : !s.page.lens ? 'piece.panRoom' : 'piece.panHint'),
    )
    if (!p.scroll) return
    for (const { k, name, input } of controls) {
      setText(name, s.tr(`pan.${k}`))
      input.draw(p.scroll[k], scrollLimits[k])
    }
  }
}
