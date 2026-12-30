/** @file 每扇门各自选择目的地、落点与门锁。链接按编号保存，列表的顺序只供作者查看。 */
import { district, nameOfRoom } from '../project/atlas.ts'
import { numeric } from './numeric.ts'
import { strideRange, cuts, facings, type Route } from '../project/route.ts'
import { patchKeys, type PatchKey } from '../project/ground.ts'
import type { Piece } from '../project/pieces.ts'
import type { Session } from './state.ts'
import type { ChangePiece } from './piece-fields.ts'
import { roomNames } from './room-panel.ts'
import { roomOptions } from './room-options.ts'
import { button, el, select, setText } from './dom.ts'

function label(s: Session, key: PatchKey) {
  return key === 'safe' || key === 'quiet' || key === 'done' ? s.tr(`spawn.${key}`) : s.channel(key)
}

/** @brief 目的地更改后只清空原房间的物件引用，保留转场、朝向与通行条件。 */
export function doorPanel(s: Session, edit: ChangePiece) {
  const route = () => s.board.selected(s.page)?.route
  const to = select('door-to'),
    point = select('door-anchor'),
    facing = select('door-facing'),
    effect = select('door-effect')
  const require = select('door-require'),
    unless = select('door-unless')
  const jump = button('door-open')
  const stride = numeric(s, 'door-stride', (v, group) => {
    const r = route()
    if (r) return edit({ route: { ...r, stride: v || undefined } }, group)
  })
  el('door-gap').append(stride.node)
  function patch(data: Partial<Route>) {
    const r = route()
    if (r) edit({ route: { ...r, ...data } })
  }
  to.onchange = () => {
    if (!to.value) {
      edit({ route: undefined })
      return
    }
    edit({ route: { effect: 'iris', facing: 'down', ...route(), to: to.value, anchor: undefined } })
  }
  point.onchange = () => patch({ anchor: point.value || undefined })
  facing.onchange = () => patch({ facing: facing.value as Route['facing'] })
  effect.onchange = () => patch({ effect: effect.value as Route['effect'] })
  require.onchange = () => patch({ require: require.value ? (require.value as PatchKey) : undefined })
  unless.onchange = () => patch({ unless: unless.value === 'true' })
  jump.onclick = () => {
    const r = route()
    if (!r) return
    s.focusRoom(r.to, r.anchor ?? '')
  }

  return (p: Piece) => {
    el('piece-door').hidden = p.act !== 'door'
    if (p.act !== 'door') return
    const r = p.route
    roomOptions(to, [['', s.tr('door.off')], ...roomNames(s)], r?.to ?? '')
    jump.disabled = !r
    el('door-options').hidden = !r
    setText(el('door-note'), s.tr(r ? 'door.signal' : 'door.noRoute'))
    if (!r) return
    stride.draw(r.stride ?? 0, strideRange)
    el('door-gap').hidden = !r.anchor
    const page = district(s.draft, r.to)
    const points: [string, string][] = (page?.pieces ?? [])
      .filter((obj) => !obj.pin)
      .map((obj, i) => [
        obj.id,
        (page?.pieces?.indexOf(obj) ?? i) +
          1 +
          ' · ' +
          (obj.label?.[s.draft.locale].trim() ||
            (obj.act === 'door' && obj.route
              ? '→ ' + nameOfRoom(s.draft, obj.route.to)
              : s.tr(`act.${obj.act}`))),
      ])
    roomOptions(point, [['', s.tr('door.spawn')], ...points], r.anchor ?? '')
    roomOptions(
      facing,
      facings.map((v) => [v, s.tr(`door.${v}`)]),
      r.facing,
    )
    roomOptions(
      effect,
      cuts.map((v) => [v, s.tr(`door.${v}`)]),
      r.effect,
    )
    roomOptions(
      require,
      [['', s.tr('door.free')], ...patchKeys.map((v): [string, string] => [v, label(s, v)])],
      r.require ?? '',
    )
    unless.disabled = !r.require
    unless.value = String(!!r.unless)
  }
}
