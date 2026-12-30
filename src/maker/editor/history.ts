/** @file 快照只保存数据。相邻版本共享已校验、冻结的图集，播放器不进入草稿。 */
import { keepFloors, floorBudget } from './snapshots.ts'
import { pixelKey } from '../../author/art.ts'
import { readDraft, type Draft, type Brush, type Score } from '../project/draft.ts'

/** @brief 单次选中与连续笔画都不得跨过八拍边界。 */
export function paint(w: Score, col: number, row: number, brush: Brush) {
  if (!Number.isInteger(col) || !Number.isInteger(row) || col < 0 || row < 0 || col >= 8 || row >= 8)
    return
  const s = w.columns[col]
  w.columns[col] = s.slice(0, row) + brush + s.slice(row + 1)
}

/** @brief 图集未替换时比较引用，避免每画一格都序列化数兆字节。替换时保留等内容去重。 */
function same(a: Draft, b: Draft) {
  const sameAssets =
    a.art &&
    b.art &&
    a.art.sources.length === b.art.sources.length &&
    a.art.sources.every((r, i) => r.asset === b.art!.sources[i].asset)
  // 只省略地图的地面字段。用户的动画等对象可以自定义同名键。
  const strip = (d: Draft) =>
    JSON.stringify({
      ...d,
      map: { ...d.map, ground: undefined },
      rooms: d.rooms?.map((page) => ({ ...page, map: { ...page.map, ground: undefined } })),
      art: sameAssets
        ? { ...d.art, sources: d.art!.sources.map(({ id, name }) => ({ id, name })) }
        : d.art,
    })
  return strip(a) === strip(b)
}

/** @brief 最多保留 80 步，历史中被替换过的图集和地图另有独立预算，避免反复导入大图时耗尽内存。 */
function trim(previous: Draft[], next: Draft) {
  const seen = new Set(next.art?.sources.map((s) => s.asset))
  const pixels = new Set([...seen].map(pixelKey))
  const maps = floorBudget()
  maps(next)
  let cost = 0
  for (let i = previous.length - 1; i >= 0; i--) {
    cost += maps(previous[i])
    for (const { asset } of previous[i].art?.sources ?? []) {
      if (seen.has(asset)) continue
      seen.add(asset)
      // 保守计入像素缓存和 Base64 字符串。最近的一次修改始终可撤销。
      const id = pixelKey(asset)
      if (!pixels.has(id)) {
        cost += asset.width * asset.height * 4 + asset.pixels.length * 2
        pixels.add(id)
      }
      for (const clip of Object.values(asset.clips)) cost += 256 + clip.frames.length * 384
    }
    if (i < previous.length - 1 && (previous.length - i > 80 || cost > 32 * 1024 * 1024)) {
      previous.splice(0, i + 1)
      return
    }
  }
}

/** @brief 合并一次连续输入、一次拖动或同一笔画。撤销新建和导入时也能找回上一份作品。 */
export class History {
  private before: Draft[] = []
  private after: Draft[] = []
  private group?: string
  private state: Draft

  constructor(v: Draft) {
    this.state = readDraft(v)
    keepFloors(this.state)
  }

  get draft() {
    return this.state
  }
  get canUndo() {
    return this.before.length > 0
  }
  get canRedo() {
    return this.after.length > 0
  }

  /** @brief 当前合并组结束，下一次操作产生一个新的撤销点。 */
  split() {
    this.group = undefined
  }

  private install(next: Draft, group?: string) {
    if (!keepFloors(next, this.state) && same(next, this.state)) return false
    if (!group || this.group !== group) {
      this.before.push(this.state)
      trim(this.before, next)
    }
    this.state = next
    this.group = group
    this.after.length = 0
    return true
  }
  replace(v: Draft) {
    return this.install(readDraft(v))
  }
  edit(change: (d: Draft) => void, group?: string) {
    const next = readDraft(this.state)
    change(next)
    return this.install(readDraft(next), group)
  }
  move(redo: boolean) {
    this.split()
    const [from, to] = redo ? [this.after, this.before] : [this.before, this.after]
    const next = from.pop()
    if (!next) return false
    to.push(this.state)
    this.state = next
    return true
  }
}
