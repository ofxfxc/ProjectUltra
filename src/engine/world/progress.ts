import type { Reward } from '../campaign.ts'
import type { Condition, Event } from './model.ts'

/** @brief 同一故事实例共享的标记和整数变量。物品奖励交由宿主处理。 */
export class Progress {
  readonly flags: Set<string>
  readonly variables: Map<string, number>
  private readonly grant: (reward: Reward) => void

  /** @brief 建立独立的进度，变量可使用任意字符串键。 */
  constructor(
    grant: (reward: Reward) => void,
    flags: string[] = [],
    variables: Record<string, number> = {},
  ) {
    this.grant = grant
    this.flags = new Set(flags)
    this.variables = new Map(Object.entries(variables))
  }

  /** @brief 同时检查标记与变量，未配置条件时可直接进入。 */
  allows(event: { requires?: string; when?: Condition }) {
    if (event.requires && !this.flags.has(event.requires)) return false
    const c = event.when
    if (!c) return true
    const v = this.variables.get(c.variable) ?? 0
    return (c.min === undefined || v >= c.min) && (c.max === undefined || v <= c.max)
  }

  /** @brief 结算一个事件。spared 仅在战斗胜利时有值。 */
  apply(event: Event, spared?: boolean) {
    if (event.clear) this.flags.delete(event.clear)
    if (event.set) this.flags.add(event.set)
    if (spared !== undefined) {
      const result = spared ? event.onSpare : event.onDefeat
      if (result) this.flags.add(result)
    }
    for (const [name, amount] of Object.entries(event.add ?? {})) {
      if (!Number.isSafeInteger(amount)) throw new RangeError('剧情变量增量必须是整数 ' + name)
      const next = (this.variables.get(name) ?? 0) + amount
      this.variables.set(
        name,
        Math.max(Number.MIN_SAFE_INTEGER, Math.min(Number.MAX_SAFE_INTEGER, next)),
      )
    }
    if (event.reward) this.grant(event.reward)
  }
}
