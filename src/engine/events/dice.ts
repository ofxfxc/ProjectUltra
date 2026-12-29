/** @file 可复现的游戏抽样。与弹幕、绘制使用的随机流分离。 */

/** @brief 给事件、掉落或选招分配独立的确定性随机流。保存 state 即可恢复。 */
export class Dice {
  private value = 0
  constructor(seed = 1) {
    this.state = seed
  }
  get state() {
    return this.value
  }
  set state(seed: number) {
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff)
      throw new RangeError('无效的随机种子')
    this.value = seed
  }
  /** @brief 生成区间 [0,1) 内的均匀样本。整数运算符合 JS 的 32 位语义。 */
  roll() {
    let x = (this.value = (this.value + 0x6d2b79f5) >>> 0)
    x = Math.imul(x ^ (x >>> 15), x | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
  /** @brief 0 和 1 不消耗样本。 */
  chance(probability: number) {
    if (!(probability >= 0 && probability <= 1)) throw new RangeError('概率必须在 0 到 1 之间')
    return probability === 1 || (probability > 0 && this.roll() < probability)
  }
  /** @brief 返回无放回的洗牌副本，不改原数组。 */
  shuffle<T>(items: readonly T[]): T[] {
    const result = items.slice()
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(this.roll() * (i + 1))
      const t = result[j]
      result[j] = result[i]
      result[i] = t
    }
    return result
  }
  /** @brief 按相对权重抽取一个结果。没有正权重时返回 undefined。 */
  pick<T>(choices: readonly T[], weight: (value: T, index: number) => number = () => 1): T | undefined {
    const weights = choices.map(weight)
    let total = 0
    for (const n of weights) {
      total += n
      if (n < 0 || !Number.isFinite(total)) throw new RangeError('权重无效')
    }
    if (!total) return
    let r = this.roll() * total
    for (let i = 0; i < choices.length; i++) {
      r -= weights[i]
      if (r < 0) return choices[i]
    }
    return choices[weights.reduce((prev, n, i) => (n > 0 ? i : prev), 0)]
  }
}
