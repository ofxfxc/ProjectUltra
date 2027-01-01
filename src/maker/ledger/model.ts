/** @file 只在内部 HTML 中使用的权利工作表。材料编号可以留档，身份文件、密钥和合同正文留在受控位置。 */
import {
  assertInput as check,
  inputChoice as choice,
  inputObject as object,
  inputInteger as integer,
} from '../../author/fields.ts'
import type { Entry } from '../publish/contents.ts'

export const kinds = [
  'library',
  'font',
  'game',
  'sound',
  'art',
  'chart',
  'module',
] as const satisfies readonly Entry['kind'][]
export const fields = [
  'owner',
  'original',
  'proof',
  'region',
  'term',
  'modify',
  'paid',
  'copies',
  'human',
  'reviewer',
  'note',
] as const
export const decisions = ['pending', 'recorded', 'hold'] as const
export type Decision = (typeof decisions)[number]
export type Field = (typeof fields)[number]
export interface Evidence {
  state: Decision
  expires: string
  details: Record<Field, string>
}
export interface Stamp {
  bytes: number
  sha256: string | null
}
export interface Material extends Stamp {
  kind: (typeof kinds)[number]
  id: string
  label: string
  credit: string
  note: Evidence
}
export interface Ledger {
  format: 'ultra.ledger/1'
  project: string
  engine: string
  version: string
  title: string
  scope: string
  upload: Stamp
  entries: Material[]
}
export const reviewLimits = { bytes: 12 * 1024 * 1024, entries: 256, answer: 600, scope: 240 } as const

/** @brief 状态是人工核对记录，空白和过期项目不会算入已记录数。 */
export function blank(): Evidence {
  return {
    state: 'pending',
    expires: '',
    details: Object.fromEntries(fields.map((key) => [key, ''])) as Evidence['details'],
  }
}
export function keyOf(row: Pick<Material, 'kind' | 'id'>) {
  return row.kind + '/' + row.id
}
export function today(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}
export function validDate(s: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(s)) return false
  const date = new Date(s + 'T00:00:00.000Z')
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === s
}
export function status(book: Ledger, row: Material, date = today()) {
  const n = row.note
  if (n.state === 'hold') return 'hold'
  if (n.expires && (!validDate(n.expires) || n.expires < date)) return 'expired'
  if (n.state !== 'recorded') return 'pending'
  if (!book.scope.trim() || fields.some((f) => f !== 'note' && !n.details[f].trim())) return 'incomplete'
  if (!book.upload.sha256 || !row.sha256) return 'unknown'
  return 'recorded'
}
function text(value: unknown, key: string, max = 1024) {
  check(typeof value === 'string' && value.length <= max, key)
  return value
}
function stamp(r: Record<string, unknown>): Stamp {
  const sha256 = r.sha256
  check(sha256 === null || (typeof sha256 === 'string' && /^[0-9a-f]{64}$/.test(sha256)), 'sha256')
  return { bytes: integer(r.bytes, [0, Number.MAX_SAFE_INTEGER], 'bytes'), sha256 }
}
function readNote(input: unknown) {
  const n = object(input, 'note')
  const details = object(n.details, 'details')
  const result = blank()
  result.state = choice(decisions, n.state, 'state')
  result.expires = text(n.expires, 'expires', 10)
  check(!result.expires || validDate(result.expires), 'expires')
  for (const key of fields) result.details[key] = text(details[key], key, reviewLimits.answer)
  return result
}

/** @brief 只接受发行清单或本地保存的数据。对清单里的未知列不作任何行为推断。 */
export function readLedger(input: unknown): Ledger {
  const r = object(input, 'ledger')
  const isSheet = choice(['ultra.review/1', 'ultra.ledger/1'], r.format, 'format') === 'ultra.ledger/1'
  const source = isSheet ? r : r.imprint === undefined ? {} : object(r.imprint, 'imprint')
  const version = text(source.version ?? '', 'version', 80)
  const project = text(r.project, 'project', 256)
  check(
    project.length &&
      Array.isArray(r.entries) &&
      r.entries.length > 0 &&
      r.entries.length <= reviewLimits.entries,
    'entries',
  )
  const seen = new Set<string>()
  const entries = r.entries.map((item) => {
    const q = object(item, 'material')
    const kind = choice(kinds, q.kind, 'kind')
    const id = text(q.id, 'id', 256)
    const key = keyOf({ kind, id })
    check(id.length && !seen.has(key), 'id')
    seen.add(key)
    const row: Material = {
      kind,
      id,
      label: text(q.label, 'label'),
      credit: text(q.credit ?? '', 'credit', 4096),
      ...stamp(q),
      note: isSheet ? readNote(q.note) : blank(),
    }
    return row
  })
  return {
    format: 'ultra.ledger/1',
    project,
    engine: text(r.engine, 'engine', 128),
    version,
    title: text(r.title, 'title'),
    scope: isSheet ? text(r.scope, 'scope', reviewLimits.scope) : '',
    upload: stamp(object(r.upload, 'upload')),
    entries,
  }
}

/** @brief 只从用户选中的本地 JSON 读数据，不解析压缩包或游戏脚本。 */
export async function ledgerFile(file: File) {
  check(file.size <= reviewLimits.bytes, 'size')
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  const data = JSON.parse(raw)
  return { sheet: data?.format === 'ultra.ledger/1', book: readLedger(data) }
}
