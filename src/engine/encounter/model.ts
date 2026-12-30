import type { CastTiming } from './cast.ts'
import type { EnemyAgent } from '../combat/agent.ts'
import type { Encounter } from '../encounter.ts'
import type { Cancel } from '../events/lifetime.ts'
import type { CommandSource } from './tree.ts'
import type { RetryAid } from './retry.ts'
import type { MenuScript } from './menu.ts'
import type { ArenaOptions, Contact } from '../arena.ts'
import type {
  ActObstacle,
  BattleRules,
  Combat,
  Command,
  Enemy,
  EnemyState,
  BattleStatus,
} from '../combat.ts'
import type { Text } from '../i18n.ts'

/** @brief 每次进入敌方回合都创建新波次，以隔离发射计数器。 */
export type WaveFactory = (round: number, combat: Combat, agent?: EnemyAgent) => ArenaOptions

/** @brief 一个练习情境中的选令阶段。按真实出手顺序填写，未指定的空闲队员自动防御。 */
export interface PracticeTurn {
  /** @brief 本轮计划开始前调动参战者，使用与正式战斗相同的原子校验。 */
  lineup?: import('../combat.ts').Deployment
  commands?: readonly Command[]
  /** @brief 攻击时机。省略时按满分，数组按队员原始下标索引。 */
  quality?: number | readonly number[]
}

/**
 * @brief 用敌人实际选招逻辑生成合击或阶段变体。仅作为练习目录的附加项，不改变正式轮换。
 * @details 从新战斗开始按顺序结算指令，跳过前面回合的弹幕，只模拟最后一回合的攻击。
 */
export interface PracticeScenario {
  /** @brief 通过 Encounter.rehearse 启用跳过回合的行动、换阵、选招、离场、阶段与回合事件。 */
  reactive?: boolean
  name: string
  /** @brief 默认首回合全员防御。 */
  turns?: readonly PracticeTurn[]
  /** @brief 可选的上波报告，用于复现依赖接触统计的策略分支。 */
  previous?: WaveReport
}

/** @brief 一次遭遇的数据。波次默认循环，也可以由工厂按敌人的状态选择。 */
export interface EncounterSpec {
  enemies: Enemy[]
  waves: WaveFactory[]
  /** @brief 可选的波次名，顺序与 waves 对应，可使用翻译键。 */
  waveNames?: readonly string[]
  /** @brief 附加的实战情境，排列在所有单独波次之后。 */
  scenarios?: readonly PracticeScenario[]
  /** @brief 选择每个实例的默认波次。shared 兼容原有整队共用单个攻击的关卡。 */
  wavePolicy?: 'individual' | 'shared'
  /** @brief 对选出的意图进行组队、互相支援或整体改写。 */
  coordinate?: (team: TeamTurn) => readonly AttackIntent[]
  /** @brief 开场注册本关规则，返回清理函数。 */
  setup?: (battle: Encounter) => void | Cancel
  /** @brief 逐个处理未配置 brain 或 moves 的在场敌人。 */
  strategy?: EnemyStrategy
  /** @brief 选令期可按时间扰动按钮或发射菜单弹幕。 */
  menu?: MenuScript
  /** @brief 自定义顶层与任意深度子菜单。省略时使用六项内置命令。 */
  commands?: CommandSource
  /** @brief 剧情战败选项，默认不提供援助。 */
  retryAid?: RetryAid
  /** @brief 按失败次数选取台词，超出范围时使用最后一句。 */
  defeatLines?: readonly string[]
  tp?: number
  rules?: BattleRules
  /** @brief 选择指令时显示的场景文案。 */
  flavor?: string
  /** @brief 开启首领配乐。 */
  boss?: boolean
  /** @brief 可选的场景资源标识，供绘图钩子分派。 */
  art?: string
  /** @brief 返回受击成员的索引。默认依次轮换存活成员。 */
  hitTarget?: (battle: Combat, hits: number) => number
}

/** @brief 指令菜单项。id 表示原始数组索引，过滤掉退场目标后仍然有效。 */
export interface Option {
  id: number
  key?: string
  icon?: string | readonly string[]
  /** @brief 此刻值得留意的指令，独立于焦点与可用性。 */
  highlight?: boolean
  text: string
  hint: string
  disabled?: boolean
  /** @brief 仅在禁用时显示的原因。未设置时使用默认提示。 */
  lockHint?: Text
  /** @brief 行动条件、队友或 TP 导致的限制。不依赖本地化文字。 */
  obstacle?: ActObstacle
  /** @brief 这组行动所属的对手实例。 */
  owner?: string
  helpers?: readonly number[]
  /** @brief 渲染消耗预览，不在此扣费。 */
  cost?: number
  /** @brief 显式标识目标阵营，允许队友和敌人重名。 */
  side?: 'enemy' | 'party'
}

/** @brief 一次战斗对宿主发出的音效或反馈事件。 */
export type Feedback =
  | 'notice'
  | 'move'
  | 'ok'
  | 'pulse'
  | 'spinIn'
  | 'spinOut'
  | 'hit'
  | 'win'
  | 'back'
  | 'error'
  | 'attack'
  | 'critical'
  | 'foeHit'
  | 'evade'
  | 'freeze'
  | 'heal'
  | 'magic'
  | 'spare'
  | 'defend'
  | 'graze'
  | 'shoot'
  | 'jump'
  | 'lose'
  | 'talk'

/** @brief 敌方发言。speaker 默认使用发言敌人的名字。 */
export interface Speech {
  text: Text
  /** @brief 主题中的气泡组件标识。核心只传递键，排版由宿主决定。 */
  bubble?: string
  speaker?: string
  voice?: number
  speed?: number
  /** @brief 打印完成后停留秒数，默认 1.3。 */
  hold?: number
}

/** @brief 统计真实命中、擦弹、完美格挡、净化与其他接触次数。 */
export type ContactCounts = Readonly<Record<Contact['kind'], number>>

/** @brief 本轮概要。bySource 只统计具有来源的接触。 */
export interface WaveReport {
  counts: ContactCounts
  bySource: readonly ContactCounts[]
  damage: readonly number[]
  seconds: number
  tp: number
  emitted: number
}

/** @brief 在所有玩家指令完成后调用，每个在场的敌人只调用一次。 */
export interface EnemyTurn {
  combat: Combat
  agent: EnemyAgent
  live: readonly EnemyAgent[]
  index: number
  enemy: Readonly<EnemyState>
  round: number
  previous?: WaveReport
}

/** @brief 整队协作阶段。可查看已经各自选出的攻击及所有在场实例。 */
export interface TeamTurn {
  combat: Combat
  round: number
  live: readonly EnemyAgent[]
  previous?: WaveReport
  intents: readonly AttackIntent[]
}

/** @brief 依据命中、弹反等波次统计所作的反应，可改变后续阶段。 */
export interface Response {
  damage?: number
  mercy?: number
  fatigue?: number
  dispel?: string
  status?: BattleStatus
}

/** @brief 一个敌人的回合。仅提供 lines 即可演出不发射的发言。 */
export interface Intent {
  wave?: number | WaveFactory
  /** @brief 从敌方回合开始到本层发射起点的秒数，按 120 Hz 物理帧对齐。 */
  delay?: number
  /** @brief 本次意图独立的动作时长，实发时由 arena:volley 重新计算姿势。 */
  cast?: CastTiming
  lines?: readonly Speech[]
  target?: number | 'all' | 'weakest' | 'strongest' | 'rotate'
  /** @brief 子弹穿透护盾并造成伤害时附加的状态。 */
  inflict?: BattleStatus
  /** @brief 在所有敌人的波次结束后按原始索引执行。 */
  respond?: (report: WaveReport, source: ContactCounts) => Response | undefined
}

/** @brief 返回空值让本轮休息。策略可以读取目标状态、回合与上轮统计。 */
export type EnemyStrategy = (ctx: EnemyTurn) => Intent | undefined

/** @brief 由策略选好攻击来源与目标后的意图。 */
export interface AttackIntent extends Omit<Intent, 'target'> {
  source: number
  /** @brief 使用招式表时关联的招式名。协同脚本可以选择保留或去掉这一归属。 */
  move?: string
  target?: number | 'all'
}

/** @brief 编队后通过校验的一项行动，不暴露发言、弹幕工厂或状态对象。 */
export type ReadyIntent = Readonly<{
  source: number
  move?: string
  target?: number | 'all'
  wave?: number | 'custom'
}>

/** @brief 音效接收器。talk 的第二个参数为发音配置编号。 */
export type FeedbackSink = (event: Feedback, voice?: number) => void
