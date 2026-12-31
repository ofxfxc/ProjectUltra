/** @file 地图条件和取景器中的对象名称。始终保留原列表序号以区分重名对象。 */
import { actorIndex, crewName } from '../project/crew/model.ts'
import type { Session } from './state.ts'

export function actorName(s: Session, id: string, page = s.page) {
  if (id === '$hero') return s.tr('pin.leader')
  const seat = actorIndex(id)
  if (seat > 0) {
    if (!s.draft.crew && seat === 1) return s.tr('pin.ally')
    return seat + 1 + ' · ' + (crewName(s.draft, seat, s.draft.locale) || id)
  }
  if (id === 'guide' || id === 'stray') return s.tr(`pin.${id}`)
  const pieces = page.pieces ?? []
  const index = pieces.findIndex((p) => p.id === id || p.id + '-prize' === id)
  const p = pieces[index]
  if (!p) return '× ' + id
  const name = p.label?.[s.draft.locale]?.trim() || s.tr(`act.${p.act}`)
  return index + 1 + ' · ' + name + (id === p.id ? '' : ' / ' + s.tr('trace.drop'))
}
