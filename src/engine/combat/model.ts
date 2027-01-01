import type { SaveValue } from '../events/memory.ts'
import type { EnemyMove } from './agent.ts'
import type { EnemyStrategy } from '../encounter/model.ts'
import type { EnemyLife } from '../encounter/events.ts'
import type { Cancel } from '../events/lifetime.ts'
import type { AttackPattern } from '../encounter/timing.ts'
import type { Text } from '../i18n.ts'

/** @brief 可按项目或遭遇指定的战斗规则。未指定时保持基础规则。 */
export interface BattleRules {
  /** @brief 黑暗战。默认防御给 2 TP，普攻奖励按准确度折算到 1 或 2。普通擦弹不产生收益。 */
  darkness?: boolean
  /** @brief 普攻命中时 true 按时机获得 2 到 6 TP，数字指定固定值。 */
  attackTP?: boolean | number
  /** @brief 每次防御的固定收益，默认 16。 */
  defendTP?: number
  /** @brief 受击后获得的 TP，默认 2。 */
  hitTP?: number
  /** @brief 允许后续队员使用同一轮防御和道具提供的 TP，默认开启。 */
  immediateTP?: boolean
  /** @brief 分批延后结算。未列出的种类最先，同组保持玩家的选令次序。魔法中的安抚可用 pacify 单独指定。 */
  defer?: readonly (readonly (Command['kind'] | 'pacify')[])[]
  /** @brief 同步推进队员的攻击条。省略时每个人独立开始计时。 */
  timing?: AttackPattern
  /** @brief 战斗框展开、收回的秒数。过场内没有弹幕判定。 */
  transition?: import('../encounter/transition.ts').WaveTransition
  /** @brief 倒下后多少个敌方回合起身，零表示只能使用治疗。 */
  downTurns?: number
}

/** @brief 在敌方回合结束时结算。重复施加相同 id 会刷新数值与持续时间。 */
export interface BattleStatus {
  id: string
  name: string
  turns: number
  /** @brief 暂停持续时间的倒数，直至刷新或解除。每波恢复、持续伤害和护盾吸收仍然生效。 */
  sustain?: boolean
  attack?: number
  defense?: number
  shield?: number
  /** @brief 每波结束治疗，负数表示持续伤害。 */
  regen?: number
  /** @brief 净化时移除此状态。 */
  harmful?: boolean
  /** @brief 暂停饶恕、安眠或两种离场方式。已有进度与疲惫不丢失，同名状态刷新或到期后重算。 */
  seal?: 'spare' | 'pacify' | 'peace'
  /** @brief 在敌方生效。最后施加的清醒或疲惫覆盖自然疲惫，解除后还原。阶段限制始终优先。 */
  awareness?: 'awake' | 'tired'
  /** @brief 在敌方生效。跳过选招并暂停后续发射，场上已有弹体和原来的计时不受影响。 */
  pause?: boolean
}

/** @brief 法术效果。治疗自动指向友方。纯增益使用 ally 指定友方。 */
export interface Effect {
  damage?: number
  heal?: number
  mercy?: number
  fatigue?: number
  pacify?: boolean
  freeze?: boolean
  ally?: boolean
  all?: boolean
  /** @brief 命中时移除目标上指定编号的状态，先移除再施加本次的新状态。 */
  dispel?: string
  status?: Readonly<BattleStatus>
  cleanse?: boolean
  element?: string
}

/** @brief 行动可同时作用于敌人和全队。返回值会在提交前校验。 */
export interface ActEffect {
  mercy?: number
  damage?: number
  fatigue?: number
  /** @brief 命中时移除目标上指定编号的状态，先移除再施加本次的新状态。 */
  dispel?: string
  status?: Readonly<BattleStatus>
  boostParty?: Readonly<BattleStatus>
  healParty?: number
  message?: Text
}

/** @brief 角色的魔法配置，cost 表示所需 TP。 */
export type Skill = { name: string; cost: number; effect: Readonly<Effect>; hint?: string }

/** @brief 队员配置。hp 为当前生命，省略 maxHp 时视为满血。 */
export type Hero = {
  /** @brief 暂在后备席。保留生命与状态，不参与选令、受击和回合计时。 */
  reserve?: boolean
  /** @brief 加法叠加至全队的擦弹范围、TP、时间奖励。 */
  grazeBonus?: import('../arena/bonuses.ts').GrazeBonus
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

/** @brief 选择行动时被阻止的首要原因。队员使用稳定下标。顺序问题指延后结算的 TP 尚不可用。 */
export type ActObstacle =
  | { readonly reason: 'condition' | 'missing' | 'sequence' }
  | { readonly reason: 'reserve' | 'down' | 'busy'; readonly helper: number }
  | { readonly reason: 'tp'; readonly needed: number }
/** @brief 行动结算上下文，round 从零开始。 */
export interface ActContext {
  /**
   * @brief 读取本场战斗中一位敌人实例的记忆副本。默认读目标，未知键或索引返回 undefined。
   * @details Combat 会在条件与执行上下文中传入此函数。手写上下文和旧适配器可以省略。
   */
  readMemory?: (key: string, enemy?: number) => SaveValue | undefined
  /** @brief 当前指令携带的可序列化参数，例如小游戏成绩或先前选择的符号。 */
  data?: SaveValue
  target: number
  round: number
  actor: number
  helpers: readonly number[]
  party: readonly Readonly<HeroState>[]
  enemies: readonly Readonly<EnemyState>[]
}

/** @brief 行动条件只读选令和执行两次都能观察到的数据，不读取小游戏成绩或预订的帮手。 */
export type ActCheck = Readonly<Omit<ActContext, 'helpers' | 'data'>>

/** @brief 可编程行动。默认使用固定饶恕值，执行时可按当前角色和目标状态返回修正值。 */
export interface Act {
  /** @brief 同一敌人内唯一的稳定标识，供菜单前置事件、已执行的战报和决策规则引用。 */
  id?: string
  name: string
  mercy: number
  hint?: string
  /** @brief 无副作用的同步条件，预览与实际执行分别检查。执行时失效将跳过本次行动，保留资源。 */
  when?: (actor: Readonly<HeroState>, target: Readonly<EnemyState>, context: ActCheck) => boolean
  /** @brief 条件未满足时，保留灰色选项并展示本提示。省略则隐藏该行，原有行动索引保持不变。 */
  lockedHint?: string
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
  ) => ActEffect
}

/** @brief 指定敌方实例登场时的进度，适合援军、战斗重逢和分阶段练习。未经过的事件不会补发。 */
export interface EnemyOpening {
  /** @brief 从 0 起算。等于门槛数时为末段。 */
  stage?: number
  /** @brief 在当前阶段已完成的回合数。必须小于本阶段时限。 */
  stageTurns?: number
  /** @brief 当前 HP 必须在本阶段下限与配置的满血值之间。 */
  hp?: number
  /** @brief 当前进度不能高于本阶段的饶恕上限。 */
  mercy?: number
  /** @brief 已积累的疲劳值。存在阶段锁时依旧无法安眠。 */
  fatigue?: number
}

/** @brief 敌人配置。每名敌人拥有独立的交互列表及饶恕增量。 */
export interface Enemy {
  /** @brief 候场中的敌人不选招、不占用屏幕位置，不计算胜负和招募。 */
  reserve?: boolean
  id?: string
  tags?: readonly string[]
  seed?: number
  /** @brief 实例装配入口。临时效果应绑定 life.scope，离场时自动撤销。 */
  setup?: (life: EnemyLife) => void | Cancel
  /** @brief 逐实例自定义策略，优先于 moves 和遭遇策略。 */
  brain?: EnemyStrategy
  moves?: readonly EnemyMove[]
  /** @brief 引用 Project.recruits 的物种 ID。省略则不参与招募。 */
  recruit?: string
  name: string
  hp: number
  defense?: number
  acts: readonly Act[]
  /** @brief 未满时尝试饶恕可获得的进度，默认 0。达到 100 后由下一次饶恕正式离场。 */
  spareGain?: number
  /** @brief 入场时的增益与限制。候场者只在部署后开始计回合。 */
  openingStatuses?: readonly Readonly<BattleStatus>[]
  /** @brief 仅设置此刻的数值。当前状态请用 openingStatuses 单独指定。 */
  opening?: Readonly<EnemyOpening>
  /** @brief 未满时的反应。与行动共享上下文、伤害和阶段规则。返回 mercy 会覆盖固定增量。 */
  onRefuse?: Act['perform']
  /** @brief 受击后进入疲惫的剩余生命比例。默认一半，false 禁用按血量疲惫。 */
  tiredAt?: number | false
  /** @brief 通过行动累积的疲劳阈值，默认 100。 */
  fatigueLimit?: number
  /** @brief 当前阶段的生命下限和饶恕上限。每波结束最多解锁一层。 */
  gates?: readonly PhaseGate[]
  /** @brief 对普攻、技能或行动的伤害作出响应。 */
  react?: (attack: Readonly<Strike>) => Reaction | undefined
}

/**
 * @brief 每波至多跨一关。先结算持续效果，再检查最短回合和生命、饶恕、时限中的任意触发条件。
 * @details hp 严格递减且至少为 1，mercy 严格递增且至多为 99。回合数从进入此阶段起算。
 */
export interface PhaseGate {
  hp: number
  mercy: number
  rounds?: number
  name?: string
  /** @brief 达到此回合时即使两条路线都未达标也转阶段。不得小于 rounds，省略则不设时限。 */
  timeout?: number
  /** @brief 跨越门槛后先解除指定状态，再施加新状态。新状态从下一波开始计时。 */
  dispel?: string
  status?: Readonly<BattleStatus>
}

/** @brief 跨越阶段时的不可变快照。三个判定独立保存，同回合同时达标时不丢失任何一种原因。 */
export interface PhaseCrossing {
  readonly previous: number
  readonly phase: number
  readonly turns: number
  readonly hp: number
  readonly mercy: number
  readonly byHp: boolean
  readonly byMercy: boolean
  readonly byTimeout: boolean
}

/** @brief 受击前信息。power 已应用攻防，尚未应用护盾和阶段锁。 */
export interface Strike {
  target: Readonly<EnemyState>
  attacker: Readonly<HeroState>
  plan: Plan
  quality: number
  power: number
  round: number
  element?: string
}

/** @brief 闪避，或覆写本次实际伤害并提供战报。 */
export interface Reaction {
  dodge?: boolean
  power?: number
  message?: Text
}

/** @brief 记录离场原因，供剧情、战利品与招募判定。 */
export type Resolution = 'spared' | 'pacified' | 'frozen' | 'defeated'

/** @brief 消耗品。战斗时支持群体治疗、复活限制、净化及 TP 回复。 */
export interface Item {
  /** @brief 跨版本稳定编号。同一目录全有或全无，启用时存档可跟随重排。 */
  id?: string
  name: string
  /** @brief 材料与消耗品共用容量，可交易和寄存。重要物品不占容量。材料与重要物品无法直接消耗。 */
  kind?: 'supply' | 'key' | 'material'
  /** @brief 限定随身携带，不接受手动寄存或溢出转存。 */
  pocketOnly?: boolean
  /** @brief 道具说明，支持 @词条。 */
  hint?: string
  count: number
  /** @brief 战斗回复量。纯 TP、净化或仅地图使用的道具设为 0。 */
  heal: number
  /** @brief 探索时回复量。省略沿用 heal，显式 0 表示不能在地图上治疗。 */
  fieldHeal?: number
  all?: boolean
  reviveOnly?: boolean
  cleanse?: boolean
  tp?: number
}

/** @brief 战斗中的队员，生命为零时跳过选令，可由治疗复活。 */
export type HeroState = Hero & {
  maxHp: number
  defending: boolean
  down: number
  statuses: readonly BattleStatus[]
}

/** @brief 战斗中的敌人，生命归零或被饶恕后离场。 */
export type EnemyState = Enemy & {
  maxHp: number
  mercy: number
  spared: boolean
  outcome?: Resolution
  fatigue: number
  tired: boolean
  /** @brief 已因生命或疲劳达到疲惫条件。临时清醒时仍为真。 */
  exhausted?: boolean
  stage: number
  stageTurns: number
  /** @brief 最近一次跨阶段的原因。供后续选招、演出与分支查询。 */
  crossing?: PhaseCrossing
  statuses: readonly BattleStatus[]
}

/**
 * @brief 所有索引从零开始。治疗目标为队员，其余目标为敌人，防御忽略目标。
 * @details index 分别指对应敌人的交互、当前角色的魔法或背包道具。
 */
export type Command = { data?: SaveValue } & (
  | { kind: 'attack' | 'spare' | 'defend'; target: number }
  | { kind: 'act' | 'magic' | 'item'; target: number; index: number }
)

/** @brief 已选但尚未执行的行动，actor 是队员的固定位置。 */
export interface Plan {
  readonly actor: number
  readonly command: Readonly<Command>
  readonly helpers: readonly number[]
  readonly cost: number
}

/** @brief 单个目标上发生的效果。下标保持初始位置，amount 是非负变化量。 */
export interface BattleChange {
  side: 'party' | 'enemy'
  target: number
  kind:
    | 'damage'
    | 'miss'
    | 'dodge'
    | 'heal'
    | 'tired'
    | 'wake'
    | 'mercy'
    | 'status'
    | 'shield'
    | 'defend'
    | 'rise'
    | 'phase'
    | Resolution
  amount: number
  /** @brief 此次状态变更翻转了饶恕许可。用于命中前倒推显示，省略表示不变。 */
  toggledSpare?: true
}

/** @brief 这一击引起的状态净变化。两张状态表相互独立，复活前的倒地倒数可用于倒放。 */
export interface ConditionChange {
  readonly side: 'party' | 'enemy'
  readonly index: number
  readonly previous: readonly Readonly<BattleStatus>[]
  readonly current: readonly Readonly<BattleStatus>[]
  readonly down?: Readonly<{ from: number; to: number }>
}

/** @brief 一条已结算的指令，包含每个目标的独立表现事件。 */
export interface ActionResult {
  /** @brief 结算时条件不再成立等造成的无效行动，保留资源。命中后被闪避或吸收不在此列。 */
  blocked?: 'condition' | 'gone' | 'full' | 'awake' | 'sealed' | 'no-effect'
  /** @brief 真正执行的行动 ID。条件失效、目标离场或行动未提供 ID 时省略。 */
  act?: string
  /** @brief 实际执行时在同一行动内合并，未变更则省略。动画通过 action:cue 在命中时读取。 */
  conditions?: readonly ConditionChange[]
  plan: Plan
  message: Text
  changes: readonly BattleChange[]
  cost: number
  gain: number
}

/** @brief 选令、敌方弹幕、胜利或失败。 */
export type CombatPhase = 'plan' | 'wave' | 'won' | 'lost'
