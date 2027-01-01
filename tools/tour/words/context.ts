/** @file 显示的是首个定位点。相邻截图可能包含其他内容，始终显示相对帧差。 */
import { display } from '../../../src/maker/publish/credits.ts'
import { timecode } from '../report.ts'
import type { Sample, Transcript, matchScript } from './match.ts'
import type { Term } from './labels.ts'

export type Review = Transcript & { locale: string; shots: { title: string; frame: number }[] }
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export function node(tag: string, value: string) {
  const element = document.createElement(tag)
  element.textContent = value
  return element
}
export const quote = (r: Sample) => display(r.text) || JSON.stringify(r.text)

/** @brief 保持同距离时优先较早的画面。只使用有序记录中的位置拼接相对地址。 */
export function nearest(shots: Review['shots'], frame: number) {
  let best = -1,
    offset = Infinity
  for (const [i, s] of shots.entries()) {
    const dt = s.frame - frame
    if (Math.abs(dt) < Math.abs(offset)) {
      best = i
      offset = dt
    }
  }
  return best < 0 ? undefined : { n: best + 1, shot: shots[best], offset }
}

/** @brief 缩略图单击后跳到完整相册的相应画面。 */
export function context(
  r: Sample,
  review: Review,
  t: (key: Term) => string,
  result?: ReturnType<typeof matchScript>,
  missing = false,
) {
  el('detail').scrollTop = 0
  el('quote').textContent = quote(r)
  const table = el('table')
  table.replaceChildren()
  const pair = (k: Term, v: string | number) =>
    table.append(node('dt', t(k)), node('dd', display(String(v))))
  pair('step', r.step)
  pair('source', t(r.type))
  pair('language', r.language)
  pair('room', r.room || '—')
  pair('stage', r.stage || '—')
  pair('first', r.first + ' · ' + r.at)
  pair('last', r.last + ' · ' + timecode(r.last))
  pair('count', r.frames)
  pair('spot', [r.x, r.y].map((x) => Math.round(100 * x) / 100).join(', '))
  pair('size', r.size ? r.size + ' px' : '—')
  const keys = el('matches')
  keys.replaceChildren()
  if (result) {
    pair('same', missing ? t('mismatch') : t(result.kind))
    if (result.keys.length) keys.append(node('b', t('keys') + ' · ' + result.keys.length))
    for (const entry of result.keys.slice(0, 8))
      keys.append(node('code', display(entry.key)), node('p', display(entry.plain)))
    if (result.keys.length > 8) keys.append(node('p', t('more')))
  }
  const n0 = r.example
  const sample = n0 && review.shots[n0 - 1]
  const pick =
    n0 && sample
      ? { n: n0, shot: sample, offset: sample.frame - r.first }
      : nearest(review.shots, r.first)
  const link = el<HTMLAnchorElement>('image')
  link.hidden = !pick
  el('note').textContent = t(sample ? 'sameFrame' : pick ? 'hint' : 'none')
  if (!pick) return
  const { n, shot, offset } = pick
  pair('distance', (offset > 0 ? '+' : '') + offset + ' ' + t('frames'))
  link.href = 'index.html#s' + n
  const img = el<HTMLImageElement>('still')
  img.src = 'screens/' + String(n).padStart(3, '0') + '.png'
  img.alt = display(shot.title)
  el('legend').textContent =
    t(sample ? 'recorded' : 'photo') + ' · ' + timecode(shot.frame) + ' · ' + img.alt
}
