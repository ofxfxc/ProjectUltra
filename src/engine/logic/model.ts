/** @file 层次状态机的声明。状态 ID 由项目自定，父子关系与响应规则均可独立复用。 */
import type { GameScope, SimulationPhase } from '../events/game-events.ts'
import type { MemorySpace } from '../events/memory.ts'
import type { SceneSnapshots } from '../world/snapshots.ts'
import type { StateMachine } from './machine.ts'

/** @brief 单个激活状态的上下文。切换兄弟节点时，祖先的作用域和计时保持不变。 */
export interface StateContext<S extends string = string> {
  readonly machine: StateMachine<S>
  readonly state: S
  readonly scope: GameScope
  readonly elapsed: number
  readonly memory: MemorySpace
}

/** @brief on 留空时每次 step 检查。after 按当前节点的本地秒数判断。 */
export interface StateRule<S extends string = string> {
  to: S
  on?: string
  after?: number
  when?: (context: StateContext<S>, payload: unknown) => boolean
  reenter?: boolean
}

/** @brief bind 注册该状态期间的持续行为，恢复存档时也会调用。一次性效果放在 enter。 */
export interface StateNode<S extends string = string> {
  parent?: S
  initial?: S
  bind?: (context: StateContext<S>, restored: boolean) => void
  enter?: (context: StateContext<S>, change: StateChange) => void
  update?: (context: StateContext<S>, dt: number) => void
  exit?: (context: StateContext<S>, change: StateChange) => void
  rules?: readonly StateRule<S>[]
}

/** @brief 默认由作者手动推进。填写 phases 后可跟随所选时钟。 */
export interface StateOptions<S extends string = string> {
  id: string
  initial: S
  states: Readonly<Record<S, StateNode<S>>>
  phases?: readonly SimulationPhase[]
  snapshots?: SceneSnapshots
  snapshotKey?: string
}

/** @brief 可跨对象观察的公共信息，事件目标为机器 ID。 */
export interface StateView {
  readonly id: string
  readonly state: string
  readonly elapsed: number
  readonly scope: GameScope
}

/** @brief 可拦截的转换描述。to 可改为任意已声明的节点。 */
export interface StateChange {
  readonly machine: StateView
  readonly from?: string
  to: string
  readonly cause: 'start' | 'restore' | 'go' | 'rule' | 'signal'
  readonly signal?: string
  readonly payload?: unknown
}

/** @brief 开始与恢复只通知最终状态，正常切换可在离开旧分支前否决。 */
export interface StateEvents {
  /** @brief 退出旧状态前。可修改目标或取消，原计时与监听保持不变。 */
  'state:before': StateChange
  /** @brief 新状态路径和行为已经生效。 */
  'state:change': Readonly<StateChange>
}
