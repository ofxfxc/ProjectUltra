/** @file 对完整路线做重复测量。每次独立计算百分位，最后再比较各轮的分布。 */
import { maxFrames, maxShots, maxSteps } from '../plan.ts'
import { isCadence } from '../timings/cadence.ts'
import { summarize, valid } from '../timings/stats.ts'
import type { Trace } from '../timings/trace.ts'

export const groups = ['callback', 'all', 'inside', 'cross'] as const
export type Group = (typeof groups)[number]
export type Side = 'before' | 'after'
export interface Reading {
  count: number
  p50: number
  p95: number
  p99: number
  max: number
  peak: number
  over: number
  long: number
  total: number
}
export type Metrics = Partial<Record<Group, Reading>>
export interface Sample {
  source: string
  measures: Metrics
  stages: { stage: string; measures: Metrics }[]
  changed: number
}
export interface Route {
  title: string
  trace: string
  frames: number
  shots: number
  before: Sample[]
  after: Sample[]
}
export interface Study {
  format: 'ultra.study/1'
  before: string
  after: string
  browser: string
  paced: boolean
  routes: Route[]
}

function need(ok: unknown, reason: string): asserts ok {
  if (!ok) throw Error(reason)
}
function hash(v: unknown) {
  return typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)
}
const short = (v: unknown, n: number) => typeof v === 'string' && v.length > 0 && v.length <= n

/** @brief 只读取用得到的元数据。所有统计从样本重算，忽略外来路径、内联资源和摘要数字。 */
function checked(raw: unknown): Trace {
  need(raw && typeof raw === 'object', '缺少测量数据')
  const t = raw as Trace
  need(
    t.format === 'ultra.timings/1' && hash(t.html) && hash(t.trace),
    '需要带有构建和路线指纹的 timings.json',
  )
  need(short(t.title, 500) && short(t.browser, 100) && short(t.locale, 48), '标题、语言或浏览器版本缺失')
  need(
    t.error === undefined && (t.diverged === undefined || t.diverged === false),
    '路线执行失败或补拍时发生分歧',
  )
  const n = t.sampleUs?.length
  need(n && n <= maxFrames && valid(t.sampleUs, n), '回调数据为空、无效或过长')
  if (t.cadence !== undefined) need(isCadence(t.cadence, n), '刷新间隔或批次边界不完整')
  need(Array.isArray(t.marks) && t.marks.length <= maxSteps && t.marks[0]?.from === 1, '缺少输入起点')
  let start = 0
  for (const mark of t.marks) {
    need(
      mark &&
        Number.isInteger(mark.from) &&
        mark.from > start &&
        mark.from <= n &&
        typeof mark.keys === 'string',
      '输入位置或内容错误',
    )
    start = mark.from
  }
  need(Array.isArray(t.scenes) && t.scenes.length <= n && t.scenes[0]?.from === 1, '缺少开场状态')
  let last = 0
  const stages = new Set<string>()
  for (const item of t.scenes) {
    need(
      item &&
        Number.isInteger(item.from) &&
        item.from > last &&
        item.from <= n &&
        short(item.stage, 96) &&
        typeof item.room === 'string' &&
        typeof item.state === 'string',
      '状态顺序错误',
    )
    stages.add(item.stage)
    last = item.from
  }
  need(stages.size <= 256, '状态种类过多')
  need(Array.isArray(t.shots) && t.shots.length <= maxShots + 24, '截图记录错误')
  for (const shot of t.shots) {
    need(
      shot &&
        Number.isInteger(shot.frame) &&
        shot.frame >= 0 &&
        shot.frame <= n &&
        hash(shot.sha256) &&
        (shot.replay === undefined || typeof shot.replay === 'boolean'),
      '截图帧号或摘要错误',
    )
  }
  return t
}

class Data {
  private samples: number[] = []
  private peak = 0
  private max = -1
  private total = 0
  private long = 0
  add(value: number, frame: number) {
    if (value > this.max) {
      this.peak = frame
      this.max = value
    }
    if (value > 25_000) this.long++
    this.total += value
    need(Number.isSafeInteger(this.total), '样本合计超出安全范围')
    this.samples.push(value)
  }
  finish(): Reading | undefined {
    const s = summarize(this.samples)
    if (!s) return
    return {
      count: s.count,
      p50: s.p50Us,
      p95: s.p95Us,
      p99: s.p99Us,
      max: s.maxUs,
      peak: this.peak,
      over: s.over,
      long: this.long,
      total: this.total,
    }
  }
}
class Part {
  callback = new Data()
  all = new Data()
  inside = new Data()
  cross = new Data()
  finish(): Metrics {
    const out: Metrics = {}
    for (const key of groups) {
      const data = this[key].finish()
      if (data) out[key] = data
    }
    return out
  }
}

/** @brief 第 n 帧回调按执行后的状态归类。到达 n 的刷新间隔按 n−1 帧的状态归类，首帧无间隔。 */
function measure(t: Trace, source: string, changed: number): Sample {
  const total = new Part(),
    stages = new Map<string, Part>()
  let scene = 0,
    batch = 1
  let previous: Part | undefined
  for (let i = 0; i < t.sampleUs.length; i++) {
    const frame = i + 1
    if (t.scenes[scene + 1]?.from === frame) scene++
    const id = t.scenes[scene].stage
    let here = stages.get(id)
    if (!here) {
      here = new Part()
      stages.set(id, here)
    }
    here.callback.add(t.sampleUs[i], frame)
    total.callback.add(t.sampleUs[i], frame)
    if (previous && t.cadence) {
      const gap = t.cadence.gapUs[i]
      const cross = t.cadence.boundaries[batch] === frame
      if (cross) batch++
      const type = cross ? 'cross' : 'inside'
      total.all.add(gap, frame)
      total[type].add(gap, frame)
      previous.all.add(gap, frame)
      previous[type].add(gap, frame)
    }
    previous = here
  }
  return {
    source,
    changed,
    measures: total.finish(),
    stages: Array.from(stages, ([stage, s]) => ({ stage, measures: s.finish() })),
  }
}

/** @brief 一侧只接纳同一玩家页。各路线按轨迹指纹配对，无须对齐标题和输入文件顺序。 */
export function study() {
  const result: Study = {
    format: 'ultra.study/1',
    before: '',
    after: '',
    browser: '',
    paced: false,
    routes: [],
  }
  type Pair = { route: Route; locale: string; schedule: string; photos: Trace['shots'] }
  const pairs = new Map<string, Pair>()
  const seen = new Set<string>()
  function add(side: Side, raw: unknown, source: string) {
    need(side === 'before' || side === 'after', '测量组名错误')
    need(hash(source) && !seen.has(source), '重复或无效的测量文件指纹')
    const t = checked(raw)
    if (!result.browser) {
      result.browser = t.browser!
      result.paced = !!t.cadence
    }
    need(t.browser === result.browser, '浏览器版本不一致')
    need(!!t.cadence === result.paced, '不能混合加速和逐次刷新测量')
    if (!result[side]) result[side] = t.html
    need(result[side] === t.html, '同一组混有不同玩家页')
    const photos = t.shots
      .filter((s) => !s.replay)
      .map((s) => ({ frame: s.frame, sha256: s.sha256, file: '', title: '' }))
    const schedule = JSON.stringify([
      t.cadence?.boundaries,
      t.marks.map((m) => [m.from, m.keys]),
      t.scenes.map((s) => [s.from, s.room, s.stage, s.state]),
      photos.map((s) => s.frame),
    ])
    let pair = pairs.get(t.trace)
    if (!pair) {
      need(side === 'before', '基准组找不到相同输入与状态轨迹')
      const route: Route = {
        title: t.title,
        trace: t.trace,
        frames: t.sampleUs.length,
        shots: photos.length,
        before: [],
        after: [],
      }
      pair = { route, locale: t.locale, schedule, photos }
      pairs.set(t.trace, pair)
      result.routes.push(route)
    }
    const { route } = pair
    need(
      pair.locale === t.locale && route.frames === t.sampleUs.length && pair.schedule === schedule,
      '语言、帧数、输入、截图位置、状态或刷新批次不一致',
    )
    const changed = photos.filter((s, i) => s.sha256 !== pair.photos[i].sha256).length
    const sample = measure(t, source, changed)
    route[side].push(sample)
    seen.add(source)
  }
  function finish() {
    need(result.routes.length, '没有基准路线')
    for (const r of result.routes)
      need(r.before.length === r.after.length, '两组记录次数不一致 · ' + r.trace.slice(0, 10))
    return result
  }
  return { add, finish }
}

/** @brief 先按单次样本统计，再取各轮的中位数。偶数次取中间两值平均，不四舍五入。 */
export function spread(values: readonly number[]) {
  if (!values.length) return
  const sorted = [...values].sort((a, b) => a - b)
  const i = Math.floor(values.length / 2)
  return {
    min: sorted[0],
    median: sorted.length % 2 ? sorted[i] : sorted[i - 1] / 2 + sorted[i] / 2,
    max: sorted[sorted.length - 1],
  }
}
