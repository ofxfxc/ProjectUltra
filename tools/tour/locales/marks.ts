/** @file 人工校对保留到操作者主动下载。记录以本次报告、步骤及语言绑定，不自动上传。 */
import { csv } from '../../../src/maker/publish/csv.ts'
import { timecode } from '../report.ts'
import type { Pair, Parallel } from './align.ts'

export const decisions = ['open', 'ok', 'fix'] as const
export type Decision = (typeof decisions)[number]
export type Marks = Map<string, { result: Decision; note: string }>
const format = 'ultra.tour.notes/1'
export const key = (row: Pair, locale: string) => row.id + '/' + locale
export const limit = 1000

/** @brief 空白待办无需写入。导入时整份校验成功后才能替换原有工作。 */
export function toFile(data: Parallel, marks: Marks) {
  return (
    JSON.stringify(
      { format, basis: data.basis, entries: Array.from(marks, ([item, v]) => ({ item, ...v })) },
      null,
      2,
    ) + '\n'
  )
}
export function fromFile(data: Parallel, raw: unknown): Marks {
  const doc = raw as Partial<Record<'format' | 'basis' | 'entries', unknown>> | null
  if (doc?.format !== format || doc.basis !== data.basis || !Array.isArray(doc.entries))
    throw Error('report')
  const ids = new Set(data.rows.flatMap((row) => row.cells.map((c) => key(row, c.locale))))
  const next: Marks = new Map()
  for (const item of doc.entries as unknown[]) {
    const e = item as Partial<{ item: string; result: Decision; note: string }> | null
    if (
      !e ||
      typeof e.item !== 'string' ||
      typeof e.result !== 'string' ||
      !ids.has(e.item) ||
      next.has(e.item) ||
      !decisions.includes(e.result) ||
      typeof e.note !== 'string' ||
      e.note.length > limit
    )
      throw Error('entry')
    next.set(e.item, { result: e.result, note: e.note })
  }
  return next
}

export type Group = 'screens' | 'alerts' | 'waits' | 'todo' | 'fix' | 'all'
export function includes(row: Pair, marks: Marks, group: Group) {
  switch (group) {
    case 'screens':
      return row.marked || row.interrupted
    case 'waits':
      return row.delayed
    case 'alerts':
      return row.interrupted || row.fields.length > 0
    case 'todo':
      return row.cells.some((c) => (marks.get(key(row, c.locale))?.result ?? 'open') === 'open')
    case 'fix':
      return row.cells.some((c) => marks.get(key(row, c.locale))?.result === 'fix')
    default:
      return true
  }
}
/** @brief 每个语言分别占一行。填入实际运行中的语言，避免把设置页切换误算为主语言。 */
export function sheet(data: Parallel, marks: Marks, selected = data.rows) {
  return csv([
    [
      'route',
      'step',
      'locale',
      'gameLanguage',
      'chapter',
      'title',
      'caption',
      'input',
      'frame',
      'timecode',
      'stepFrames',
      'stage',
      'room',
      'changedFields',
      'difference',
      'status',
      'error',
      'picture',
      'review',
      'note',
      'playerSHA256',
      'basis',
    ],
    ...selected.flatMap((r) =>
      r.cells.map((c) => {
        const m = marks.get(key(r, c.locale))
        return [
          r.route,
          String(r.step),
          c.locale,
          c.language ?? '',
          c.chapter,
          c.label ?? '',
          c.note ?? '',
          r.keys,
          String(c.frame ?? ''),
          c.frame ? timecode(c.frame) : '',
          String(c.duration ?? ''),
          c.stage ?? '',
          c.room ?? '',
          r.fields.join(' '),
          c.values?.length ? JSON.stringify(c.values) : '',
          c.error ? 'stopped' : c.frame === undefined ? 'skipped' : 'observed',
          c.error ?? '',
          c.picture ?? '',
          m?.result ?? 'open',
          m?.note ?? '',
          data.html,
          data.basis,
        ]
      }),
    ),
  ])
}
