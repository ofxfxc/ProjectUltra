/** @file 用微型剧本快照保存编辑历史，播放器和二进制素材不进入草稿。 */
import { readDraft, type Draft, type Brush, type Score } from '../project/draft.ts'

/** @brief 单次选中与连续笔画都不得跨过八拍边界。 */
export function paint(w: Score, col: number, row: number, brush: Brush) {
  if (!Number.isInteger(col) || !Number.isInteger(row) || col < 0 || row < 0 || col >= 8 || row >= 8)
    return
  const s = w.columns[col]
  w.columns[col] = s.slice(0, row) + brush + s.slice(row + 1)
}

/** @brief 合并一次连续输入、一次拖动或同一笔画。撤销新建和导入时也能找回上一份作品。 */
export class History {
  private before: Draft[] = []
  private after: Draft[] = []
  private group?: string
  private state: Draft

  constructor(v: Draft) {
    this.state = readDraft(v)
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
    if (JSON.stringify(next) === JSON.stringify(this.state)) return false
    if (!group || this.group !== group) {
      this.before.push(this.state)
      if (this.before.length > 80) this.before.shift()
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
