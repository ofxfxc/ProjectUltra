/** @file 将路线计划与实际到达的步骤配对。图片和条件按原编号定位，绝不把未执行项计为通过。 */
import { csv } from '../../../src/maker/publish/csv.ts'
import type { Step, Tour } from '../plan.ts'
import type { Walk } from '../report.ts'

export interface Still {
  number: number
  step: number
  frame: number
  title: string
  note?: string
  chapter: string
  room: string
  stage: string
  focus: string
  sha256: string
  stopped: boolean
}

export interface Review {
  id: string
  title: string
  locale: string
  status: 'passed' | 'observed' | 'failed'
  error?: string
  frames: number
  steps: number
  planned: number
  checks: number
  passed: number
  chapters: number
  room: string
  stage: string
  rooms: string[]
  stages: string[]
  movie: boolean
  words?: { calls: number; records: number }
  shots: Still[]
}

export interface Results {
  format: 'ultra.verify/1'
  html: string
  browser: string
  routes: Review[]
  timeline?: true
}

const checked = (s: Step) => !!(s.expect || s.until)

/** @brief 一步可同时有等待条件和结束断言。只有整步成功才计入通过。 */
export function review(id: string, plan: Tour, run: Walk, words?: Review['words']): Review {
  if (!/^\d{2}$/.test(id) || !plan.sha256 || plan.sha256 !== run.html)
    throw Error('相册与玩家版本或序号不符')
  if (run.steps.length > plan.steps.length || (!run.error && run.steps.length !== plan.steps.length))
    throw Error('试玩结果缺少步骤')
  let passed = 0,
    chapter = '',
    chapters = 0
  const shots: Still[] = []
  for (const row of run.steps) {
    if (row.step.chapter && row.from <= row.to) {
      chapter = row.step.chapter
      chapters++
    }
    if (checked(row.step) && !row.error) passed++
    const shot = run.shots[shots.length]
    if (shot?.index !== row.index) continue
    const number = shots.length + 1
    if (shot.file !== String(number).padStart(3, '0') + '.png' || shot.frame !== row.to)
      throw Error('截图与步骤不符')
    const { frame, title, note, sha256 } = shot
    const { room, stage, focus } = row.state
    shots.push({
      number,
      step: row.index,
      frame,
      title,
      ...(note && { note }),
      chapter,
      room,
      stage,
      focus,
      sha256,
      stopped: !!row.error,
    })
  }
  const checks = plan.steps.filter(checked).length
  if (shots.length !== run.shots.length || (!run.error && passed !== checks))
    throw Error('检查结果不完整')
  const all = (field: 'room' | 'stage') =>
    Array.from(new Set(run.changes.map((e) => e.state[field]).filter(Boolean)))
  return {
    id,
    title: run.title,
    locale: run.locale,
    status: run.error ? 'failed' : checks ? 'passed' : 'observed',
    ...(run.error && { error: run.error }),
    frames: run.frame,
    steps: run.steps.length,
    planned: plan.steps.length,
    checks,
    passed,
    chapters,
    room: run.state.room,
    stage: run.state.stage,
    rooms: all('room'),
    stages: all('stage'),
    movie: !!run.movie,
    ...(words && { words }),
    shots,
  }
}

/** @brief 对照所有声明过的条件。提前停止后保留跳过项和原始预期。 */
export function checkRows(id: string, plan: Tour, run: Walk) {
  const rows: string[][] = []
  for (const [n, step] of plan.steps.entries()) {
    if (!checked(step)) continue
    const entry = run.steps[n]
    const fields = new Set([...Object.keys(step.until ?? {}), ...Object.keys(step.expect ?? {})])
    const actual = entry
      ? Object.fromEntries([...fields].map((k) => [k, entry.state[k as keyof Walk['state']]]))
      : undefined
    rows.push([
      id,
      String(n + 1),
      entry ? (entry.error ? 'stopped' : 'passed') : 'skipped',
      entry ? String(entry.to) : '',
      JSON.stringify(step.until ?? {}),
      JSON.stringify(step.expect ?? {}),
      actual ? JSON.stringify(actual) : '',
      entry?.error ?? '',
    ])
  }
  return rows
}
/** @brief 逐路线结果和条件核对表。精确字段及错误见对应的 walk.json。 */
export function tables(data: Results, checks: string[][]) {
  return {
    routes: csv([
      [
        'route',
        'title',
        'locale',
        'status',
        'frames',
        'steps',
        'plannedSteps',
        'checksPassed',
        'checksPlanned',
        'shots',
        'chapters',
        'room',
        'stage',
        'error',
      ],
      ...data.routes.map((r) =>
        [
          r.id,
          r.title,
          r.locale,
          r.status,
          r.frames,
          r.steps,
          r.planned,
          r.passed,
          r.checks,
          r.shots.length,
          r.chapters,
          r.room,
          r.stage,
          r.error ?? '',
        ].map(String),
      ),
    ]),
    checks: csv([['route', 'step', 'status', 'frame', 'until', 'expect', 'actual', 'error'], ...checks]),
  }
}
