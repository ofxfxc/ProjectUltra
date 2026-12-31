/** @file 头像列表直接读取当前画册。缺少绑定时保留引用，作者重绑即可恢复。 */
import { actorIndex, extraActors, seatCount } from '../../project/crew/model.ts'
import { actorName } from '../actor-name.ts'
import { speakers, type Speech } from '../../project/speech.ts'
import type { Session } from '../state.ts'
import { el, select, options } from '../dom.ts'

const common = ['smile', 'shock', 'sad', 'angry'] as const
function key(face: Speech['face'], piece: string) {
  if (!face || face === 'none') return ''
  if (face === 'self') return 'portrait/' + piece
  if (face === 'hero') return 'portrait/0'
  if (face === 'ally') return 'portrait/1'
  if (face === 'guide') return 'portrait/guide'
  if (face.startsWith('$ally')) return 'portrait/' + actorIndex(face)
  return face
}

/** @brief 预置人物使用基础表情，作者导入的头像从动作和别名中发现自有表情。 */
export function drawFaces(s: Session, row: Speech) {
  const t = s.tr
  const { art } = s.draft
  const place = select('talk-face'),
    expression = select('talk-expression')
  const badge = row.face ?? 'none'
  const slot = key(badge, s.board.id ?? '')
  const binding = art?.bindings[slot]
  const source = art?.sources.find((q) => q.id === binding?.source)
  const cast = extraActors.filter((v) => actorIndex(v) < seatCount(s.draft) || v === badge)
  const skip = new Set([
    'portrait/0',
    'portrait/1',
    'portrait/guide',
    'portrait/' + s.board.id,
    ...cast.map((v) => key(v, '')),
  ])
  const slots = Object.keys(art?.bindings ?? {}).filter(
    (q) => q.startsWith('portrait/') && q.length > 9 && !skip.has(q),
  )
  if (badge.startsWith('portrait/') && !slots.includes(badge)) slots.push(badge)
  options(place, [...speakers, ...cast, ...slots], (v, i) => {
    if (i < speakers.length) return t(`talk.${speakers[i]}`)
    if (v.startsWith('$ally')) return actorName(s, v)
    const artId = art?.bindings[v]?.source
    const name = art?.sources.find((q) => q.id === artId)?.name
    return (name ?? '⚠') + ' · ' + v.slice(9)
  })
  place.value = badge
  const missing = !binding && (badge === 'self' || badge.startsWith('portrait/'))
  el('talk-face-tip').hidden = !missing
  const moods = new Set<string>(binding ? [] : common)
  for (const name of [
    ...Object.keys(source?.asset.clips ?? {}),
    ...Object.keys(binding?.aliases ?? {}),
  ]) {
    const id = name.startsWith('face.') ? name.slice(5).replace(/\.talk$/, '') : ''
    if (/^[\w.-]{1,64}$/.test(id)) moods.add(id)
  }
  const current = row.expression ?? ''
  const stale = !!current && !moods.has(current)
  if (current) moods.add(current)
  options(expression, ['', ...moods], (v) => {
    if (!v) return t('talk.default')
    const core = common.find((c) => c === v)
    return (stale && v === current ? '⚠ ' : '') + (core ? t(`talk.mood.${core}`) : v)
  })
  expression.value = current
  expression.disabled = !slot || missing || !moods.size
}
