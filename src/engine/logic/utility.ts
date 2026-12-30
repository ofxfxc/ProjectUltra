/** @file 效用决策。评估候选、稳定选择，再由调用者把结果交给移动、状态机或战斗。 */
import { Exclusive } from '../events/exclusive.ts'
import type { GameScope } from '../events/game-events.ts'
import { synchronous } from '../events/diagnostics.ts'
import { Pipeline } from '../events/pipeline.ts'
import type { SceneSnapshots } from '../world/snapshots.ts'

/** @brief 得分越高越优先。返回 false 立刻排除，即使最短持续时间尚未结束。 */
export interface UtilityAction<T> {
  score: number | ((input: Readonly<T>, view: DecisionView) => number | false)
  /** @brief 执行后至少保持多久。单位由 decide() 的 dt 决定。 */
  hold?: number
  /** @brief 离开后多久才能再次选中。 */
  cooldown?: number
}

/** @brief 每个候选的本次估值，可用于定位行为抖动与无可用行为。 */
export type UtilityScore = Readonly<{
  id: string
  score?: number
  status: 'available' | 'excluded' | 'cooldown' | 'fault'
}>

/** @brief 评分时读取的是上次已完成的选择与当前已用时。 */
export interface DecisionView {
  readonly id: string
  readonly current?: string
  readonly elapsed: number
}

/** @brief 切换目标前的请求。next 只能改成可用动作或 undefined。 */
export interface Decision {
  readonly agent: DecisionView
  readonly previous?: string
  next?: string
  readonly scores: readonly UtilityScore[]
}

/** @brief 仅在决策尝试改变时派发，目标是决策器 ID。 */
export interface UtilityEvents {
  /** @brief 改变提议或阻止行动切换。取消会保留原动作。 */
  'ai:before': Decision
  /** @brief 已提交本次选择，旧动作进入冷却。 */
  'ai:change': Readonly<Decision>
}

/** @brief 独立决策器配置。margin 是切换必须超过的分差，用于抵抗边界来回跳动。 */
export interface UtilityOptions<T, A extends string = string> {
  id: string
  actions: Readonly<Record<A, UtilityAction<T>>>
  margin?: number
  snapshots?: SceneSnapshots
  snapshotKey?: string
}

/** @brief 评分补丁的输入，仅对有效候选计算。 */
export interface ScoreInput<T> {
  input: Readonly<T>
  id: string
  agent: DecisionView
}

function nonnegative(n: number) {
  return Number.isFinite(n) && n >= 0
}
function validate(n: number) {
  if (!Number.isFinite(n)) throw RangeError('得分必须是有限数')
}

/** @brief 确定性效用 AI。相同候选表可由多个独立实例共享，不共用计时和冷却。 */
export class UtilityAI<T, A extends string = string> implements DecisionView {
  readonly id: string
  readonly scope: GameScope
  readonly scoring: Pipeline<number, ScoreInput<T>>
  private readonly actions = new Map<A, UtilityAction<T>>()
  private readonly margin: number
  private readonly deciding = new Exclusive()
  private wait = new Map<A, number>()
  private chosen?: A
  private age = 0
  private latest: readonly UtilityScore[] = []
  constructor(owner: GameScope, options: UtilityOptions<T, A>) {
    this.id = options.id
    this.margin = options.margin ?? 0
    if (!this.id || typeof this.id !== 'string' || !nonnegative(this.margin) || owner.disposed)
      throw RangeError('无效决策器')
    for (const id of Object.keys(options.actions) as A[]) {
      const action = options.actions[id]
      if (!id || !action || ![action.hold ?? 0, action.cooldown ?? 0].every(nonnegative))
        throw RangeError('无效的行动参数 ' + id)
      if (typeof action.score !== 'function') validate(action.score)
      this.actions.set(id, { ...action })
    }
    this.scope = owner.fork()
    this.scoring = new Pipeline(this.scope, 'ai/' + this.id, validate)
    try {
      options.snapshots?.bind(options.snapshotKey ?? 'ai/' + this.id, this, this.scope)
    } catch (error) {
      this.scope.dispose()
      throw error
    }
  }

  /** @brief 上次提交的动作。没有可用项时可为空。 */
  get current() {
    return this.chosen
  }
  /** @brief 当前选择持续的时间。 */
  get elapsed() {
    return this.age
  }
  /** @brief 最近一次决策的全部评分，保持声明顺序。 */
  get scores() {
    return this.latest
  }
  /** @brief 距离可以再次选择该动作还需多久。 */
  cooldown(id: A) {
    return this.wait.get(id) ?? 0
  }

  private score(id: A, action: UtilityAction<T>, input: Readonly<T>): UtilityScore {
    if (this.wait.has(id)) return { id, status: 'cooldown' }
    try {
      const raw = typeof action.score === 'function' ? action.score(input, this) : action.score
      synchronous(raw)
      if (raw === false) return { id, status: 'excluded' }
      validate(raw)
      const score = this.scoring.size ? this.scoring.sample(raw, { id, agent: this, input }) : raw
      return { id, status: 'available', score }
    } catch (error) {
      this.scope.diagnostics.fault(
        'utility',
        this.id + '/' + id,
        error,
        this.scope.owner,
        this.scope.events.current,
      )
      return { id, status: 'fault' }
    }
  }

  /** @brief 推进冷却、计算得分并返回动作 ID。调用者提供 dt，可按秒、回合或节拍计算。 */
  decide(input: Readonly<T>, dt = 0): A | undefined {
    if (!nonnegative(dt)) throw RangeError('决策步长无效')
    if (this.scope.disposed) return
    const bus = this.scope.events
    return this.deciding.run<A | undefined>(bus, 'UtilityAI.decide', this.chosen, () => {
      for (const [id, remaining] of this.wait) {
        if (remaining <= dt + 1e-10) this.wait.delete(id)
        else this.wait.set(id, remaining - dt)
      }
      const previous = this.chosen
      if (previous) this.age += dt
      const scores: UtilityScore[] = []
      let high = -Infinity,
        current = -Infinity,
        next: A | undefined
      for (const [id, action] of this.actions) {
        const row = Object.freeze(this.score(id, action, input))
        scores.push(row)
        if (row.score === undefined) continue
        if (id === previous) current = row.score
        if (row.score > high) {
          high = row.score
          next = id
        }
      }
      this.latest = Object.freeze(scores)
      if (
        previous &&
        current !== -Infinity &&
        (this.age + 1e-10 < (this.actions.get(previous)?.hold ?? 0) || high <= current + this.margin)
      )
        next = previous
      if (next !== previous && !this.scope.disposed)
        bus.request(
          'ai:before',
          { agent: this, previous, next, scores: this.latest },
          (request) => {
            const action = request.next as A | undefined
            if (action === previous || this.scope.disposed) return
            if (
              action !== undefined &&
              !scores.some((row) => row.id === action && row.status === 'available')
            ) {
              this.scope.diagnostics.fault(
                'utility',
                this.id,
                '不能选择不可用行动',
                this.scope.owner,
                bus.current,
              )
              return
            }
            const cooldown = previous ? this.actions.get(previous)?.cooldown : 0
            if (previous && cooldown) this.wait.set(previous, cooldown)
            this.chosen = action
            this.age = 0
            bus.emit(
              'ai:change',
              Object.freeze({ agent: this, previous, next: action, scores: this.latest }),
              this.id,
            )
          },
          this.id,
        )
      return this.scope.disposed ? undefined : this.chosen
    })
  }

  /** @brief 持久化上一次选择、经过时间与剩余冷却。 */
  save() {
    return {
      version: 1,
      current: this.chosen ?? null,
      elapsed: this.age,
      cooldowns: [...this.wait].map(([id, remaining]) => ({ id, remaining })),
    }
  }
  /** @brief 原子校验后恢复。不会触发选择改变事件或调用评分函数。 */
  restore(data: unknown) {
    if (!data || typeof data !== 'object' || this.scope.disposed || this.deciding.running) return false
    const { version, current, elapsed, cooldowns } = data as ReturnType<UtilityAI<T, A>['save']>
    if (
      version !== 1 ||
      (current !== null && !this.actions.has(current)) ||
      !nonnegative(elapsed) ||
      (!current && elapsed !== 0) ||
      !Array.isArray(cooldowns)
    )
      return false
    const next = new Map<A, number>()
    for (const row of cooldowns) {
      if (
        !row ||
        row.id === current ||
        next.has(row.id) ||
        !this.actions.has(row.id) ||
        !nonnegative(row.remaining) ||
        !row.remaining ||
        row.remaining > (this.actions.get(row.id)!.cooldown ?? 0)
      )
        return false
      next.set(row.id, row.remaining)
    }
    this.wait = next
    this.chosen = current ?? undefined
    this.age = elapsed
    this.latest = []
    return true
  }
}
