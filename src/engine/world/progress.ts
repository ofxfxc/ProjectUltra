import type { StoryFacts } from './events.ts'
import { synchronous } from '../events/diagnostics.ts'
import type { Reward } from '../campaign.ts'
import type { Condition, Event, Gate, Verdict } from './model.ts'

interface Hooks {
  revision: () => number
  read: StoryFacts['read']
  fault: (error: unknown) => void
  submit: (action: Event, verdict: Verdict | undefined, commit: (event: Event) => void) => void
  after: (action: Event, verdict?: Verdict) => void
}

/** @brief 同一故事实例共享的标记和整数变量。物品奖励交由宿主处理。 */
export class Progress {
  private edits = 0
  get revision() {
    return this.edits + (this.hooks?.revision() ?? 0)
  }
  private readonly facts: StoryFacts
  private readonly hooks?: Hooks
  readonly flags: Set<string>
  readonly variables: Map<string, number>
  private readonly grant: (reward: Reward) => void

  /** @brief 建立独立的进度，变量可使用任意字符串键。 */
  constructor(
    grant: (reward: Reward) => void,
    flags: string[] = [],
    variables: Record<string, number> = {},
    hooks?: Hooks,
  ) {
    this.grant = grant
    this.hooks = hooks
    this.facts = {
      has: (name) => this.flags.has(name),
      value: (name) => this.variables.get(name) ?? 0,
      read: (space, key) => this.hooks?.read(space, key),
    }
    this.flags = new Set(flags)
    this.variables = new Map(Object.entries(variables))
  }

  /** @brief 同时检查标记与变量，未配置条件时可直接进入。 */
  allows(event: Gate) {
    if (event.requires && !this.flags.has(event.requires)) return false
    if (event.unless && this.flags.has(event.unless)) return false
    return !event.when || this.matches(event.when)
  }

  private matches(c: Condition): boolean {
    if ('test' in c) {
      try {
        const ok = c.test(this.facts)
        synchronous(ok)
        return ok === true
      } catch (error) {
        this.hooks?.fault(error)
        return false
      }
    }
    if ('flag' in c) return this.flags.has(c.flag)
    if ('all' in c) return c.all.every((child) => this.matches(child))
    if ('any' in c) return c.any.some((child) => this.matches(child))
    if ('not' in c) return !this.matches(c.not)
    const v = this.variables.get(c.variable) ?? 0
    return (c.min === undefined || v >= c.min) && (c.max === undefined || v <= c.max)
  }

  /** @brief 结算一个事件。verdict 仅在战斗胜利时有值。 */
  apply(action: Event, verdict?: Verdict, admit?: (event: Event) => boolean) {
    if (this.hooks) this.hooks.submit(action, verdict, (event) => this.commit(event, verdict, admit))
    else this.commit(action, verdict, admit)
  }

  private commit(event: Event, verdict?: Verdict, admit?: (event: Event) => boolean) {
    for (const [name, amount] of Object.entries(event.add ?? {})) {
      if (!Number.isSafeInteger(amount)) throw new RangeError('剧情变量增量必须是整数 ' + name)
    }
    if (admit && !admit(event)) return
    this.edits++
    if (event.clear) this.flags.delete(event.clear)
    if (event.set) this.flags.add(event.set)
    if (verdict) {
      if (verdict.frozen && event.onFreeze) this.flags.add(event.onFreeze)
      if (verdict.pacified && event.onPacify) this.flags.add(event.onPacify)
      const result = verdict.spared ? event.onSpare : event.onDefeat
      if (result) this.flags.add(result)
    }
    for (const [name, amount] of Object.entries(event.add ?? {})) {
      const next = (this.variables.get(name) ?? 0) + amount
      this.variables.set(
        name,
        Math.max(Number.MIN_SAFE_INTEGER, Math.min(Number.MAX_SAFE_INTEGER, next)),
      )
    }
    if (event.reward) this.grant(event.reward)
    this.hooks?.after(event, verdict)
  }
}
