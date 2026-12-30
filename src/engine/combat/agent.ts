/** @file 每个敌方实例有自己的局部记忆、确定性随机流、冷却与选招规则。 */
import { synchronous } from '../events/diagnostics.ts'
import { drawMove, type MoveDecision, type MoveProbe } from './moves.ts'
import { Dice } from '../events/dice.ts'
import { Memory } from '../events/memory.ts'
import { present } from './rules.ts'
import type { Combat } from '../combat.ts'
import type { EnemyTurn, Intent } from '../encounter/model.ts'

/** @brief 单个招式的候选条件、相对权重与冷却。cooldown 为再次可用前跳过的完整回合数。 */
export interface EnemyMove {
  id: string
  /** @brief 同步判断。可选地通过 observe 记录真实读数，调试器无需重跑条件。 */
  when?: (ctx: EnemyTurn, observe?: MoveProbe) => boolean
  weight?: number | ((ctx: EnemyTurn) => number)
  /** @brief 非零权重候选中，只有最高优先级参与加权抽取。未指定时为 0。 */
  priority?: number
  /** @brief 本次战斗可生成意图的次数。留空为不限，0 为禁用。 */
  limit?: number
  cooldown?: number
  intent: Intent | ((ctx: EnemyTurn) => Intent | undefined)
}

/** @brief 稳定的敌方实例。名称和模板可以重复，id 在本场战斗中唯一，离场后仍可查询结果。 */
export class EnemyAgent {
  readonly combat: Combat
  readonly index: number
  readonly id: string
  readonly memory = new Memory().space('self')
  readonly dice: Dice
  private readonly ready = new Map<string, number>()
  private readonly uses = new Map<string, number>()
  private decision?: MoveDecision
  private drawing = false
  private previous?: string
  constructor(combat: Combat, index: number, id: string, initial = combat.enemies[index]) {
    this.combat = combat
    this.index = index
    this.id = id
    this.dice = new Dice(initial.seed ?? ((index + 1) * 2654435761) >>> 0)
    const used = new Set<string>()
    for (const move of initial.moves ?? []) {
      const wait = move.cooldown ?? 0
      if (
        !move.id ||
        used.has(move.id) ||
        !Number.isSafeInteger(wait) ||
        wait < 0 ||
        !Number.isFinite(move.priority ?? 0) ||
        (move.limit !== undefined && (!Number.isSafeInteger(move.limit) || move.limit < 0)) ||
        (typeof move.weight === 'number' && (!Number.isFinite(move.weight) || move.weight < 0))
      )
        throw new RangeError('招式配置错误 ' + id + '/' + move.id)
      used.add(move.id)
    }
  }
  get state() {
    return this.combat.enemies[this.index]
  }
  get active() {
    return present(this.state)
  }
  /** @brief 暂停出手的首个状态，不影响 active、选敌、招募或该实例的事件作用域。 */
  get pausedBy() {
    return this.state.statuses.find((s) => s.pause)
  }
  /** @brief 是否在场并允许本次选招或继续发射。 */
  get canAttack() {
    return this.active && !this.pausedBy
  }
  get lastMove() {
    return this.previous
  }
  /** @brief 返回下一次可选该招式前还需跳过的轮数。 */
  cooldown(id: string) {
    return Math.max(0, (this.ready.get(id) ?? 0) - this.combat.round)
  }

  /** @brief 本实例在这场战斗中成功生成该招式意图的次数。 */
  timesUsed(id: string) {
    return this.uses.get(id) ?? 0
  }
  /** @brief 最近一次选招的只读记录。查询不会重新评估条件或推进随机流。 */
  get lastDecision() {
    return this.decision
  }
  /** @internal 记录此次停手的原因，保留上次真实招式、冷却、随机流及各招累计次数。 */
  recordPause() {
    const effect = this.pausedBy
    if (!effect) return
    const pausedBy = Object.freeze({ ...effect })
    this.decision = Object.freeze({ round: this.combat.round, choices: Object.freeze([]), pausedBy })
    return pausedBy
  }
  /**
   * @brief 每次只抽取一次。未生成意图时不计使用次数或冷却。
   * @param ctx 本实例的回合上下文。
   * @param select 可改选同层有效候选，返回空值取消本次出手。
   */
  choose(ctx: EnemyTurn, select?: (proposal: MoveDecision) => string | undefined) {
    if (!this.active) return
    if (ctx.agent !== this || this.drawing) throw Error('无效或重复选招 ' + this.id)
    if (this.recordPause()) return
    this.drawing = true
    try {
      const moves = this.state.moves ?? []
      const proposal = drawMove(ctx, moves)
      const id = select ? select(proposal) : proposal.rolled
      synchronous(id)
      this.decision = id === proposal.move ? proposal : Object.freeze({ ...proposal, move: id })
      if (id === undefined) return
      const index = proposal.choices.findIndex((m) => m.id === id && !m.blocked)
      if (index < 0) throw RangeError('招式不可用 ' + id)
      const move = moves[index]
      const result = typeof move.intent === 'function' ? move.intent(ctx) : move.intent
      synchronous(result)
      if (result) {
        this.ready.set(id, this.combat.round + (move.cooldown ?? 0) + 1)
        this.uses.set(id, this.timesUsed(id) + 1)
        this.previous = id
      }
      return result
    } finally {
      this.drawing = false
    }
  }
}
