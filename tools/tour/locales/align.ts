/** @file 按路线与操作步骤对齐不同语言的回放。对白、等待帧数和截图编号均不作为配对依据。 */
import { fields, type Step, type Tour, type Visible } from '../plan.ts'
import { input, type Walk } from '../report.ts'

export interface Trial {
  plan: Tour
  run: Walk
}
export interface Cell {
  locale: string
  label?: string
  note?: string
  chapter: string
  frame?: number
  duration?: number
  language?: string
  room?: string
  stage?: string
  values?: string[]
  error?: string
  picture?: string
}
export interface Pair {
  id: string
  route: string
  step: number
  keys: string
  fields: string[]
  cells: Cell[]
  marked: boolean
  interrupted: boolean
  delayed: boolean
}
export interface Parallel {
  html: string
  basis: string
  languages: string[]
  routes: {
    id: string
    titles: string[]
    lengths: number[]
    steps: number
    stopped: boolean
    checks: number
    compared: number
    changed: number
    waits: number
  }[]
  rows: Pair[]
}

/** @brief 截图来自工具分配的序号，不能将外部文件名或语言标签用作相对路径。 */
export const picture = (languageIndex: number, route: string, step: number) =>
  'screens/' + (languageIndex + 1) + '-' + route + '-' + String(step).padStart(4, '0') + '.png'

function controls(s: Step) {
  const test = (t: Step['expect']) =>
    t && fields.flatMap((k) => (t[k] === undefined ? [] : [[k, k === 'language' && t[k] ? '*' : t[k]]]))
  return JSON.stringify([
    s.keys ?? [],
    s.carry ?? [],
    s.button,
    s.frames ?? 1,
    s.limit,
    s.until && test(s.until),
    test(s.expect),
    !!s.shot,
    !!s.chapter,
  ])
}

/** @brief 以首批为准核对输入。只允许改变标注和明示的语言条件。 */
function sameSteps(id: string, plans: Tour[]) {
  const first = plans[0]
  for (const plan of plans.slice(1)) {
    if (plan.steps.length !== first.steps.length) throw Error('路线 ' + id + ' 的计划步数不同')
    for (const [i, s] of first.steps.entries()) {
      if (controls(s) !== controls(plan.steps[i]))
        throw Error('路线 ' + id + ' 第 ' + (i + 1) + ' 步输入、条件或标记不同')
    }
  }
}

/** @brief 逐步比较已执行的非语言字段。缺失和中断单独显示，绝不将未运行的步骤填成相同。 */
export function align(
  languages: string[],
  html: string,
  groups: Trial[][],
  start = 0,
): Omit<Parallel, 'basis'> {
  if (
    languages.length < 2 ||
    languages.length > 8 ||
    new Set(languages.map((s) => s.toLowerCase())).size !== languages.length
  )
    throw Error('需要 2 至 8 种不同的起始语言')
  if (!Number.isInteger(start) || start < 0 || !groups.length || start + groups.length > 24)
    throw Error('需要 1 至 24 条路线')
  const rows: Pair[] = [],
    routes: Parallel['routes'] = []
  for (const [i, group] of groups.entries()) {
    const id = String(start + i + 1).padStart(2, '0')
    if (
      group.length !== languages.length ||
      group.some(
        ({ plan, run }, k) =>
          run.html !== html ||
          plan.sha256 !== html ||
          plan.locale !== languages[k] ||
          run.locale !== plan.locale,
      )
    )
      throw Error('玩家版本、路线顺序或起始语言不同 · ' + id)
    const plans = group.map((t) => t.plan)
    sameSteps(id, plans)
    const base = plans[0]
    const images = group.map((t) => new Set(t.run.shots.map((q) => q.index)))
    const chapters = group.map(() => '')
    let compared = 0,
      changed = 0,
      waits = 0
    for (const [j, s] of base.steps.entries()) {
      const step = j + 1,
        entries = group.map((t) => t.run.steps[j])
      const complete = entries.every((r) => r && !r.error)
      const interrupted = entries.some((r) => r?.error)
      const delayed = complete && entries.some((r) => r.to - r.from !== entries[0].to - entries[0].from)
      const diffs = complete
        ? fields.filter(
            (k) => k !== 'language' && entries.some((r) => r.state[k] !== entries[0].state[k]),
          )
        : []
      if (complete) compared++
      if (delayed) waits++
      if (diffs.length) changed++
      for (const [k, p] of plans.entries()) if (p.steps[j].chapter) chapters[k] = p.steps[j].chapter!
      if (!s.shot && !interrupted && !diffs.length && !delayed) continue
      const cells = plans.map((plan, k): Cell => {
        const label = plan.steps[j],
          row = entries[k]
        const data: Cell = {
          locale: plan.locale,
          chapter: chapters[k],
          label: label.shot,
          note: label.note,
        }
        if (!row) return data
        const state: Visible = row.state
        return {
          ...data,
          frame: row.to,
          duration: row.to - row.from + 1,
          error: row.error,
          language: state.language,
          room: state.room,
          stage: state.stage,
          values: diffs.map((d) => state[d]),
          picture: images[k].has(step) ? picture(k, id, step) : undefined,
        }
      })
      rows.push({
        id: id + '-' + step,
        route: id,
        step,
        keys: input(s),
        fields: diffs,
        cells,
        marked: !!s.shot,
        interrupted,
        delayed,
      })
    }
    routes.push({
      id,
      titles: plans.map((t) => t.title),
      lengths: group.map((t) => t.run.frame),
      steps: base.steps.length,
      checks: base.steps.filter((s) => s.until || s.expect).length,
      stopped: group.some((t) => !!t.run.error),
      compared,
      changed,
      waits,
    })
  }
  return { html, languages, routes, rows }
}
