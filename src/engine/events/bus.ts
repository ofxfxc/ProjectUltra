/** @file 类型安全的同步信号、可取消的前置拦截与延后派发。 */
import { Diagnostics, synchronous, type EventRecord } from './diagnostics.ts'
import { Dice } from './dice.ts'
import { Timeline } from './clock.ts'
import { Lifetime, type Cancel } from './lifetime.ts'

/** @brief 可导出给其他插件的强类型通道。名字用于跟踪，身份由实例决定。 */
export class Topic<T> {
  readonly name: string
  declare readonly payload: T
  constructor(name: string) {
    if (!name.length) throw new RangeError('通道名称不能为空')
    this.name = name
  }
}

/** @brief 已声明的事件名，或由作者创建的独立通道。 */
export type EventKey<M extends object> = Extract<keyof M, string> | Topic<unknown>
/** @brief 从项目事件字典或通道推导载荷。 */
export type Payload<M, K> = K extends Topic<infer T> ? T : K extends keyof M ? M[K] : never
/** @brief 目标既可以是稳定的内容标识，也可以是任意对象实例。 */
export type EventTargetId = object | string | number

/** @brief 同步拦截上下文。cancel 阻止默认行为，stop 停止向下传递，两者互相独立。 */
export class Signal<T> {
  readonly data: T
  readonly type: string
  readonly target?: EventTargetId
  readonly id: number
  readonly parent?: number
  readonly time: number
  private veto?: string
  private halted = false
  constructor(data: T, row: EventRecord, target?: EventTargetId) {
    this.data = data
    this.target = target
    this.type = row.type
    this.id = row.id
    this.parent = row.parent
    this.time = row.time
  }
  get cancelled() {
    return this.veto !== undefined
  }
  get reason() {
    return this.veto
  }
  get stopped() {
    return this.halted
  }
  cancel(reason = 'cancelled') {
    this.veto ??= reason
  }
  stop() {
    this.halted = true
  }
}

/** @brief 优先级高的先运行，同优先级按注册顺序。过滤成功后才消耗一次性监听和冷却。 */
export interface Listen<T> {
  priority?: number
  target?: EventTargetId
  when?: (event: Signal<T>) => boolean
  once?: boolean
  chance?: number
  cooldown?: number
  scope?: Lifetime
  label?: string
}
interface Slot {
  priority: number
  active: boolean
  invoke: (value: Signal<unknown>) => boolean
  remove: Cancel
  owner?: string
}
type Key = string | Topic<unknown>
interface Pending {
  key: Key
  value: unknown
  target?: EventTargetId
  parent?: number
  origin?: string
}
const label = (key: Key) => (typeof key === 'string' ? key : key.name)

/** @brief 每局独立的事件总线。emit 同步返回可检查的结果，post 延迟到当前事件链末尾。 */
export class EventBus<M extends object = Record<string, unknown>> {
  readonly diagnostics: Diagnostics
  readonly dice: Dice
  readonly clock: Timeline
  private readonly routes = new Map<Key | symbol, Slot[]>()
  private readonly all = Symbol('observe')
  private generation = 0
  /** @brief 读档时丢弃旧时间轴，清除冷却并恢复随机流，保留注册的规则。 */
  restart(seed = 1) {
    if (this.depth || this.applying || this.clock.advancing) throw new Error('请在模拟步之间读档')
    this.dice.state = seed
    this.clock.reset()
    this.generation++
  }
  private next = 0
  private depth = 0
  private applying = 0
  private spent = 0
  private parent?: number
  private origin?: string
  private readonly queued: Pending[] = []
  constructor(seed = 1, diagnostics = new Diagnostics()) {
    this.diagnostics = diagnostics
    this.clock = new Timeline(diagnostics)
    this.dice = new Dice(seed)
  }

  /** @brief 用在弹体等高频路径，未监听时可省去载荷分配。 */
  wants(key: EventKey<M>) {
    return this.diagnostics.traces(label(key)) || this.routes.has(key) || this.routes.has(this.all)
  }

  /** @brief 只有直接注册者才请求额外的采样。开启全局跟踪不会改变模拟步数。 */
  listening(key: EventKey<M>) {
    return this.routes.has(key)
  }

  /** @brief 仅对后续派发生效。注销立即生效，包括本次尚未轮到的监听器。 */
  on<K extends EventKey<M>>(
    key: K,
    run: (event: Signal<Payload<M, K>>) => void,
    options: Listen<Payload<M, K>> = {},
  ): Cancel {
    return this.add(key, run, options)
  }
  /** @brief 普通监听器之后观察全部事件。可用作外部记录器。 */
  observe(run: (event: Signal<unknown>) => void, options: Listen<unknown> = {}): Cancel {
    return this.add(this.all, run, options)
  }
  private add<T>(key: Key | symbol, call: (event: Signal<T>) => void, options: Listen<T>) {
    const { priority = 0, scope, target, when, once, chance = 1, cooldown = 0 } = options
    if (
      !Number.isFinite(priority) ||
      !Number.isFinite(cooldown) ||
      cooldown < 0 ||
      !(chance >= 0 && chance <= 1)
    )
      throw new RangeError('无效的监听参数')
    let ready = -Infinity,
      generation = this.generation
    const slot: Slot = {
      priority,
      active: true,
      owner: scope?.owner ?? options.label,
      remove: () => {},
      invoke: (value) => {
        if (
          !slot.active ||
          (generation === this.generation && this.clock.time + 1e-9 < ready) ||
          (target !== undefined && value.target !== target)
        )
          return false
        const event = value as Signal<T>
        if (when) {
          const ok = when(event)
          synchronous(ok)
          if (!ok) return false
        }
        if (!slot.active || !this.dice.chance(chance)) return false
        if (once) slot.remove()
        generation = this.generation
        ready = this.clock.time + cooldown
        synchronous(call(event))
        return true
      },
    }
    const remove = () => {
      slot.active = false
      const keep = this.routes.get(key)?.filter((old) => old !== slot)
      if (keep?.length) this.routes.set(key, keep)
      else this.routes.delete(key)
    }
    slot.remove = scope ? scope.own(remove) : remove
    if (slot.active) {
      const list = this.routes.get(key) ?? []
      const position = list.findIndex((old) => old.priority < priority)
      const next = list.slice()
      next.splice(position < 0 ? list.length : position, 0, slot)
      this.routes.set(key, next)
    }
    return slot.remove
  }

  /** @brief 当前派发的编号，可用于把时间轴或跨系统操作与源事件关联。 */
  get current() {
    return this.parent
  }
  /** @brief 以给定来源执行一个同步动作，离开时恢复上一层因果关系。 */
  causedBy<T>(id: number | undefined, fn: () => T, owner?: string): T {
    const previous = this.parent,
      origin = this.origin
    this.parent = id
    this.origin = owner ?? this.origin
    try {
      return fn()
    } finally {
      this.parent = previous
      this.origin = origin
    }
  }

  /** @brief 立即派发，可在上层读取修改过的 data 并检查 cancelled。 */
  emit<K extends EventKey<M>>(
    key: K,
    data: Payload<M, K>,
    target?: EventTargetId,
  ): Signal<Payload<M, K>> {
    const root = this.depth === 0
    if (root) this.spent = 0
    try {
      const signal = this.dispatch({
        key,
        value: data,
        target,
        parent: this.parent,
        origin: this.origin,
      })
      if (root)
        for (let i = 0; i < this.queued.length; i++) {
          if (this.spent >= 2048) {
            this.overflow(this.queued[i])
            break
          }
          this.dispatch(this.queued[i])
        }
      return signal as Signal<Payload<M, K>>
    } finally {
      if (root) this.queued.length = 0
    }
  }

  /**
   * @brief 同步派发一个可拦截的请求。只有放行后才执行默认动作，其内部事件继承本次请求的编号。
   * @param key 请求名或强类型通道。
   * @param data 拦截器可以在提交前修改的参数。
   * @param apply 接收修改后的参数与原始信号。返回值直接交给调用者，异常向调用者传播。
   * @param target 可按实例、内容 id 或数字索引过滤。
   * @return 取消或超过嵌套上限时返回 undefined。需要区分时可让成功动作返回 true。
   */
  request<K extends EventKey<M>, R>(
    key: K,
    data: Payload<M, K>,
    apply: (value: Payload<M, K>, signal: Signal<Payload<M, K>>) => R,
    target?: EventTargetId,
  ): R | undefined {
    // 默认动作之间可以直接调用 request。此时派发栈可能已清空，需另行限制嵌套。
    if (this.applying >= 32) {
      this.overflow({ key, value: data, target, parent: this.parent, origin: this.origin })
      return
    }
    const signal = this.emit(key, data, target)
    if (signal.cancelled) return
    this.applying++
    try {
      return this.causedBy(signal.id, () => {
        const result = apply(signal.data, signal)
        synchronous(result)
        return result
      })
    } finally {
      this.applying--
    }
  }

  /** @brief 广度优先派发。若当前没有派发则立即执行。 */
  post<K extends EventKey<M>>(key: K, data: Payload<M, K>, target?: EventTargetId): void {
    if (!this.depth) {
      this.emit(key, data, target)
      return
    }
    const entry = { key, value: data, target, parent: this.parent, origin: this.origin }
    if (this.queued.length >= 2048) this.overflow(entry)
    else this.queued.push(entry)
  }

  private overflow(entry: Pending) {
    this.diagnostics.fault(
      'event-limit',
      label(entry.key),
      '事件递归过深或派发队列过长',
      entry.origin,
      entry.parent,
    )
  }
  private dispatch(entry: Pending) {
    const { key, value, parent, origin, target } = entry
    const row: EventRecord = {
      id: ++this.next,
      type: label(key),
      parent,
      origin,
      time: this.clock.time,
      target: typeof target === 'object' || target === undefined ? undefined : String(target),
      listeners: 0,
    }
    const signal = new Signal(value, row, target)
    if (this.depth >= 32 || ++this.spent > 2048) {
      this.overflow(entry)
      signal.cancel('event-limit')
      return signal
    }
    if (this.diagnostics.tracing) this.diagnostics.record(row)
    const observe = this.routes.get(this.all)
    const visit = (slots?: readonly Slot[]) => {
      if (!slots) return
      for (const slot of slots) {
        if (!slot.active) continue
        this.origin = slot.owner
        try {
          if (slot.invoke(signal)) row.listeners++
        } catch (error) {
          slot.remove()
          this.diagnostics.fault('listener', row.type, error, slot.owner, row.id)
        }
        if (signal.stopped && slots !== observe) break
      }
    }
    this.depth++
    try {
      this.causedBy(row.id, () => {
        visit(this.routes.get(key))
        visit(observe)
      })
      row.cancelled = signal.reason
      return signal
    } finally {
      this.depth--
    }
  }
}
