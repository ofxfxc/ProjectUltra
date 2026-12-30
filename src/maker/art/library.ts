/** @file 只在编辑副本上变更绑定。由 History 在一次编辑结束后校验画册及引用。 */
import { copyBinding, type ArtBinding, type ArtBook, type SpriteAsset } from '../../author/index.ts'
import type { Draft } from '../project/draft.ts'
import { prize } from '../project/fixtures.ts'

/** @brief 按相同资源复用编号。名称相同但数据不同时只新增，不覆盖。 */
export function register(d: Draft, name: string, asset: SpriteAsset) {
  const book = (d.art ??= {
    format: 'ultra.art/1',
    sources: [],
    bindings: Object.create(null),
  } as ArtBook)
  const rows = book.sources
  const found = rows.find(
    (r) =>
      r.asset === asset ||
      (r.asset.pixels === asset.pixels &&
        r.asset.credit === asset.credit &&
        JSON.stringify(r.asset.clips) === JSON.stringify(asset.clips)),
  )
  if (found) return found.id
  let n = 1
  while (rows.some((row) => row.id === 'art-' + n)) n++
  const id = 'art-' + n
  rows.push({ id, name, asset })
  return id
}

/** @brief 选择不同图集时清除旧的标签映射，保留对齐设置。取消分配后恢复主题继承。 */
export function assign(d: Draft, key: string, source: string) {
  if (!d.art) return
  const { bindings } = d.art
  if (!source) {
    delete bindings[key]
    return
  }
  const last = bindings[key]
  if (last?.source === source) return
  const row: ArtBinding = { ...last, source }
  delete row.aliases
  delete row.routes
  bindings[key] = row
}

/** @brief 只设置当前对象的一个动作。空值恢复自动匹配。 */
export function alias(row: ArtBinding, action: string, clip: string) {
  const map = { ...row.aliases, [action]: clip }
  if (!clip || clip === action) delete map[action]
  if (Object.keys(map).length) row.aliases = map
  else delete row.aliases
}

/** @brief 删除资源时一并解绑，保留其他对象及其布局。 */
export function removeSource(d: Draft, id: string) {
  if (!d.art) return
  const { bindings, sources } = d.art
  d.art.sources = sources.filter((src) => src.id !== id)
  for (const [key, entry] of Object.entries(bindings)) if (entry.source === id) delete bindings[key]
  if (!d.art.sources.length) delete d.art
}

/** @brief 复制物件时带上自己的图和掉落图。删除只清理绑定，不删除作者的原画。 */
export function pieceArt(d: Draft, source: string, copy?: string) {
  const map = d.art?.bindings
  if (!map) return
  const slots = [
    (s: string) => 'npc/' + s,
    (s: string) => 'npc/' + prize(s),
    (s: string) => 'portrait/' + s,
  ]
  for (const slot of slots) {
    const key = slot(source)
    const existing = map[key]
    if (!existing) continue
    if (copy) map[slot(copy)] = copyBinding(existing)
    else delete map[key]
  }
}

/** @brief 回退到共用外观时，显示实际采用的绑定，并保留是否继承的信息。 */
export function resolveSource(book: ArtBook | undefined, keys: readonly string[]) {
  if (!book) return
  for (const key of keys) {
    const binding = book.bindings[key]
    if (!binding) continue
    const row = book.sources.find((item) => item.id === binding.source)
    if (row) return { binding, row, key, inherited: key !== keys[0] }
  }
}
