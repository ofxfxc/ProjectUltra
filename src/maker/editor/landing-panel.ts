/** @file 掉落预览只读取地图快照与当前条件。不会生成物件、抛事件、消耗奖励或推进随机数。 */
import { openGround, type World } from '../../engine/index.ts'
import { frame, type Ink } from '../../kit/index.ts'
import type { Piece } from '../project/pieces.ts'
import { landingAt, standardLanding, landingLimits, type Landing } from '../project/landing.ts'
import { button, el, input, setText } from './dom.ts'
import { numeric } from './numeric.ts'
import { translator } from './labels.ts'
import type { Session } from './state.ts'
import type { ChangePiece } from './piece-fields.ts'
import type { Locale } from '../project/draft.ts'

export function landingPanel(s: Session, edit: ChangePiece) {
  const section = el<HTMLDetailsElement>('landing')
  section.ontoggle = () => {
    if (s.pane === 'map' && s.board.editing && !document.body.hasAttribute('data-live')) s.refresh(false)
  }
  const patch = (data: Partial<Landing>, group?: string) => {
    const p = s.board.selected(s.draft)
    if (p) return edit({ landing: { ...(p.landing ?? standardLanding(p)), ...data } }, group)
  }
  const numbers = (['dx', 'dy', 'radius'] as const).map((key) => {
    const change = numeric(s, 'landing-' + key, (v, group) => patch({ [key]: v }, group))
    el('landing-' + key + '-label').append(change.node)
    return (value: Landing) => change.draw(value[key], landingLimits[key])
  })
  const flags = (['route', 'clear'] as const).map((key) => {
    const node = input('landing-' + key)
    node.onchange = () => patch({ [key]: node.checked })
    return (value: Landing) => {
      node.checked = value[key]
    }
  })
  const reset = button('landing-auto')
  reset.onclick = () => edit({ landing: undefined })
  return (p: Piece) => {
    section.hidden = p.act !== 'drop'
    if (section.hidden) return
    const value = p.landing ?? standardLanding(p)
    reset.disabled = !p.landing
    for (const f of numbers) f(value)
    for (const f of flags) f(value)
  }
}

export function showLanding(c: Ink, w: World, p: Piece, visible: boolean, locale: Locale) {
  if (p.act !== 'drop' || !el<HTMLDetailsElement>('landing').open) return
  const tr = translator(locale)
  const { at, search } = landingAt(w, p)
  const landing = visible ? openGround(w.room, at, search, w.npcs) : undefined
  const status = el('landing-out')
  setText(
    status,
    landing
      ? tr('landing.at') + ' · ' + Math.round(landing.x) + ', ' + Math.round(landing.y)
      : tr(visible ? 'landing.none' : 'landing.hidden'),
  )
  status.toggleAttribute('data-error', !landing)
  c.save()
  c.strokeStyle = '#ffda76'
  c.lineWidth = 2
  c.setLineDash([5, 4])
  c.beginPath()
  c.moveTo(p.x, p.y)
  c.lineTo(at.x, at.y)
  c.stroke()
  c.beginPath()
  c.arc(at.x, at.y, search.radius ?? 0, 0, Math.PI * 2)
  c.stroke()
  c.setLineDash([])
  c.fillStyle = '#ffda76'
  c.fillRect(at.x - 6, at.y - 1, 12, 2)
  c.fillRect(at.x - 1, at.y - 6, 2, 12)
  if (landing) {
    const { x, y } = landing
    c.translate(x, y)
    c.rotate(Math.PI / 4)
    frame(c, -7, -7, 14, 14, '#090b1d', '#76fff2', 2)
    c.fillStyle = '#111027'
    c.fillRect(-2, -2, 4, 4)
  }
  c.restore()
}
