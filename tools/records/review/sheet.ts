/** @file 逐文件记录贡献和证据。旧版记录只按相同范围、路径和内容摘要复用，审批由实际权利人负责。 */
import {
  expect,
  filePath,
  identity,
  line,
  literal,
  record,
  sha,
  type Catalogue,
  type Item,
} from './catalogue.ts'
export const states = ['open', 'review', 'hold', 'logged', 'exclude'] as const
export const sources = [
  'unknown',
  'personal',
  'joint',
  'employee',
  'commission',
  'transfer',
  'licensed',
  'mixed',
] as const
export const involvement = ['unknown', 'none', 'assisted', 'generated', 'mixed'] as const
export const fields = ['owner', 'contribution', 'evidence', 'rights', 'limits'] as const
export interface Note {
  status: (typeof states)[number]
  origin: (typeof sources)[number]
  ai: (typeof involvement)[number]
  owner: string
  contribution: string
  evidence: string
  rights: string
  limits: string
  proof: string
  until: string
}
export const empty: Note = {
  status: 'open',
  origin: 'unknown',
  ai: 'unknown',
  owner: '',
  contribution: '',
  evidence: '',
  rights: '',
  limits: '',
  proof: '',
  until: '',
}
export type Notes = Map<string, Note>
const format = 'project-ultra.contributions/1'
export const maxBytes = 16 * 1024 * 1024
export const blank = (note: Note) =>
  (Object.keys(empty) as (keyof Note)[]).every((key) => note[key] === empty[key])

/** @brief 只决定表格在信息上能否标记为已记录。这里不认定独创性、商用许可或日期的法律效力。 */
export function noteFor(input: unknown): Note {
  const d = record(input)
  const result: Note = {
    ...empty,
    status: literal(d.status, states),
    origin: literal(d.origin, sources),
    ai: literal(d.ai, involvement),
    proof: d.proof === '' ? '' : sha(d.proof),
    until: line(d.until, 10),
  }
  for (const key of fields) result[key] = line(d[key], key === 'owner' ? 120 : 380)
  if (result.until) {
    const time = Date.parse(result.until + 'T00:00:00Z')
    if (
      !/^\d{4}-\d\d-\d\d$/.test(result.until) ||
      !Number.isFinite(time) ||
      new Date(time).toISOString().slice(0, 10) !== result.until
    )
      throw Error('date')
  }
  if (
    result.status === 'logged' &&
    (!result.owner ||
      !result.contribution ||
      !result.evidence ||
      !result.rights ||
      result.origin === 'unknown' ||
      result.ai === 'unknown' ||
      (result.ai !== 'none' && !result.limits))
  )
    throw Error('incomplete')
  if ((result.status === 'exclude' || result.status === 'hold') && !result.limits) throw Error('reason')
  return result
}
export function due(note: Note, today: string) {
  return Boolean(note.until && note.until <= today)
}

/** @brief 导出时只写当前目录和有意填写的字段。单独保留原凭据。 */
export function toSheet(c: Catalogue, notes: Notes) {
  const { title, version, scope, revision } = c
  const files = c.files.map(({ path, sha256 }) => {
    const note = notes.get(path)
    return note && !blank(note) ? { path, sha256, note: noteFor(note) } : { path, sha256 }
  })
  const json = JSON.stringify({ format, scope, gameKey: c.gameKey, title, version, revision, files })
  if (new TextEncoder().encode(json).byteLength > maxBytes) throw Error('large')
  return json
}

export interface ImportSummary {
  previous: ReturnType<typeof identity>
  matches: number
  changed: number
  added: number
  removed: string[]
  notes: Notes
  kinds: Map<string, 'same' | 'changed' | 'added'>
}
/** @brief 先在临时表验证所有行。摘要改变时保留文字线索，重置状态并移除先前证据的摘要。 */
export function inspectSheet(c: Catalogue, raw: unknown): ImportSummary {
  const doc = record(raw)
  expect(doc.format === format)
  const previous = identity(doc)
  if (c.scope !== previous.scope) throw Error('otherScope')
  if (c.scope === 'game' && c.gameKey !== previous.gameKey) throw Error('otherGame')
  expect(Array.isArray(doc.files) && doc.files.length > 0 && doc.files.length <= 5000)
  const old = new Map<string, { hash: string; note?: Note }>()
  for (const row of doc.files) {
    const f = record(row),
      path = filePath(f.path)
    expect(!old.has(path))
    old.set(path, { hash: sha(f.sha256), note: f.note === undefined ? undefined : noteFor(f.note) })
  }
  const out: ImportSummary = {
    previous,
    matches: 0,
    changed: 0,
    added: 0,
    removed: [],
    notes: new Map(),
    kinds: new Map(),
  }
  for (const { path, sha256 } of c.files) {
    const before = old.get(path)
    if (!before) {
      out.added++
      out.kinds.set(path, 'added')
      continue
    }
    old.delete(path)
    const same = before.hash === sha256
    out.kinds.set(path, same ? 'same' : 'changed')
    if (same) out.matches++
    else out.changed++
    const n = before.note
    if (!same) out.notes.set(path, { ...(n ?? empty), status: 'review', proof: '' })
    else if (n && !blank(n)) out.notes.set(path, n)
  }
  if (!out.matches && !out.changed) throw Error('unrelated')
  out.removed = Array.from(old.keys())
  toSheet(c, out.notes)
  return out
}

/** @brief 批量操作共用同一份不可变副本，先确保整份草稿可重新载入，再替换当前表。 */
export function apply(c: Catalogue, notes: Notes, selection: readonly Item[], note: Note) {
  const next = new Map(notes)
  const value = noteFor(note)
  for (const item of selection) {
    if (blank(value)) next.delete(item.path)
    else next.set(item.path, value)
  }
  toSheet(c, next)
  return next
}
