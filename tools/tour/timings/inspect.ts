/** @file 逐帧查看、峰值定位和同一路线的两次测量对照。 */
import { frames, type Trace } from './trace.ts'
import { cadenceStats, isCadence } from './cadence.ts'
import { summarize, valid } from './stats.ts'
export const groups = ['chapter', 'room', 'stage', 'state', 'input', 'step'] as const
export type Group = (typeof groups)[number]
export const sorts = ['p95Us', 'maxUs', 'over', 'count'] as const
export type Sort = (typeof sorts)[number]

/** @brief 滑动或跳帧时按最后一个已开始的区段取值。 */
function segment<T extends { from: number }>(items: T[], frame: number) {
  let start = 0,
    end = items.length
  while (start + 1 < end) {
    const pivot = Math.floor((start + end) / 2)
    if (items[pivot].from <= frame) start = pivot
    else end = pivot
  }
  return items[start]
}
/** @brief 最近的实拍图可能在该帧之前或之后。距离相同选较早的一张。 */
export function inspect(
  data: Trace,
  frame: number,
): {
  frame: number
  cost: number
  mark: Trace['marks'][number]
  scene: Trace['scenes'][number]
  shot: Trace['shots'][number] | undefined
} {
  if (!Number.isInteger(frame) || frame < 1 || frame > data.sampleUs.length) throw Error('frame')
  let shot: Trace['shots'][number] | undefined
  for (const s of data.shots)
    if (!shot || Math.abs(s.frame - frame) < Math.abs(shot.frame - frame)) shot = s
  return {
    frame,
    cost: data.sampleUs[frame - 1],
    mark: segment(data.marks, frame),
    scene: segment(data.scenes, frame),
    shot,
  }
}
/** @brief 同名章节按序号区分，其余相同标签合并，按全体帧直接算分位数。 */
export function compareGroups(data: Trace, by: Group, sort: Sort, baseline?: readonly number[]) {
  const groups = new Map<string, { costs: number[]; old: number[]; peak: number }>()
  for (const { frame, cost, mark: m, scene: s } of frames(data)) {
    const name =
      by === 'chapter'
        ? m.section + ' · ' + (m.chapter || '—')
        : by === 'step'
          ? '#' + m.step + ' · ' + m.keys
          : by === 'input'
            ? m.keys
            : s[by]
    let row = groups.get(name)
    if (!row) groups.set(name, (row = { costs: [], old: [], peak: frame }))
    row.costs.push(cost)
    if (baseline) row.old.push(baseline[frame - 1])
    if (cost > data.sampleUs[row.peak - 1]) row.peak = frame
  }
  return Array.from(groups, ([name, { peak, costs, old }]) => ({
    name,
    peak,
    ...summarize(costs)!,
    baseline: summarize(old),
  })).sort((a, b) => b[sort] - a[sort] || a.peak - b.peak)
}
/** @brief 每一列保存其区间内的最大值和对应的真实帧号，避免缩图漏掉单帧峰值。 */
export function peaks(costs: readonly number[], width: number) {
  const bars = Math.min(costs.length, Math.max(1, Math.floor(width)))
  const points: { frame: number; cost: number }[] = []
  for (let i = 0; i < bars; i++) {
    let id = Math.floor((i * costs.length) / bars)
    const end = Math.floor(((i + 1) * costs.length) / bars)
    for (let k = id + 1; k < end; k++) if (costs[k] > costs[id]) id = k
    points.push({ frame: id + 1, cost: costs[id] })
  }
  return points
}
/** @brief 只接纳同一采样格式、相同路径的完整记录。重新统计数字，不读取对方的资源路径或 HTML。 */
export function comparison(data: Trace, raw: unknown) {
  if (!raw || typeof raw !== 'object' || data.error || !data.summary) throw Error('trace')
  const b = raw as Partial<Trace>
  if (
    b.format !== data.format ||
    b.trace !== data.trace ||
    b.error !== undefined ||
    !valid(b.sampleUs, data.sampleUs.length) ||
    typeof b.html !== 'string' ||
    !/^[a-f0-9]{64}$/.test(b.html) ||
    (b.browser !== undefined && (typeof b.browser !== 'string' || b.browser.length > 100))
  )
    throw Error('trace')
  const starts = data.cadence?.boundaries
  if (
    starts
      ? !isCadence(b.cadence, b.sampleUs.length) ||
        starts.length !== b.cadence.boundaries.length ||
        starts.some((n, i) => n !== b.cadence!.boundaries[i])
      : b.cadence !== undefined
  )
    throw Error('trace')
  return {
    sampleUs: b.sampleUs,
    summary: summarize(b.sampleUs)!,
    html: b.html,
    browser: b.browser,
    ...(b.cadence && { intervals: cadenceStats(b.cadence) }),
  }
}
export type Baseline = ReturnType<typeof comparison>
