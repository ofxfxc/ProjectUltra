/** @file 战斗各阶段的拦截点与通知。 */
import type { GameScope } from '../events/game-events.ts'
import type { EnemyAgent, Resolution, ActionResult, BattleChange } from '../combat.ts'
import type { Intent, AttackIntent, TeamTurn, WaveReport } from './model.ts'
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

/** @brief 一场战斗中的输入、命令、菜单、阶段和离场生命周期。 */
export interface BattleEvents {
  'enemy:enter': EnemyLife
  'enemy:leave': EnemyLife & { reason: Resolution }
  'enemy:phase': EnemyLife & { previous: number; phase: number }
  'enemy:intent': EnemyLife & { intent?: Intent }
  'team:intents': { battle: Encounter; team: TeamTurn; intents: readonly AttackIntent[] }
  'action:reject': { battle: Encounter; issue: Incident; plan?: Plan }
  'action:cue': ActionCue
  'action:result': { battle: Encounter; result: ActionResult; index: number }
  'action:change': { battle: Encounter; change: BattleChange; result?: ActionResult }
  'wave:start': { battle: Encounter; arena: Arena; scope: GameScope }
  'wave:end': { battle: Encounter; arena?: Arena; report: WaveReport }
  'wave:contact': { battle: Encounter; contact: Contact; agent?: EnemyAgent }
  'battle:damage': { battle: Encounter; index: number; damage: number; source?: number }
  'battle:hurt': { battle: Encounter; index: number; damage: number; source?: number }
  'battle:round': { battle: Encounter; round: number }
  'battle:input': BattleInput
  'battle:step': BattleInput
  'battle:stage': { battle: Encounter; from: Stage; stage: Stage }
  'battle:beforeExit': { battle: Encounter; exit: Departure }
  'battle:exit': { battle: Encounter; exit: Departure }
  'menu:contact': MenuContact
  'menu:hurt': MenuContact
  'menu:before': MenuSelection
  'menu:open': MenuSelection
  'menu:after': MenuSelection
  'menu:focus': MenuSelection
  'menu:back': CommandContext & { stage: Stage }
  'plan:before': PlanRequest
  'plan:after': PlanRequest
}
