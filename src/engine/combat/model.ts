import type { Text } from '../i18n.ts'

/** @brief 单体魔法效果。治疗指向队友，伤害和饶恕值可同时作用于同一名敌人。 */
export type Effect = { damage?: number; heal?: number; mercy?: number }

/** @brief 角色的魔法配置，cost 表示所需 TP。 */
export type Skill = { name: string; cost: number; effect: Readonly<Effect> }

/** @brief 队员配置。hp 为当前生命，省略 maxHp 时视为满血。 */
export type Hero = {
  /** @brief 稳定 ID，合同行动引用它，不依赖名字或译文。 */
  id?: string
  name: string
  hp: number
  maxHp?: number
  attack: number
  defense?: number
  skills: readonly Skill[]
}

/** @brief 成员的稳定 ID 或队伍索引。 */
export type MemberRef = string | number
/** @brief 行动结算上下文，round 从零开始。 */
export interface ActContext {
  round: number
  actor: number
  helpers: readonly number[]
  party: readonly Readonly<HeroState>[]
  enemies: readonly Readonly<EnemyState>[]
}

/** @brief 可编程行动。默认使用固定饶恕值，执行时可按当前角色和目标状态返回修正值。 */
export interface Act {
  name: string
  mercy: number
  hint?: string
  /** @brief 限定发起者。 */
  by?: MemberRef
  /** @brief 合同行动预定队友的本轮指令，all 需要全员存活且空闲。 */
  helpers?: 'all' | readonly MemberRef[]
  /** @brief 预留的 TP，在实际行动时扣除。 */
  cost?: number
  perform?: (
    actor: Readonly<HeroState>,
    target: Readonly<EnemyState>,
    context: Readonly<ActContext>,
  ) => { mercy?: number; damage?: number; message?: Text }
}

/** @brief 敌人配置。每名敌人拥有独立的交互列表及饶恕增量。 */
export type Enemy = { name: string; hp: number; acts: readonly Act[] }

/** @brief 可消耗的单体恢复道具。 */
export type Item = { name: string; count: number; heal: number }

/** @brief 战斗中的队员，生命为零时跳过选令，可由治疗复活。 */
export type HeroState = Hero & { maxHp: number; defending: boolean }

/** @brief 战斗中的敌人，生命归零或被饶恕后离场。 */
export type EnemyState = Enemy & { maxHp: number; mercy: number; spared: boolean }

/**
 * @brief 所有索引从零开始。治疗目标为队员，其余目标为敌人，防御忽略目标。
 * @details index 分别指对应敌人的交互、当前角色的魔法或背包道具。
 */
export type Command =
  | { kind: 'attack' | 'spare' | 'defend'; target: number }
  | { kind: 'act' | 'magic' | 'item'; target: number; index: number }

/** @brief 已选但尚未执行的行动，actor 是队员的固定位置。 */
export interface Plan {
  readonly actor: number
  readonly command: Readonly<Command>
  readonly helpers: readonly number[]
  readonly cost: number
}

/** @brief 选令、敌方弹幕、胜利或失败。 */
export type CombatPhase = 'plan' | 'wave' | 'won' | 'lost'
