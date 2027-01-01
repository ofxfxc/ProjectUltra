/** @file 战斗各阶段的拦截点与通知。 */
import type { MenuPage } from './menu-page.ts'
import type { MenuChange } from './menu-change.ts'
import type { VitalsChange } from './vitals.ts'
import type { BattleStatusDelta } from './status.ts'
import type { TimingChart, StrikeGrade } from './strikes.ts'
import type { TensionReadout, TargetReadout } from './readout.ts'
import type { LineupRequest } from './lineup.ts'
import type { DeploymentResult, MoveDecision, BattleStatus } from '../combat.ts'
import type { GameScope } from '../events/game-events.ts'
import type { EnemyAgent, Resolution, ActionResult, BattleChange, PhaseCrossing } from '../combat.ts'
import type { Intent, AttackIntent, ReadyIntent, TeamTurn, WaveReport } from './model.ts'
import type { Arena, Contact } from '../arena.ts'
import type { Encounter } from '../encounter.ts'
import type { Incident } from '../events/diagnostics.ts'
import type { Command, Plan } from '../combat.ts'
import type { Point } from '../arena.ts'
import type { Text } from '../i18n.ts'
import type { Stage } from './options.ts'
import type { Option } from './model.ts'
import type { MenuButton, MenuHazard } from './menu.ts'
import type { CommandContext } from './tree.ts'

/** @brief 在任何阶段直接结束遭遇。不发放胜利奖励，按显式选项决定资源与脚本记忆是否带回。 */
export interface Departure {
  id: string
  title?: Text
  keepHP?: boolean
  keepItems?: boolean
  keepMemory?: boolean
}
/** @brief 当前逻辑帧的按键、指针和模拟步长，可由输入拦截器替换。 */
export interface BattleInput {
  battle: Encounter
  dt: number
  held: ReadonlySet<string>
  pressed: ReadonlySet<string>
  pointer?: Point
}
/** @brief 选择前捕获的选项与入口。key 不受换肤、翻译和显示序号影响。 */
export interface MenuSelection extends CommandContext {
  key: string
  stage: Stage
  index: number
  option: Option
}
/** @brief 菜单危险物接触光标。可取消，或单独调整伤害与保护秒数。 */
export interface MenuContact {
  battle: Encounter
  button: MenuButton
  actor: number
  hazard: MenuHazard
  damage: number
  immunity: number
}
/** @brief 可拦截的行动。未通过资源、协作或目标检查的计划不会进入提交事件。 */
export interface PlanRequest {
  battle: Encounter
  actor: number
  command: Command
}

/** @brief 行动演出的独立时标。跳过未播完的动作只收到 skip，不补发未发生的 impact。 */
export interface ActionCue {
  battle: Encounter
  result: ActionResult
  index: number
  moment: 'start' | 'impact' | 'end' | 'skip'
  at: number
}

/** @brief 一个在场敌人的活动作用域。结束回调在该实例离场时运行。 */
export interface EnemyLife {
  battle: Encounter
  agent: EnemyAgent
  scope: GameScope
}

/** @brief 同一角色在一轮中获准执行的全部意图。多路攻击共享一次生命周期，待命离场、重选招与战斗结束时一起释放。 */
export interface MoveLife extends EnemyLife {
  readonly round: number
  readonly intents: readonly ReadyIntent[]
}

/** @brief 一场战斗中的输入、命令、菜单、阶段和离场生命周期。 */
export interface BattleEvents {
  /** @brief 操作或逻辑步提交后，报告队员和敌人临时效果的新增、更新或移除。目标是效果 ID。 */
  'battle:status': BattleStatusDelta
  /** @brief 操作或逻辑步提交后，生命、护盾、倒地、防御、饶恕、疲惫、阶段或在场情况改变。目标是单位实例 ID。 */
  'battle:vitals': VitalsChange
  /** @brief 计划收齐后、本轮计时前，改变队员顺序或间隔。取消时使用原始配置。 */
  'timing:chart': TimingChart
  /** @brief 调整本步判定时间 dt 或确认标志 confirm。取消会暂停本步判定条。 */
  'timing:input': BattleInput & { confirm: boolean }
  /** @brief 过早按下未消耗当前行。remaining 为距开始接受输入的秒数。 */
  'timing:early': { battle: Encounter; actor: number; remaining: number }
  /** @brief 以 0 到 1 覆盖本次判定的 quality。取消使用原始成绩。 */
  'timing:judge': StrikeGrade
  /** @brief 当前队员的判定已生效，伤害尚未结算。 */
  'timing:result': Readonly<StrikeGrade>
  /** @brief 换阵提交前可修改 changes 或取消整批调动。 */
  'lineup:before': LineupRequest
  /** @brief 双方阵容已变，临时离场作用域已释放，新上场个体已装配。 */
  'lineup:change': LineupRequest & { result: DeploymentResult }
  /** @brief 换阵校验失败，整批未提交。 */
  'lineup:reject': LineupRequest & { issue: Incident }
  /** @brief 敌人暂时离开，随即清理本次上场的作用域。不会结算招募或胜负。 */
  'enemy:withdraw': EnemyLife
  /** @brief 进入战斗或已结算 TP、预留余额、消耗预览、黑暗状态变化。重绘不触发。 */
  'battle:tp': { battle: Encounter; previous?: TensionReadout; current: TensionReadout }
  /** @brief 脚本申请增加或抽走已到账 TP。可以取消或重写 amount。 */
  'battle:tpRequest': { battle: Encounter; source: string; amount: number }
  /** @brief 脚本请求已处理。报告实际变化，包含触顶和被预留挡住的零变化。 */
  'battle:tpAdjusted': {
    battle: Encounter
    source: string
    amount: number
    applied: number
    previous: number
    current: number
  }
  /** @brief 打开目标页、移动至另一目标、目标读数变化或退出选取。离开时 current 为空。 */
  'menu:target': { battle: Encounter; previous?: TargetReadout; current?: TargetReadout }
  /** @brief 敌人实例已完成初始化。可挂载当前个体的行为。 */
  'enemy:enter': EnemyLife
  /** @brief 敌人离场，个体作用域即将清理。可读取离场原因。 */
  'enemy:leave': EnemyLife & { reason: Resolution }
  /** @brief 敌人切换阶段。包含从 0 计的前后编号，规则触发时附达标原因、用时与双方路线进度。 */
  'enemy:phase': EnemyLife & { previous: number; phase: number; crossing?: PhaseCrossing }
  /** @brief 因状态跳过本次出手。状态为快照。此时解除只影响后续机会，不补抽招式。 */
  'enemy:skip': EnemyLife & { status: Readonly<BattleStatus> }
  /** @brief 招式抽签后、执行前。可将 move 改为同层有效候选或取消，不扣次数。 */
  'enemy:select': EnemyLife & { proposal: MoveDecision; move?: string }
  /** @brief 个体给出了本轮意图。可以改写 intent 或取消出手。 */
  'enemy:intent': EnemyLife & { intent?: Intent }
  /** @brief 队伍合成攻击之前。可以替换整个意图列表。 */
  'team:intents': { battle: Encounter; team: TeamTurn; intents: readonly AttackIntent[] }
  /** @brief 编队、拦截与校验都完成后，公布本轮实际采用的行动快照。全被拦截时列表为空。 */
  'team:ready': { battle: Encounter; round: number; accepted: readonly ReadyIntent[] }
  /** @brief 结算出错并撤回本轮计划。issue 包含故障位置。 */
  'action:reject': { battle: Encounter; issue: Incident; plan?: Plan }
  /** @brief 演出经过开始、命中、结束或跳过时标。 */
  'action:cue': ActionCue
  /** @brief 一个队员的行动已结算，接下来逐条发送变化。 */
  'action:result': { battle: Encounter; result: ActionResult; index: number }
  /** @brief 一项已确认的行动在实际结算时失效，资源未扣除。reason 给出原因，原行动仍有战报。 */
  'action:blocked': {
    battle: Encounter
    result: ActionResult
    index: number
    reason: NonNullable<ActionResult['blocked']>
  }
  /** @brief 生命、状态或其他战斗值发生变化。敌我用不同目标标识。 */
  'action:change': { battle: Encounter; change: BattleChange; result?: ActionResult }
  /** @brief 战斗波次和独立作用域就绪。 */
  'wave:start': { battle: Encounter; arena: Arena; scope: GameScope }
  /** @brief 波次报告已生成，尚未清理本波作用域。 */
  'wave:end': { battle: Encounter; arena?: Arena; report: WaveReport }
  /** @brief 战斗处理弹体接触前。可改 contact，已发生的物理效果不会回滚。 */
  'wave:contact': { battle: Encounter; contact: Contact; agent?: EnemyAgent }
  /** @brief 对一名队员算伤害之前。可改 damage 或免除本次伤害。 */
  'battle:damage': { battle: Encounter; index: number; damage: number; source?: number }
  /** @brief 队员实际扣血，数值已经过防御和吸收。 */
  'battle:hurt': { battle: Encounter; index: number; damage: number; source?: number }
  /** @brief 战斗进入新的选令轮次。 */
  'battle:round': { battle: Encounter; round: number }
  /** @brief 战斗逻辑步之前。可改按键、指针或步长。 */
  'battle:input': BattleInput
  /** @brief 这一帧的战斗逻辑已处理。 */
  'battle:step': BattleInput
  /** @brief 战斗界面进入新阶段。轮到下一位队员也会重新进入指令页。 */
  'battle:stage': { battle: Encounter; from: Stage; stage: Stage }
  /** @brief 准备撤离。可改写 exit 保存策略或拒绝撤离。 */
  'battle:beforeExit': { battle: Encounter; exit: Departure }
  /** @brief 撤离已获准。剧情战斗仍需确认结果才返回地图。 */
  'battle:exit': { battle: Encounter; exit: Departure }
  /** @brief 菜单危险物碰到光标。可以调整伤害和保护时间。 */
  'menu:contact': MenuContact
  /** @brief 菜单接触已结算。damage 为实际数值。 */
  'menu:hurt': MenuContact
  /** @brief 尝试确认战斗选项，锁定状态尚未检查。 */
  'menu:before': MenuSelection
  /** @brief 前置拦截后仍不可用的选项。option.obstacle 可进一步定位队员或所缺 TP，不会发送 menu:after。 */
  'menu:blocked': MenuSelection & {
    reason: NonNullable<Option['obstacle']>['reason'] | 'locked'
    message: string
  }
  /** @brief 即将从父命令打开下级列表。可拦截、换页或改写子项。 */
  'menu:open': MenuSelection
  /** @brief 按钮逻辑已处理。行动是否提交请看 plan:after。 */
  'menu:after': MenuSelection
  /** @brief 指令树或明细的增删、换序、锁定与恢复。按稳定键比较，重绘不派发。 */
  'menu:change': MenuChange
  /** @brief 菜单可见页、容量或页内入口切换。仅移动同页光标不触发，离开或暂停时 current 为空。 */
  'menu:page': { battle: Encounter; previous?: MenuPage; current?: MenuPage }
  /** @brief 战斗光标移动到了另一个选项。 */
  'menu:focus': MenuSelection
  /** @brief 按下菜单键查看光标当前选项。不会预留资源或提交指令。 */
  'menu:inspect': MenuSelection
  /** @brief 返回上级或撤销上一名队员的行动之前。 */
  'menu:back': CommandContext & { stage: Stage }
  /** @brief 行动排入队列前。改写 command 后仍需通过目标和资源检查。 */
  'plan:before': PlanRequest
  /** @brief 修改后的计划仍未通过预留检查。主动取消的请求不属于拒绝。 */
  'plan:rejected': PlanRequest
  /** @brief 队员行动已成功预留资源并排入队列。 */
  'plan:after': PlanRequest
}
