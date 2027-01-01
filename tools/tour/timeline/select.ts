/** @file 同一标记可勾选多个值，跨标记取交集。连续时段不会跨路线合并。 */
import { csv } from '../../../src/maker/publish/csv.ts'
import { timecode } from '../report.ts'
import { fields, type Visible } from '../plan.ts'
import type { Track } from './trace.ts'

export type Field = keyof Visible
export type Filters = Partial<Record<Field, ReadonlySet<string>>>
export interface Period {
  track: Track
  value: string
  from: number
  to: number
}

/** @brief 分组计数只受其他列约束，方便继续勾选同一列。结果区间与总帧数满足所有条件。 */
export function select(tracks: readonly Track[], field: Field, filters: Filters) {
  const limits = fields.filter((k) => k !== field && filters[k]?.size)
  const values = new Map<string, number>()
  const periods: Period[] = []
  const chosen = filters[field]
  let total = 0
  for (const track of tracks) {
    for (const { state, from, to } of track.intervals) {
      if (limits.some((k) => !filters[k]!.has(state[k]))) continue
      const value = state[field],
        frames = to - from + 1
      values.set(value, (values.get(value) ?? 0) + frames)
      if (chosen?.size && !chosen.has(value)) continue
      total += frames
      const last = periods.at(-1)
      if (last && last.track === track && last.value === value && last.to + 1 === from) last.to = to
      else periods.push({ track, value, from, to })
    }
  }
  for (const value of chosen ?? []) if (!values.has(value)) values.set(value, 0)
  return { total, values, periods }
}

/** @brief 导出全部命中区间。保留筛选列、原路线时间码、按整组顺序计算的时间码和玩家摘要。 */
export function selectedTable(html: string, field: Field, filters: Filters, periods: readonly Period[]) {
  const conditions = JSON.stringify(
    Object.fromEntries(fields.filter((k) => filters[k]?.size).map((k) => [k, Array.from(filters[k]!)])),
  )
  return csv([
    [
      'route',
      'status',
      'title',
      'field',
      'value',
      'from',
      'to',
      'frames',
      'timecode',
      'sequenceTimecode',
      'match',
      'playerSHA256',
    ],
    ...periods.map(({ track, value, from, to }) => [
      track.id,
      track.status,
      track.title,
      field,
      value,
      String(from),
      String(to),
      String(to - from + 1),
      timecode(from),
      timecode(track.offset + from),
      conditions,
      html,
    ]),
  ])
}
