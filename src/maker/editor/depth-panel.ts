/** @file 图层、遮挡和排序偏移不修改角色或物件的地图坐标。 */
import { paintRange, planes, type Piece } from '../project/pieces.ts'
import { frontWall, hingeKeys, liftLimits, panelLimits, type Fold } from '../project/lens/mount.ts'
import { el, input, select, options } from './dom.ts'
import { panoramaPanel } from './panorama-panel.ts'
import { numeric } from './numeric.ts'
import type { ChangePiece } from './piece-fields.ts'
import type { Session } from './state.ts'

export function depthPanel(s: Session, edit: ChangePiece) {
  const scroll = panoramaPanel(s, edit)
  const plane = select('piece-plane'),
    dim = select('piece-dim')
  const offset = numeric(s, 'piece-offset', (n, key) => edit({ offset: n || undefined }, key))
  const opacity = numeric(s, 'piece-opacity', (n, key) =>
    edit({ opacity: n === 100 ? undefined : n }, key),
  )
  el('piece-offset-field').append(offset.node)
  el('piece-opacity-field').append(opacity.node)
  plane.onchange = () =>
    edit({ plane: plane.value === 'feet' ? undefined : (plane.value as Piece['plane']) })
  dim.onchange = () => edit({ dim: dim.value === 'autoDim' ? undefined : dim.value === 'dimYes' })
  const lift = numeric(s, 'piece-lift', (n, key) => edit({ lift: n || undefined }, key))
  el('piece-lift-field').append(lift.node)
  const enabled = input('piece-fold')
  let current: Fold | undefined
  enabled.onchange = () => edit({ fold: enabled.checked ? frontWall() : undefined })
  const controls = hingeKeys.map((k) => {
    const id = 'hinge-' + k
    const field = numeric(s, id, (n, key) =>
      current ? edit({ fold: { ...current, [k]: n } }, key) : false,
    )
    el(id + '-field').append(field.node)
    return { k, field }
  })
  const dimming = ['autoDim', 'dimYes', 'dimNo'] as const
  let locale = ''
  return (p: Piece) => {
    if (locale !== s.draft.locale) {
      locale = s.draft.locale
      options(plane, planes, (_, i) => s.tr(`piece.${planes[i]}`))
      options(dim, dimming, (_, i) => s.tr(`piece.${dimming[i]}`))
    }
    plane.value = p.plane ?? 'feet'
    dim.value = p.dim === undefined ? 'autoDim' : p.dim ? 'dimYes' : 'dimNo'
    lift.draw(p.lift ?? 0, liftLimits)
    scroll(p)
    current = p.fold
    enabled.checked = !!current
    el('piece-hinge').hidden = !current
    if (current) for (const { k, field } of controls) field.draw(current[k], panelLimits[k])
    opacity.draw(p.opacity ?? 100, paintRange.opacity)
    offset.draw(p.offset ?? 0, paintRange.offset)
  }
}
