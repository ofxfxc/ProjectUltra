/** @file 可在剧情、命令、弹幕或自定义互动中压入的临时活动。只让栈顶消费本步输入。 */
import type { GameBus, GameScope } from './game-events.ts'
import { advanceTime } from './game-events.ts'
import type { Point } from '../arena.ts'
import { synchronous } from './diagnostics.ts'
import { Timeline, type Alarm, type Rhythm } from './clock.ts'

/** @brief 活动正常结束、被中止、所有者离开或脚本报错。 */
export type EndReason = 'done' | 'cancelled' | 'owner' | 'fault'
/** @brief 临时互动的逻辑输入。指针位于 768 × 432 画布坐标系。 */
export interface ActivityInput {
  activity: Activity
  dt: number
  held: ReadonlySet<string>
  pressed: ReadonlySet<string>
  pointer?: Point
}
/** @brief 宿主逻辑默认暂停。sharedTime 允许普通插件计时和粒子同步前进。 */
export interface ActivityOptions {
  id: string
  duration?: number
  sharedTime?: boolean
  start?: (activity: Activity) => void
  step?: (input: ActivityInput) => void
  end?: (event: ActivityEnd) => void
}

/** @brief 收尾时仍可读取活动时间和任意返回值，scope 内部资源已解除。 */
export interface ActivityEnd {
  activity: Activity
  reason: EndReason
  value?: unknown
}

/** @brief 临时互动拦截点。before 可以取消入栈，input 可以截获当步按键。 */
export interface ActivityEvents {
  /** @brief 临时活动压入栈前，可阻止它接管输入。 */
  'activity:before': { options: Readonly<ActivityOptions> }
  /** @brief 活动已压入栈，启动函数即将执行。 */
  'activity:enter': { activity: Activity }
  /** @brief 独占按键的活动即将处理输入。可修改或跳过本步操作。 */
  'activity:input': ActivityInput
  /** @brief 活动退出。检查原因和完成时的返回值。 */
  'activity:leave': ActivityEnd
}
const stacks = new WeakMap<GameBus, Activity[]>()
const empty = new Set<string>()

/** @brief 当前负责接收临时输入的活动。查询不会触发回调。 */
export function topActivity(bus: GameBus): Activity | undefined {
  return stacks.get(bus)?.at(-1)
}

/** @brief 独立的本地时钟和资源作用域。上层互动完成后，从原进度恢复。 */
export class Activity {
  readonly id: string
  readonly scope: GameScope
  private readonly clock: Timeline
  private readonly options: ActivityOptions
  private result?: ActivityEnd
  private ticking = false
  constructor(owner: GameScope, options: ActivityOptions) {
    if (
      !options.id ||
      (options.duration !== undefined && (!Number.isFinite(options.duration) || options.duration <= 0))
    )
      throw new RangeError('活动名称或持续时间无效')
    if (owner.disposed) throw new Error('活动所属作用域已结束')
    const events = owner.events
    const stack = stacks.get(events) ?? []
    if (stack.length >= 64) throw new RangeError('嵌套活动超过 64 层')
    this.id = options.id
    this.options = options
    this.clock = new Timeline(events.diagnostics)
    this.scope = owner.fork()
    const request = events.emit('activity:before', { options }, options.id)
    if (request.cancelled || this.scope.disposed) {
      this.scope.dispose()
      return
    }
    const current = stacks.get(events) ?? stack
    stacks.set(events, current)
    current.push(this)
    this.scope.own(() => {
      const i = current.indexOf(this)
      if (i !== -1) current.splice(i, 1)
      if (!current.length) stacks.delete(events)
      if (!this.clock.advancing) this.clock.reset(this.elapsed)
      const end = this.result ?? { activity: this, reason: 'owner' as const }
      try {
        synchronous(options.end?.(end))
      } catch (error) {
        this.report('end', error)
      }
      events.emit('activity:leave', end, this.id)
    })
    this.scope.on('game:restore', () => this.cancel())
    const entered = events.causedBy(request.id, () =>
      events.emit('activity:enter', { activity: this }, this.id),
    )
    if (!this.scope.disposed)
      events.causedBy(
        entered.id,
        () => {
          try {
            synchronous(options.start?.(this))
          } catch (error) {
            this.fail('start', error)
          }
        },
        owner.owner,
      )
  }

  private timed(call: Alarm): Alarm {
    const { events, owner } = this.scope,
      cause = events.current
    return (m) => events.causedBy(cause, () => call(m), owner)
  }

  /** @brief 绑定本地时钟的延迟回调，上层活动接管期间暂停。 */
  after(seconds: number, call: Alarm) {
    return this.clock.schedule(this.timed(call), { after: seconds, scope: this.scope })
  }
  /** @brief 在本活动内循环触发节拍。 */
  rhythm(options: Omit<Rhythm, 'scope'>, call: Alarm) {
    return this.clock.rhythm({ ...options, scope: this.scope }, this.timed(call))
  }
  get elapsed() {
    return this.clock.time
  }
  get duration() {
    return this.options.duration ?? Infinity
  }
  get active() {
    return topActivity(this.scope.events) === this
  }
  private report(site: string, error: unknown) {
    const { events, owner } = this.scope
    events.diagnostics.fault('activity', this.id + '/' + site, error, owner, events.current)
  }
  private close(reason: EndReason, value?: unknown) {
    if (this.scope.disposed) return false
    this.result = { activity: this, reason, value }
    this.scope.dispose()
    return true
  }
  /** @brief 完成并交回调用者，允许在回调中启动下一个活动。 */
  finish(value?: unknown) {
    return this.close('done', value)
  }
  /** @brief 取消当前活动，同一按键不会再次交给下层。 */
  cancel() {
    return this.close('cancelled')
  }
  /** @internal 脚本和表现层故障只结束所属活动。 */
  fail(site: string, error: unknown) {
    this.report(site, error)
    this.close('fault')
  }

  /** @internal 由 routeActivity 推进。 */
  tick(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point) {
    if (this.ticking || !this.active) return
    this.ticking = true
    const events = this.scope.events
    try {
      const delta = Math.min(dt, Math.max(0, this.duration - this.elapsed))
      if (this.options.sharedTime) advanceTime(events, delta, 'activity')
      if (!this.active) return
      this.clock.advance(delta)
      if (!this.active) return
      const input = { activity: this, dt: delta, pressed, held, pointer }
      if (events.wants('activity:input')) {
        events.request(
          'activity:input',
          input,
          (data) => {
            if (this.active) synchronous(this.options.step?.(data))
          },
          this.id,
        )
      } else synchronous(this.options.step?.(input))
      if (this.elapsed + 1e-9 >= this.duration && this.active) this.finish()
    } catch (error) {
      this.fail('step', error)
    } finally {
      this.ticking = false
      if (this.scope.disposed) this.clock.reset(this.elapsed)
    }
  }
}

/** @brief 自定义宿主在处理正常按键前调用。返回 true 表示本步已由栈顶独占。 */
export function routeActivity(
  bus: GameBus,
  dt: number,
  held: ReadonlySet<string> = empty,
  pressed: ReadonlySet<string> = empty,
  pointer?: Point,
) {
  const active = topActivity(bus)
  if (!active) return false
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError('无效的临时活动步长')
  active.tick(dt, held, pressed, pointer)
  return true
}
