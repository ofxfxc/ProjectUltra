/** @file 分开查看同批次与跨批次的浏览器帧间隔，避免把自动化输入开销归给游戏。 */
import { summarize, valid } from './stats.ts'

/** @brief gapUs[n−1] 是到达第 n 帧的 rAF 间隔。首帧无前驱，以 0 占位。 */
export interface Cadence {
  gapUs: number[]
  /** @brief 每批浏览器操作的起始帧，从 1 开始。一个批次最多 90 帧。 */
  boundaries: number[]
}

/** @brief 检验帧对齐关系。空路线不应有边界，非空路线首个边界固定为 1。 */
export function isCadence(value: unknown, size: number): value is Cadence {
  if (typeof value !== 'object' || !value) return false
  const { gapUs, boundaries } = value as Partial<Cadence>
  if (!valid(gapUs, size) || !Array.isArray(boundaries) || boundaries.length > size) return false
  if (!size) return true
  if (gapUs[0] !== 0 || boundaries[0] !== 1) return false
  let last = 0
  for (const first of boundaries) {
    if (!Number.isInteger(first) || first <= last || first > size || first - last > 90) return false
    last = first
  }
  return size - last < 90
}

/** @brief 每个间隔算一次。间隔跨过的按键、截图、传输等工作会进入 cross，首帧不计入任何一组。 */
export function cadenceStats({ gapUs, boundaries }: Cadence) {
  let boundary = 1
  function group() {
    const samples: number[] = []
    let peak = 0,
      sum = 0
    const slow: number[] = []
    function push(frame: number, value: number) {
      samples.push(value)
      sum += value
      if (!peak || gapUs[peak - 1] < value) peak = frame
      if (value > 25_000) slow.push(frame)
    }
    function finish() {
      const s = summarize(samples)
      if (!s) return null
      const averageHz = sum > 0 ? Math.round((10_000_000 * s.count) / sum) / 10 : null
      return {
        count: s.count,
        p50Us: s.p50Us,
        p95Us: s.p95Us,
        p99Us: s.p99Us,
        maxUs: s.maxUs,
        averageHz,
        peak,
        slow,
      }
    }
    return { push, finish }
  }
  const all = group(),
    inside = group(),
    cross = group()
  for (let i = 1; i < gapUs.length; i++) {
    all.push(i + 1, gapUs[i])
    if (boundaries[boundary] === i + 1) {
      cross.push(i + 1, gapUs[i])
      boundary++
    } else inside.push(i + 1, gapUs[i])
  }
  return { all: all.finish(), inside: inside.finish(), cross: cross.finish() }
}
export type Intervals = ReturnType<typeof cadenceStats>
