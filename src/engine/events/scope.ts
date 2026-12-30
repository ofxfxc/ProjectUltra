/** @file 给插件、房间、战斗、对象或一条临时演出分配作用域。 */
import {
  EventBus,
  type Signal,
  type Listen,
  type Payload,
  type EventKey,
  type EventTargetId,
} from './bus.ts'
import { Lifetime, type Cancel } from './lifetime.ts'
import type { Alarm, Rhythm, Schedule } from './clock.ts'

/** @brief 把订阅、计时器和任意清理函数绑定到作用域。fork 可额外绑定其他所有者。 */
export class EventScope<M extends object = Record<string, unknown>> extends Lifetime {
  readonly events: EventBus<M>
  constructor(events: EventBus<M>, owner: string, ...parents: Lifetime[]) {
    super(owner, events.diagnostics, ...parents)
    this.events = events
  }
  fork(...parents: Lifetime[]): EventScope<M> {
    return new EventScope(this.events, this.owner, this, ...parents)
  }
  on<K extends EventKey<M>>(
    key: K,
    run: (event: Signal<Payload<M, K>>) => void,
    options: Omit<Listen<Payload<M, K>>, 'scope'> = {},
  ): Cancel {
    if (this.disposed) return () => {}
    return this.events.on(key, run, { ...options, scope: this })
  }
  emit<K extends EventKey<M>>(key: K, data: Payload<M, K>, target?: EventTargetId) {
    if (this.disposed) throw new Error('作用域已释放 ' + this.owner)
    return this.events.causedBy(
      this.events.current,
      () => this.events.emit(key, data, target),
      this.owner,
    )
  }
  /** @brief 提交可拦截的请求。拦截期间作用域若被释放，默认动作也会撤销。 */
  request<K extends EventKey<M>, R>(
    key: K,
    data: Payload<M, K>,
    apply: (value: Payload<M, K>, signal: Signal<Payload<M, K>>) => R,
    target?: EventTargetId,
  ): R | undefined {
    if (this.disposed) return
    return this.events.causedBy(
      this.events.current,
      () =>
        this.events.request(
          key,
          data,
          (value, signal) => (this.disposed ? undefined : apply(value, signal)),
          target,
        ),
      this.owner,
    )
  }
  private timed(call: Alarm): Alarm {
    const { events, owner } = this
    const cause = events.current
    return (m) => events.causedBy(cause, () => call(m), owner)
  }
  /** @brief 安排回调。记录父事件，触发时仍然可以定位到发起它的动作。 */
  schedule(call: Alarm, options: Omit<Schedule, 'scope'> = {}): Cancel {
    return this.events.clock.schedule(this.timed(call), { ...options, scope: this })
  }
  after(seconds: number, call: Alarm) {
    return this.schedule(call, { after: seconds })
  }
  every(seconds: number, call: Alarm, count = Infinity) {
    return this.schedule(call, { interval: seconds, count })
  }
  rhythm(options: Omit<Rhythm, 'scope'>, call: Alarm) {
    return this.events.clock.rhythm({ ...options, scope: this }, this.timed(call))
  }
}
