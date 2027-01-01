/** @file 只提取程序核对所需的元数据。独立页面中不写入源代码、提交邮箱或电脑上的绝对路径。 */

export type Scope = 'engine' | 'editor'
export interface Item {
  path: string
  sha256: string
  bytes: number
  lines?: number
  pages: number[]
}
export interface Catalogue {
  title: string
  version: string
  scope: Scope
  revision: { head: string; modified: boolean } | null
  files: Item[]
}

export function expect(condition: unknown): asserts condition {
  if (!condition) throw Error('invalid')
}
export function record(value: unknown): Record<string, unknown> {
  expect(value !== null && typeof value === 'object' && !Array.isArray(value))
  return value as Record<string, unknown>
}
export function literal<T extends string>(value: unknown, choices: readonly T[]): T {
  expect(typeof value === 'string' && choices.includes(value as T))
  return value as T
}
export function line(text: unknown, limit: number, required = false): string {
  expect(
    typeof text === 'string' &&
      text.length <= limit &&
      !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(text),
  )
  expect(!required || text.trim().length > 0)
  return text.trim()
}
export function sha(text: unknown) {
  expect(typeof text === 'string' && /^[a-f0-9]{64}$/.test(text))
  return text
}
export function filePath(value: unknown) {
  const path = line(value, 380, true)
  expect(
    value === path && !/[\\:]/.test(path) && path.split('/').every((x) => x && x !== '.' && x !== '..'),
  )
  return path
}
export function identity(raw: unknown) {
  const data = record(raw)
  const scope = literal<Scope>(data.scope, ['engine', 'editor'])
  const version = line(data.version, 64, true)
  expect(/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(version))
  const title = line(data.title, 128, true)
  const ref = data.revision === null ? null : record(data.revision)
  const head = ref ? line(ref.head, 64, true) : ''
  if (ref) expect(/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(head) && typeof ref.modified === 'boolean')
  return { scope, title, version, revision: ref ? { head, modified: ref.modified === true } : null }
}
function count(n: unknown) {
  expect(typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)
  return n
}
/** @brief 只接受 records 的程序清单。页码对应手中核对稿的印刷页，和原始文件的行号分开。 */
export function catalogue(raw: unknown): Catalogue {
  const doc = record(raw)
  expect(Array.isArray(doc.entries) && doc.entries.length > 0)
  const scope = doc.scope ?? 'engine'
  expect(record(doc.entries[0]).module === (scope === 'engine' ? 'engine' : 'maker'))
  const info = identity({ ...doc, scope })
  expect(Array.isArray(doc.files) && doc.files.length > 0 && doc.files.length <= 5000)
  const rows = new Map<string, Item>()
  let n = 0
  for (const entry of doc.files) {
    const file = record(entry)
    const path = filePath(file.path)
    expect(!rows.has(path))
    const item: Item = { path, sha256: sha(file.sha256), bytes: count(file.bytes), pages: [] }
    if (file.lines !== undefined) {
      expect(
        path.endsWith('.ts') &&
          (scope === 'editor'
            ? path.startsWith('src/maker/')
            : /^src\/(engine|player|author|chart|kit)\//.test(path)),
      )
      item.lines = count(file.lines)
      n++
    }
    rows.set(path, item)
  }
  expect(n > 0 && n === doc.programFiles)
  expect(Array.isArray(doc.pages) && doc.pages.length > 0 && doc.pages.length <= 60)
  for (const [index, page] of doc.pages.entries()) {
    const parts = record(page).parts
    expect(Array.isArray(parts) && parts.length > 0 && parts.length <= 5000)
    for (const entry of parts) {
      const part = record(entry)
      const item = rows.get(filePath(part.path))
      expect(item && item.lines !== undefined)
      const start = count(part.from),
        end = count(part.to)
      expect(start > 0 && end >= start && end <= item.lines)
      if (item.pages.at(-1) !== index + 1) item.pages.push(index + 1)
    }
  }
  return { ...info, files: Array.from(rows.values()) }
}
