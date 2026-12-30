/** @file 可随机访问的出场顺序。调用者持有当前位置，事件、NPC、动画、敌人的进度互不依赖。 */
import { Dice } from '../events/dice.ts'

/** @brief loop 顺序播放，pingPong 来回换向且不重复端点，shuffle 每轮无放回，random 每次独立抽取。 */
export const playlistOrders = ['loop', 'pingPong', 'shuffle', 'random'] as const
/** @brief 可序列化的选取顺序，供通用序列和编辑器共用。 */
export type PlaylistOrder = (typeof playlistOrders)[number]

/**
 * @brief 按编号还原指定一步，不需要重放先前所有步骤，也不会推进战斗或事件总线的随机数流。
 * @details 数组在构造时浅拷贝。同一内容的多个条目仍是不同位置，可用于增加其比重。
 * 调用者可用已执行次数、房间访问次数或节拍作下标。保存状态只需要保留该下标与原配置。
 */
export class Playlist<T> {
  readonly entries: readonly T[]
  readonly order: PlaylistOrder
  readonly seed: number
  private last?: { round: number; indices: readonly number[] }

  /** @brief 至少一项。seed 是 0 到 2³²−1 之间的整数。 */
  constructor(entries: readonly T[], order: PlaylistOrder = 'loop', seed = 1) {
    if (!entries.length || !playlistOrders.includes(order)) throw new RangeError('序列或播放顺序无效')
    this.entries = Object.freeze(entries.slice())
    this.order = order
    this.seed = new Dice(seed).state
  }

  private stream(round: number) {
    // 高位也参与定位，长时运行时不会每 2³² 步直接归零。
    return new Dice(
      (this.seed +
        Math.imul(round, 0x9e3779b1) +
        Math.imul(Math.floor(round / 0x100000000), 0x85ebca6b)) >>>
        0,
    )
  }
  private shuffle(round: number) {
    const n = this.entries.length
    if (this.last?.round === round) return this.last.indices
    const deal = (key: number) => this.stream(key).shuffle(Array.from({ length: n }, (_, i) => i))
    // 两项时若坚持跨轮不重复，只能保持第一轮的顺序。三项以上只交换轮首两项，不改最后一项。
    const indices = deal(n === 2 ? 0 : round)
    if (n > 2 && round > 0) {
      const prev = this.last?.round === round - 1 ? this.last.indices : deal(round - 1)
      if (prev[n - 1] === indices[0]) {
        ;[indices[0], indices[1]] = [indices[1], indices[0]]
      }
    }
    this.last = { round, indices: Object.freeze(indices) }
    return indices
  }

  /** @brief 返回本步使用的原始下标，方便记录、解释或高亮界面中的对应条目。 */
  indexAt(step: number): number {
    if (!Number.isSafeInteger(step) || step < 0) throw new RangeError('序列下标需要非负整数')
    const n = this.entries.length
    if (n === 1) return 0
    if (this.order === 'random') return Math.floor(this.stream(step).roll() * n)
    if (this.order === 'pingPong') {
      const period = n * 2 - 2
      const at = step % period
      return at < n ? at : period - at
    }
    if (this.order === 'shuffle') return this.shuffle(Math.floor(step / n))[step % n]
    return step % n
  }

  /** @brief 无需消耗或前进。多次读取同一步得到同一项。 */
  at(step: number): T {
    return this.entries[this.indexAt(step)]
  }
}
