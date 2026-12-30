/** @file A* 的索引最小堆。同一个墙角只入堆一次，已在堆内的节点可原位降低优先值。 */

/** @internal 堆从 1 起算。索引 0 表示尚未访问，−1 表示已展开。 */
export class Frontier {
  private readonly indices: Int32Array
  private readonly at: Int32Array
  private readonly scores: Float64Array
  length = 0

  constructor(capacity: number) {
    this.indices = new Int32Array(capacity + 1)
    this.at = new Int32Array(capacity)
    this.scores = new Float64Array(capacity)
  }

  closed(id: number) {
    return this.at[id] < 0
  }

  private assign(pos: number, id: number) {
    this.indices[pos] = id
    this.at[id] = pos
  }

  /** @brief 只在调用方已确认代价降低时调用。 */
  lower(id: number, estimate: number) {
    this.scores[id] = estimate
    let child = this.at[id] || ++this.length
    while (child > 1) {
      const parent = child >> 1
      const above = this.indices[parent]
      if (this.scores[above] <= estimate) break
      this.assign(child, above)
      child = parent
    }
    this.assign(child, id)
  }

  take() {
    const id = this.indices[1]
    this.at[id] = -1
    const last = this.indices[this.length--]
    if (!this.length) return id
    const score = this.scores[last]
    let parent = 1
    while (2 * parent <= this.length) {
      let child = parent * 2
      if (child < this.length && this.scores[this.indices[child + 1]] < this.scores[this.indices[child]])
        child++
      const below = this.indices[child]
      if (score <= this.scores[below]) break
      this.assign(parent, below)
      parent = child
    }
    this.assign(parent, last)
    return id
  }
}
