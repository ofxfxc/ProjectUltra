/** @file 只做招式筛选和抽签。意图执行、冷却、次数和事件由所属敌人提交。 */
import { synchronous } from '../events/diagnostics.ts'
import type { BattleStatus } from './model.ts'
import type { EnemyTurn } from '../encounter/model.ts'
import type { EnemyMove } from './agent.ts'

/** @brief 条件评估时由作者标出的事实。没有上一波等情况下 value 可缺失。 */
export interface MoveObservation {
  readonly id: string
  readonly value: number | string | boolean | undefined
  readonly matched: boolean
}

/** @brief 只在本次选招检查期间可用。每个招式最多记录 32 项，超出或延迟记录不影响决策。 */
export type MoveProbe = (id: string, value: MoveObservation['value'], matched: boolean) => void

/** @brief 选招时一个候选的快照。未通过条件时不计算权重，冷却单位为完整回合。 */
export interface MoveRating {
  readonly id: string
  readonly priority: number
  readonly cooldown: number
  readonly used: number
  readonly limit?: number
  readonly weight?: number
  readonly observations?: readonly MoveObservation[]
  readonly blocked?: 'spent' | 'cooldown' | 'condition' | 'weight' | 'priority'
}

/** @brief 一次独立的抽签。rolled 是原抽选，move 是重定向后的选项。均可能为空。 */
export interface MoveDecision {
  readonly round: number
  readonly choices: readonly MoveRating[]
  /** @brief 暂停出手的状态快照。此时 choices 为空，没有运行任何条件或抽签。 */
  readonly pausedBy?: Readonly<BattleStatus>
  readonly rolled?: string
  readonly move?: string
}

/** @internal 数值和函数权重共用校验。所有条件先判，再按原顺序各读一次权重。 */
export function drawMove(ctx: EnemyTurn, moves: readonly EnemyMove[]): MoveDecision {
  const { agent, round } = ctx
  const choices: MoveRating[] = moves.map(({ id, priority = 0, when, limit }) => {
    const used = agent.timesUsed(id)
    const cooldown = agent.cooldown(id)
    let blocked: MoveRating['blocked']
    let samples: MoveObservation[] | undefined
    if (limit !== undefined && used >= limit) blocked = 'spent'
    else if (cooldown) blocked = 'cooldown'
    else if (when) {
      let open = true
      try {
        const allowed = when(ctx, (id, value, matched) => {
          if (
            !open ||
            (samples?.length ?? 0) >= 32 ||
            typeof id !== 'string' ||
            typeof matched !== 'boolean'
          )
            return
          if (
            value !== undefined &&
            typeof value !== 'boolean' &&
            typeof value !== 'string' &&
            !Number.isFinite(value)
          )
            return
          ;(samples ??= []).push(
            Object.freeze({
              id: id.slice(0, 120),
              value: typeof value === 'string' ? value.slice(0, 192) : value,
              matched,
            }),
          )
        })
        synchronous(allowed)
        if (!allowed) blocked = 'condition'
      } finally {
        open = false
      }
    }
    return {
      id,
      priority,
      cooldown,
      used,
      limit,
      blocked,
      ...(samples && { observations: Object.freeze(samples) }),
    }
  })
  let best = -Infinity
  for (const [i, item] of choices.entries()) {
    if (item.blocked) continue
    const source = moves[i].weight
    const weight = typeof source === 'function' ? source(ctx) : (source ?? 1)
    synchronous(weight)
    if (!Number.isFinite(weight) || weight < 0) throw new RangeError('招式权重无效 ' + item.id)
    choices[i] = { ...item, weight, blocked: weight ? undefined : 'weight' }
    if (weight > 0) best = Math.max(item.priority, best)
  }
  for (const [i, item] of choices.entries()) {
    if (!item.blocked && item.priority < best) choices[i] = { ...item, blocked: 'priority' }
    Object.freeze(choices[i])
  }
  const rolled = agent.dice.pick(choices, (c) => (c.blocked ? 0 : c.weight!))?.id
  return Object.freeze({ round, choices: Object.freeze(choices), rolled, move: rolled })
}
