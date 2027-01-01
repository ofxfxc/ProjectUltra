/** @file 按来源、取样和复核状态筛选。日期使用本地日历，不发送到第三方服务。 */
import { gameArea } from '../game/parts.ts'
import { outcomes, type Verification } from './local.ts'
import type { Catalogue, Item } from './catalogue.ts'
import { due, empty, type Notes, type ImportSummary } from './sheet.ts'

export interface Filter {
  group: string
  mode: string
  search: string
  day: string
}
export function groupOf(item: Item) {
  if (item.reference !== undefined) return gameArea(item.path)
  if (item.lines === undefined) return 'support'
  const parts = item.path.split('/')
  if (parts[1] !== 'maker') return parts[1]
  return parts.length > 3
    ? parts.slice(1, parts[2] === 'project' && parts.length > 4 ? 4 : 3).join('/')
    : 'maker'
}
export function today() {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-')
}
export function matching(
  c: Catalogue,
  notes: Notes,
  query: Filter,
  comparison?: ImportSummary,
  local?: Verification,
): Item[] {
  const phrase = query.search.trim().toLowerCase()
  return c.files.filter((item) => {
    const note = notes.get(item.path) ?? empty
    const scan = local?.get(item.path)
    function matchesGroup() {
      return query.group === 'all' || groupOf(item) === query.group
    }
    function matchesText() {
      return (
        !phrase ||
        [
          item.path,
          item.sha256,
          note.owner,
          note.evidence,
          note.contribution,
          note.proof,
          note.rights,
          note.limits,
          scan?.preview?.name,
          ...Object.values(scan?.preview?.titles ?? {}),
          scan?.preview?.credit,
        ].some((s) => s?.toLowerCase().includes(phrase))
      )
    }
    if (!matchesGroup() || !matchesText()) return false
    if (outcomes.some((k) => k === query.mode)) return scan?.state === query.mode
    switch (query.mode) {
      case 'all':
        return true
      case 'comparedSame':
        return item.reference === item.sha256
      case 'comparedChanged':
        return !!item.reference && item.reference !== item.sha256
      case 'comparedAdded':
        return item.reference === null
      case 'sampled':
        return item.pages.length > 0
      case 'due':
        return due(note, query.day)
      case 'remaining':
        return note.status === 'open' || note.status === 'review'
      case 'added':
      case 'same':
      case 'changed':
        return comparison?.kinds.get(item.path) === query.mode
      default:
        return query.mode === note.status
    }
  })
}
export function totals(c: Catalogue, notes: Notes, day: string) {
  const result = { total: c.files.length, remaining: 0, hold: 0, logged: 0, exclude: 0, due: 0 }
  for (const file of c.files) {
    const n = notes.get(file.path) ?? empty
    if (n.status === 'open' || n.status === 'review') result.remaining++
    else result[n.status]++
    if (due(n, day)) result.due++
  }
  return result
}
