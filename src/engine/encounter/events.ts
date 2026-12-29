/** @file 战斗各阶段的拦截点与通知。 */
import type { Encounter } from '../encounter.ts'
import type { Command } from '../combat.ts'
import type { Point } from '../arena.ts'
import type { Text } from '../i18n.ts'
import type { Stage } from './options.ts'
import type { Option } from './model.ts'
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
/** @brief 可拦截的行动。未通过资源、协作或目标检查的计划不会进入提交事件。 */
export interface PlanRequest {
  battle: Encounter
  actor: number
  command: Command
}

/** @brief 一场战斗中的输入、命令、菜单、阶段和离场生命周期。 */
export interface BattleEvents {
  'battle:input': BattleInput
  'battle:step': BattleInput
  'battle:stage': { battle: Encounter; from: Stage; stage: Stage }
  'battle:beforeExit': { battle: Encounter; exit: Departure }
  'battle:exit': { battle: Encounter; exit: Departure }
  'menu:before': MenuSelection
  'menu:open': MenuSelection
  'menu:after': MenuSelection
  'menu:focus': MenuSelection
  'menu:back': CommandContext & { stage: Stage }
  'plan:before': PlanRequest
  'plan:after': PlanRequest
}
