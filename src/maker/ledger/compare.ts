/** @file 以作品、类别、编号和内容摘要比较两次发行。未核实项目不自动改为已核对。 */
import { blank, keyOf, type Ledger, type Material, type Stamp } from './model.ts'

export const changes = ['added', 'changed', 'unknown', 'same', 'removed'] as const
export type Change = (typeof changes)[number]
export interface ItemChange {
  kind: Change
  now?: Material
  then?: Material
}
export function sameStamp(a: Stamp, b: Stamp) {
  return !!a.sha256 && a.bytes === b.bytes && a.sha256 === b.sha256
}
/** @brief 名称和署名独立比较。缺摘要且字节数一致时只标记未知，不猜测内容。 */
export function differences({ now: a, then: b }: Pick<ItemChange, 'now' | 'then'>) {
  const parts: ('nameDiff' | 'creditDiff' | 'contentDiff' | 'noDigest')[] = []
  if (a && b) {
    if (a.label !== b.label) parts.push('nameDiff')
    if (a.credit !== b.credit) parts.push('creditDiff')
    if (a.bytes !== b.bytes || (a.sha256 && b.sha256 && a.sha256 !== b.sha256)) parts.push('contentDiff')
    else if (!a.sha256 || !b.sha256) parts.push('noDigest')
  }
  return parts
}
function change(now: Material, then: Material): Change {
  const why = differences({ now, then })
  if (why.some((k) => k !== 'noDigest')) return 'changed'
  return why.length ? 'unknown' : 'same'
}

/** @brief 缺少摘要时单独列出。序号一样的两份插件即使字节数相同也不能假定是相同的许可。 */
export function compare(current: Ledger, prior: Ledger) {
  if (current.project !== prior.project) throw Error('project')
  const index = new Map(prior.entries.map((v) => [keyOf(v), v]))
  const items: ItemChange[] = current.entries.map((now) => {
    const key = keyOf(now)
    const then = index.get(key)
    if (!then) return { kind: 'added', now }
    index.delete(key)
    return { kind: change(now, then), now, then }
  })
  for (const then of index.values()) items.push({ kind: 'removed', then })
  const same =
    current.title === prior.title &&
    current.engine === prior.engine &&
    current.version === prior.version &&
    sameStamp(current.upload, prior.upload) &&
    items.every((v) => v.kind === 'same')
  return { items, same }
}

/** @brief 在用户确认后建立新副本。跨版本只转抄已匹配条目的备注，并重新要求人工复核。 */
export function resume(current: Ledger, prior: Ledger): Ledger {
  const { items, same } = compare(current, prior)
  const entries = items.flatMap(({ kind, now, then }) => {
    if (!now) return []
    const note = blank()
    if (then && (kind === 'same' || kind === 'unknown')) {
      Object.assign(note.details, then.note.details)
      note.expires = then.note.expires
      if (same) note.state = then.note.state
    }
    if (then?.note.state === 'hold') note.state = 'hold'
    return [{ ...now, note }]
  })
  return { ...current, entries, scope: prior.scope }
}

/** @brief 切换目标市场后，已标记的项目需要再核一次。 */
export function changeScope(book: Ledger, scope: string) {
  if (scope === book.scope) return
  book.scope = scope
  for (const item of book.entries) if (item.note.state === 'recorded') item.note.state = 'pending'
}

/** @brief 只在内存里比较文件大小和摘要。不能据此断定提交者身份、商标或权属。 */
export async function matches(file: File, expected: Stamp) {
  if (file.size !== expected.bytes) return 'different'
  if (!expected.sha256 || !globalThis.crypto?.subtle) return 'unknown'
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  const hash = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join('')
  return hash === expected.sha256 ? 'match' : 'different'
}
