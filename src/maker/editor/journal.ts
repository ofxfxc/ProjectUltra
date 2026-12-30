/** @file 轻量编辑器的本地撤销栈。版本含选择位置，仅合并同一笔拖动或连续输入。 */

/** @brief 存储已通过领域校验的独立快照。选择操作不清空重做，内容修改后才截断。 */
export class Journal<T> {
  protected state: T
  private past: T[] = []
  private future: T[] = []
  private group?: string

  constructor(initial: T) {
    this.state = initial
  }

  get canUndo() {
    return this.past.length > 0
  }
  get canRedo() {
    return this.future.length > 0
  }
  split() {
    this.group = undefined
  }

  undo(redo = false) {
    const [from, to] = redo ? [this.future, this.past] : [this.past, this.future]
    const next = from.pop()
    if (!next) return false
    to.push(this.state)
    this.state = next
    this.split()
    return true
  }

  protected commit(next: T, group?: string) {
    if (!group || group !== this.group) {
      if (this.past.length >= 80) this.past.shift()
      this.past.push(this.state)
    }
    this.future = []
    this.group = group
    this.state = next
    return true
  }
}
