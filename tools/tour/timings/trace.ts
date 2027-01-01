/** @file 从已完成的输入和实际状态建立帧索引。开机画面不占样本。 */
import { csv } from '../../../src/maker/publish/csv.ts'
import { input, timecode, type Walk } from '../report.ts'
import { isCadence, type Cadence } from './cadence.ts'
import { budget, valid, summarize, type Summary } from './stats.ts'

interface Mark {
  from: number
  step: number
  keys: string
  chapter: string
  section: number
}
interface Scene {
  from: number
  room: string
  stage: string
  state: string
}
type Shot = Pick<Walk['shots'][number], 'frame' | 'file' | 'title' | 'sha256'> & { replay?: boolean }
/** @brief 第 n 帧用 sampleUs[n-1]，所属步骤和帧结束状态各按 from 的升序存放。 */
export interface Trace {
  format: 'ultra.timings/1'
  html: string
  trace: string
  title: string
  locale: string
  error?: string
  browser?: string
  limitUs?: number
  cadence?: Cadence
  summary: Summary | null
  sampleUs: number[]
  marks: Mark[]
  scenes: Scene[]
  shots: Shot[]
  diverged?: boolean
}
/** @brief 仅在输入时段与全部可见状态相同时允许逐帧对照。截图会引发画布读回，故也核对取图时机。 */
export function identity(run: Walk) {
  return JSON.stringify([
    run.locale,
    run.steps.map(({ from, to, step: s }) => [
      from,
      to,
      s.button,
      s.keys ?? [],
      s.carry ?? [],
      !!s.shot,
    ]),
    run.changes,
  ])
}
/** @brief 只为有采样值的帧归属步骤。条件达成立即停步，未能按下的按钮不产生样本。 */
export function traceOf(
  run: Walk,
  sampleUs: number[],
  trace: string,
  limitUs?: number,
  cadence?: Cadence,
): Trace {
  if (!valid(sampleUs, run.frame)) throw Error('耗时与路线帧数不符')
  if (cadence !== undefined && !isCadence(cadence, run.frame)) throw Error('刷新间隔与路线帧数不符')
  const marks: Mark[] = []
  const scenes: Scene[] = []
  let section = 0,
    chapter = '',
    expect = 1
  for (const { from, to, index, step } of run.steps) {
    if (from > to) continue
    if (from !== expect || to > run.frame) throw Error('步骤帧号不连贯')
    expect = to + 1
    if (step.chapter) {
      section++
      chapter = step.chapter
    }
    marks.push({ from, step: index, keys: input(step), chapter, section })
  }
  if (expect !== run.frame + 1) throw Error('缺少输入步骤')
  for (const {
    frame,
    state: { room, stage, state },
  } of run.changes) {
    if (frame > run.frame || !run.frame) continue
    const prev = scenes.at(-1)
    if (prev && prev.room === room && prev.stage === stage && prev.state === state) continue
    const from = Math.max(1, frame)
    if (prev?.from === from) scenes.pop()
    scenes.push({ from, room, stage, state })
  }
  if (run.frame && scenes[0]?.from !== 1) throw Error('缺少开场状态')
  return {
    format: 'ultra.timings/1',
    title: run.title,
    locale: run.locale,
    browser: run.browser,
    html: run.html,
    trace,
    ...(run.error && { error: run.error }),
    limitUs,
    summary: summarize(sampleUs),
    sampleUs,
    marks,
    scenes,
    ...(cadence && { cadence }),
    shots: run.shots.map(({ frame, file, title, sha256 }) => ({ frame, file, title, sha256 })),
  }
}
/** @brief 分段索引只记录变化，单次扫描帧序列。 */
export function* frames(data: Trace) {
  let i = 0,
    j = 0
  for (const [k, cost] of data.sampleUs.entries()) {
    const frame = k + 1
    while (data.marks[i + 1]?.from <= frame) i++
    while (data.scenes[j + 1]?.from <= frame) j++
    yield { frame, cost, mark: data.marks[i], scene: data.scenes[j] }
  }
}
/** @brief 分块编码，长路线无需同时保留所有单元格对象。 */
export function sheet(data: Trace) {
  let rows: string[][] = []
  const parts = [
    csv([
      [
        'frame',
        'time',
        'callback_us',
        'over_60hz',
        'step',
        'input',
        'section',
        'chapter',
        'room',
        'stage',
        'state',
        ...(data.cadence ? ['raf_interval_us', 'batch_start'] : []),
      ],
    ]),
  ]
  function flush() {
    if (rows.length) parts.push(csv(rows).slice(1))
    rows = []
  }
  const starts = data.cadence ? new Set(data.cadence.boundaries) : undefined
  for (const { frame, cost, mark: m, scene: s } of frames(data)) {
    rows.push([
      String(frame),
      timecode(frame),
      String(cost),
      cost > budget ? '1' : '0',
      String(m.step),
      m.keys,
      String(m.section),
      m.chapter,
      s.room,
      s.stage,
      s.state,
      ...(data.cadence
        ? [frame === 1 ? '' : String(data.cadence.gapUs[frame - 1]), starts?.has(frame) ? '1' : '0']
        : []),
    ])
    if (rows.length >= 2048) flush()
  }
  flush()
  return parts.join('')
}
