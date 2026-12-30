/** @file 每个敌方实例有自己的局部记忆、确定性随机流、冷却与选招规则。 */
import { Dice } from '../events/dice.ts'
import { Memory } from '../events/memory.ts'
import { present } from './rules.ts'
import type { Combat } from '../combat.ts'
import type { EnemyTurn, Intent } from '../encounter/model.ts'

/** @brief 单个招式的候选条件、相对权重与冷却。cooldown 为再次可用前跳过的完整回合数。 */
export interface EnemyMove {
  id: string
  when?: (ctx: EnemyTurn) => boolean
  weight?: number | ((ctx: EnemyTurn) => number)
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
  get lastMove() {
    return this.previous
  }
  /** @brief 返回下一次可选该招式前还需跳过的轮数。 */
  cooldown(id: string) {
    return Math.max(0, (this.ready.get(id) ?? 0) - this.combat.round)
  }

  /** @brief 不改变原招式表。无符合条件的候选或权重全为零时返回空值。 */
  choose(ctx: EnemyTurn) {
    if (!this.active) return
    const candidates =
      this.state.moves?.filter((m) => !this.cooldown(m.id) && (!m.when || m.when(ctx))) ?? []
    const move = this.dice.pick(candidates, (m) =>
      typeof m.weight === 'function' ? m.weight(ctx) : (m.weight ?? 1),
    )
    if (!move) return
    const result = typeof move.intent === 'function' ? move.intent(ctx) : move.intent
    if (result) {
      this.ready.set(move.id, this.combat.round + (move.cooldown ?? 0) + 1)
      this.previous = move.id
    }
    return result
  }
}
