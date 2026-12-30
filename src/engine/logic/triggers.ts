/** @file 任意条件和效果共用的触发器。一次先读整组条件，再按声明顺序执行，避免前一条写入篡改同帧的判断。 */
import type { GameScope } from '../events/game-events.ts'
import { synchronous } from '../events/diagnostics.ts'
import { Exclusive } from '../events/exclusive.ts'
import type { SceneSnapshots } from '../world/snapshots.ts'
import {
  checkState,
  duration,
  emptyState,
  integrate,
  type TriggerEdge,
  type TriggerTiming,
  type TriggerState,
} from './edge.ts'

/** @brief test 只读，run 可以操作宿主。未给 run 时，仍可从总线监听此条件。 */
export interface TriggerRule<T> extends TriggerTiming {
  id: string
  test: (context: Readonly<T>, state: Readonly<TriggerState>) => boolean
  run?: (edge: TriggerEdge, context: T) => void
}
/** @brief 触发器组及其执行顺序。指定 snapshots 后，组内所有规则共享一份计时快照。 */
export interface TriggerOptions<T> {
  id: string
  rules: readonly TriggerRule<T>[]
  snapshots?: SceneSnapshots
  snapshotKey?: string
}
/** @brief 规则跨越时间门限时发出的前后通知。target 是规则编号，data.group 标明组。 */
export interface TriggerEvents {
  /** @brief 拦截一次进入、周期或离开。取消时保留计时和边沿，不会在下一帧重新进入。 */
  'trigger:before': TriggerEdge
  /** @brief 本次回调已正常完成。可按触发器 id 监听，group 标记所属规则组。 */
  'trigger:after': TriggerEdge
}
function valid(id: unknown): id is string {
  return typeof id === 'string' && id.length > 0 && id.length <= 512
}

/**
 * @brief 独立时域的触发器组。可由房间、AI、战斗菜单或插件时钟驱动。
 * @details 所有条件看到上次提交的状态。动作产生的变化在下一次 step 采样。一个回调报错不妨碍其它规则。
 */
export class TriggerSet<T> {
  readonly id: string
  readonly scope: GameScope
  private readonly rules = new Map<string, TriggerRule<T>>()
  private states = new Map<string, TriggerState>()
  private readonly sampling = new Exclusive()
  constructor(owner: GameScope, options: TriggerOptions<T>) {
    const { id, rules } = options
    if (!valid(id) || owner.disposed || !Array.isArray(rules)) throw RangeError('触发器组无效')
    this.id = id
    for (const rule of rules) {
      if (
        !rule ||
        !valid(rule.id) ||
        this.rules.has(rule.id) ||
        typeof rule.test !== 'function' ||
        (rule.run !== undefined && typeof rule.run !== 'function') ||
        [rule.rise, rule.fall, rule.period].some((n) => n !== undefined && !duration(n))
      )
        throw RangeError(id + ' 触发规则无效或重名')
      this.rules.set(rule.id, { ...rule })
      this.states.set(rule.id, emptyState())
    }
    const scope = (this.scope = owner.fork())
    try {
      options.snapshots?.bind(options.snapshotKey ?? 'triggers/' + id, this, scope)
    } catch (error) {
      scope.dispose()
      throw error
    }
  }
  /** @brief 返回独立读数，不会触发采样。 */
  state(id: string): Readonly<TriggerState> | undefined {
    const value = this.states.get(id)
    return value && { ...value }
  }
  private fault(rule: string, phase: string, error: unknown) {
    const { scope } = this
    scope.diagnostics.fault(
      'trigger-' + phase,
      this.id + '/' + rule,
      error,
      scope.owner,
      scope.events.current,
    )
  }
  /** @brief 传入本次逻辑步的输入和秒数，返回全部跨越的边沿，包括被监听器取消的边沿。 */
  step(context: T, dt: number): readonly TriggerEdge[] {
    if (!duration(dt)) throw RangeError('触发步长必须是有限非负数')
    const scope = this.scope,
      bus = scope.events
    if (scope.disposed) return []
    return this.sampling.run<readonly TriggerEdge[]>(bus, 'triggers/' + this.id, [], () => {
      const edges: TriggerEdge[] = []
      const next = new Map(this.states)
      for (const [id, rule] of this.rules) {
        if (scope.disposed) return []
        const state = this.states.get(id)!
        const n = edges.length
        try {
          const on = rule.test(context, { ...state })
          synchronous(on)
          if (typeof on !== 'boolean') throw TypeError('触发条件必须同步返回布尔值')
          next.set(id, integrate(this.id, id, rule, state, on, dt, edges))
        } catch (error) {
          edges.length = n
          this.fault(id, 'test', error)
        }
      }
      if (scope.disposed) return []
      this.states = next
      for (const edge of edges) {
        if (scope.disposed) break
        bus.request(
          'trigger:before',
          edge,
          () => {
            if (scope.disposed) return
            try {
              synchronous(this.rules.get(edge.id)!.run?.(edge, context))
            } catch (error) {
              this.fault(edge.id, 'run', error)
              return
            }
            bus.emit('trigger:after', edge, edge.id)
          },
          edge.id,
        )
      }
      return edges
    })
  }
  /** @brief 不保存闭包、对象引用或下一次尚未读取的输入。 */
  save() {
    return { version: 1, states: [...this.states].map(([id, state]) => ({ id, ...state })) }
  }
  /** @brief 按稳定 ID 匹配，允许调整顺序。残缺、重复和越界数据一律不改变当前状态。 */
  restore(raw: unknown) {
    if (this.scope.disposed || this.sampling.running || !raw || typeof raw !== 'object') return false
    const { version, states } = raw as ReturnType<TriggerSet<T>['save']>
    if (version !== 1 || !Array.isArray(states) || states.length !== this.rules.size) return false
    const copy = new Map<string, TriggerState>()
    for (const row of states) {
      const id = row?.id
      const spec = this.rules.get(id)
      if (!spec || copy.has(id)) return false
      const data = checkState(row, spec)
      if (!data) return false
      copy.set(id, data)
    }
    this.states = copy
    return true
  }
}
