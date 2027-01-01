/** @file 从每帧绘制后的状态标记恢复连续区间。只读既有记录，不干预游戏时钟。 */
import { fields, type Visible } from '../plan.ts'
import { timecode, type Walk } from '../report.ts'
import { csv } from '../../../src/maker/publish/csv.ts'
import type { Review } from '../verify/summary.ts'

export interface Interval {
  /** @brief 两端都包含。独立路线的第一幅画面为 1。 */
  from: number
  to: number
  state: Visible
}
export interface Track extends Pick<Review, 'id' | 'title' | 'status' | 'frames' | 'movie'> {
  /** @brief 之前所有路线的实测帧数，不随筛选变化。 */
  offset: number
  intervals: Interval[]
  photos: Pick<Review['shots'][number], 'frame' | 'number' | 'title'>[]
}
export interface Timeline {
  html: string
  tracks: Track[]
}

/** @brief 第 0 帧只提供初值。首帧发生变化时，初值不占时长。失败的路线只计实际画出的帧。 */
export function track(offset: number, review: Review, walk: Walk): Track {
  const { id, title, status, frames, movie, shots } = review
  if (
    !/^\d{2}$/.test(id) ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    frames !== walk.frame ||
    !Number.isSafeInteger(frames) ||
    frames < 0 ||
    walk.changes[0]?.frame !== 0
  )
    throw Error('时间轴与路线记录不一致')
  const intervals: Interval[] = []
  for (const [i, { frame, state }] of walk.changes.entries()) {
    if (!Number.isSafeInteger(frame) || frame > frames || (i > 0 && frame <= walk.changes[i - 1].frame))
      throw Error('状态帧序号不一致 · ' + id)
    const from = Math.max(1, frame)
    const to = (walk.changes[i + 1]?.frame ?? frames + 1) - 1
    if (from <= to) intervals.push({ from, to, state })
  }
  return {
    id,
    title,
    status,
    frames,
    movie,
    offset,
    intervals,
    photos: shots.map(({ frame, number, title }) => ({ frame, number, title })),
  }
}

/** @brief 完整区间表。各标记的原始文本以该路线的 walk.json 为准。 */
export function intervalTable(tracks: Track[]) {
  const rows = [
    ['route', 'status', 'title', 'from', 'to', 'frames', 'timecode', 'sequenceTimecode', ...fields],
  ]
  for (const t of tracks)
    for (const { from, to, state } of t.intervals)
      rows.push([
        t.id,
        t.status,
        t.title,
        String(from),
        String(to),
        String(to - from + 1),
        timecode(from),
        timecode(t.offset + from),
        ...fields.map((k) => state[k]),
      ])
  return csv(rows)
}
