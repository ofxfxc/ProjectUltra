/** @file 跟拍选项引用场景对象的稳定编号。改名和排序都不改变镜头目标。 */
import { seatCount } from '../../project/crew/model.ts'
import { lensLimits } from '../../project/lens/model.ts'
import { freshTrack, losses, trackingRanges, type TrackSettings } from '../../project/lens/track.ts'
import { actors } from '../../project/logic/references.ts'
import { actorName } from '../actor-name.ts'
import { button, el, input, options, select } from '../dom.ts'
import { roomOptions } from '../room-options.ts'
import type { Session } from '../state.ts'
import type { LensBook } from './book.ts'
import { numberField } from './numeric.ts'

/** @brief 仅为修改过的机位存储跟拍对象。权重与取景页的跟随滑杆同步。 */
export function tracking(s: Session, b: LensBook, refresh: () => void) {
  const actor = select('shot-actor'),
    lost = select('shot-lost')
  const reset = button('shot-recenter'),
    notice = el('shot-missing')
  const labels = actors(s.page, false, seatCount(s.draft)).map((id): [string, string] => [
    id,
    actorName(s, id),
  ])
  labels.splice(1, 0, ['$party', s.tr('lens.party')])
  const config = () => b.shot.track ?? freshTrack()
  const change = (v: Partial<TrackSettings>, group?: string) => {
    const follow = v.actor && !b.shot.follow ? 100 : b.shot.follow
    b.patch({ track: { ...config(), ...v }, follow }, group)
    refresh()
  }
  actor.onchange = () => change({ actor: actor.value })
  options(lost, losses, (_, i) => s.tr(`lens.lost.${losses[i]}`))
  lost.onchange = () => change({ lost: lost.value as TrackSettings['lost'] })
  reset.onclick = () => {
    b.patch({ track: undefined })
    refresh()
  }
  const weight = numberField(input('shot-weight'), b, (follow, id) => {
    b.patch({ follow }, id)
    refresh()
  })
  const limits = (Object.keys(trackingRanges) as (keyof typeof trackingRanges)[]).map((key) => {
    const f = numberField(input('shot-' + key), b, (v, id) => change({ [key]: v }, id))
    return (t: TrackSettings) => f.show(t[key], trackingRanges[key])
  })
  return () => {
    const t = config()
    const rows = labels.slice()
    const found = rows.some(([id]) => id === t.actor)
    if (!found) rows.push([t.actor, '× ' + t.actor])
    roomOptions(actor, rows, t.actor)
    notice.hidden = found
    lost.value = t.lost
    weight.show(b.shot.follow, lensLimits.follow)
    reset.disabled = !b.shot.track
    for (const show of limits) show(t)
  }
}
