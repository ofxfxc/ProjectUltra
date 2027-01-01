/** @file 本地文字与发行稿的可复查对照。词形相同的句子仍可能出自不同脚本。 */
import type { WordJournal } from './journal.ts'

export type Transcript = ReturnType<WordJournal['report']>
export type Sample = Transcript['records'][number]
export type Kind = 'exact' | 'line' | 'other'
export type Credit = { key: string; plain: string }
interface Lines {
  exact: Map<string, Credit[]>
  line: Map<string, Credit[]>
}
export interface Script {
  project: string
  count: number
  languages: Map<string, Lines>
}

function add(index: Map<string, Credit[]>, text: string, row: Credit) {
  const list = index.get(text)
  if (list) {
    if (list.at(-1) !== row) list.push(row)
  } else index.set(text, [row])
}
const line = (s: string) =>
  s
    .trim()
    .replace(/^\*\s*/u, '')
    .trim()
    .normalize('NFC')
function object(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
}
const name = (s: unknown, max: number): s is string => typeof s === 'string' && !!s && s.length <= max
export const maxFile = 8 * 1024 ** 2

/** @brief 只读格式、作品编号、语言、键与排版用的 plain。原稿无需提供源工程或完整玩家文件。 */
export function indexScript(input: unknown): Script {
  if (
    !object(input) ||
    input.format !== 'ultra.script/1' ||
    !name(input.project, 256) ||
    !Array.isArray(input.text) ||
    !input.text.length ||
    input.text.length > 50000
  )
    throw Error('script')
  const languages = new Map<string, Lines>()
  let units = 0,
    rows = 0
  for (const row of input.text) {
    if (
      !object(row) ||
      !name(row.locale, 64) ||
      !name(row.key, 512) ||
      typeof row.plain !== 'string' ||
      row.plain.length > 32768 ||
      (units += row.plain.length) > maxFile
    )
      throw Error('script')
    let target = languages.get(row.locale)
    if (!target) {
      target = { exact: new Map(), line: new Map() }
      languages.set(row.locale, target)
    }
    const credit = { key: row.key, plain: row.plain }
    if (!row.plain.trim()) continue
    add(target.exact, row.plain, credit)
    for (const s of row.plain.split(/\r\n?|\n/)) {
      if (++rows > 160000) throw Error('script')
      const key = line(s)
      if (key) add(target.line, key, credit)
    }
  }
  return { project: input.project, count: input.text.length, languages }
}

/** @brief 先比整条读稿，后比较去除可选对白星号和首尾空白的一行。既不猜测变量也不使用语言回退。 */
export function matchScript(index: Script, item: Sample): { kind: Kind; keys: readonly Credit[] } {
  const target = index.languages.get(item.language)
  const exact = target?.exact.get(item.text)
  if (exact) return { kind: 'exact', keys: exact }
  const candidate = target?.line.get(line(item.text))
  return candidate ? { kind: 'line', keys: candidate } : { kind: 'other', keys: [] }
}

/** @brief 读稿时可暂时折叠单字和逐字增长的片段。只合并同一位置、同一上下文中紧接着的更长拼接线索。 */
export function fragments(rows: readonly Sample[]) {
  const skip = new Set<Sample>()
  const list: { sort: string; r: Sample }[] = []
  for (const r of rows) {
    if ([...r.text.trim()].length < 2) skip.add(r)
    if (r.type !== 'joined') continue
    const { stage, language, room, x, y, size } = r
    list.push({
      r,
      sort: JSON.stringify([language, room, stage, x, Math.round(y), size]) + ' ' + r.text,
    })
  }
  list.sort((a, b) => (a.sort === b.sort ? 0 : a.sort < b.sort ? -1 : 1))
  for (let i = 1; i < list.length; i++) {
    const prev = list[i - 1],
      next = list[i]
    if (
      next.sort.startsWith(prev.sort) &&
      next.r.first >= prev.r.first &&
      next.r.first <= prev.r.last + 60
    )
      skip.add(prev.r)
  }
  return skip
}
