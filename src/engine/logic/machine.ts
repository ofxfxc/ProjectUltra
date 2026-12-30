/** @file 共用层次状态机。地图、战斗、动画、菜单都可以选择自己的时钟和触发源。 */
import { Memory } from '../events/memory.ts'
import type { GameScope } from '../events/game-events.ts'
import { synchronous } from '../events/diagnostics.ts'
import { StateGraph } from './graph.ts'
import type { StateContext, StateOptions, StateChange, StateRule } from './model.ts'

type Frame<S extends string> = StateContext<S> & { elapsed: number }
type Intent<S extends string> =
  | { cause: 'go'; to: S; reenter: boolean; payload?: unknown }
  | { cause: 'signal'; signal: string; payload?: unknown }
  | { cause: 'rule' }

const limit = 128

/** @brief 可复用层次状态机。嵌套请求按先进先出排队，局部数据与运行时间可序列化。 */
export class StateMachine<S extends string = string> {
  readonly id: string
  readonly scope: GameScope
  private readonly data = new Memory()
  /** @brief 当前机器独享的可存档黑板。 */
  readonly memory = this.data.space('local')
  private readonly graph: StateGraph<S>
  private readonly frames: Frame<S>[] = []
  private readonly queue: Intent<S>[] = []
  private processing = false

  constructor(owner: GameScope, options: StateOptions<S>) {
    this.graph = new StateGraph(options)
    this.id = options.id
    if (owner.disposed) throw Error('状态机所有者已释放')
    this.scope = owner.fork()
    try {
      options.snapshots?.bind(options.snapshotKey ?? 'state/' + this.id, this, this.scope)
      if (!this.frames.length) {
        this.run(() => {
          this.replace({ machine: this, to: options.initial, cause: 'start' })
          this.flush()
        })
      }
      const phases = options.phases
      if (phases)
        this.scope.on('simulation:step', ({ data }) => {
          if (phases.includes(data.phase)) this.step(data.dt)
        })
    } catch (error) {
      this.scope.dispose()
      throw error
    }
  }

  /** @brief 当前最深层状态。 */
  get state(): S {
    return this.frames.at(-1)!.state
  }
  /** @brief 当前叶节点已运行的秒数。 */
  get elapsed() {
    return this.frames.at(-1)!.elapsed
  }
  /** @brief 整条激活链，包含所有仍在运行的祖先。 */
  get path(): readonly S[] {
    return this.frames.map((f) => f.state)
  }
  /** @brief 读取一个已激活状态的局部计时与绑定作用域。 */
  active(state: S): StateContext<S> | undefined {
    return this.frames.find((f) => f.state === state)
  }

  /** @brief 转到任意节点，目标有子节点时自动进入初始分支。reenter 会重新建立目标作用域。 */
  go(to: S, payload?: unknown, reenter = false) {
    if (!this.graph.nodes.has(to)) throw RangeError('未知状态 ' + this.id + '/' + to)
    this.enqueue({ cause: 'go', to, payload, reenter })
  }
  /** @brief 由最深的状态优先处理一个信号。没有匹配规则时向父节点查找。 */
  send(signal: string, payload?: unknown) {
    if (!signal || typeof signal !== 'string') throw RangeError('状态事件名称无效')
    this.enqueue({ cause: 'signal', signal, payload })
  }
  private enqueue(intent: Intent<S>) {
    if (this.scope.disposed) return
    if (this.queue.length >= limit) {
      this.fault('queue', '状态切换队列过长')
      return
    }
    this.queue.push(intent)
    if (!this.processing) this.run(() => this.flush())
  }
  private fault(site: string, error: unknown) {
    const { events } = this.scope
    events.diagnostics.fault('state', this.id + '/' + site, error, this.scope.owner, events.current)
  }
  private run(fn: () => void) {
    this.processing = true
    try {
      fn()
    } finally {
      this.queue.length = 0
      this.processing = false
    }
  }
  private safely(site: string, fn: () => unknown) {
    try {
      synchronous(fn())
      return true
    } catch (error) {
      this.fault(site, error)
      return false
    }
  }

  private match(signal?: string, payload?: unknown): StateRule<S> | undefined {
    for (let i = this.frames.length - 1; i >= 0; i--) {
      const frame = this.frames[i]
      for (const rule of this.graph.nodes.get(frame.state)!.rules ?? []) {
        if (rule.on !== signal || frame.elapsed + 1e-10 < (rule.after ?? 0)) continue
        if (
          signal === undefined &&
          !rule.reenter &&
          this.graph.paths.get(rule.to)!.at(-1) === this.state
        )
          continue
        if (!rule.when) return rule
        try {
          const ok = rule.when(frame, payload)
          synchronous(ok)
          if (ok === true) return rule
        } catch (error) {
          this.fault(frame.state + '/guard', error)
        }
      }
    }
  }
  private flush(settle = false) {
    let count = 0,
      evaluate = settle
    while ((this.queue.length || evaluate) && !this.scope.disposed) {
      if (++count > limit) {
        this.queue.length = 0
        this.fault('queue', '状态切换连续超过 128 次，请检查循环')
        return
      }
      const intent: Intent<S> = this.queue.shift() ?? { cause: 'rule' }
      if (intent.cause === 'rule') evaluate = false
      const signal = intent.cause === 'signal' ? intent.signal : undefined
      const payload = 'payload' in intent ? intent.payload : undefined
      const route = intent.cause === 'go' ? intent : this.match(signal, payload)
      if (!route || this.scope.disposed) continue
      if (this.state === this.graph.paths.get(route.to)!.at(-1) && !route.reenter) continue
      const from = this.state,
        cause = intent.cause
      this.scope.events.request(
        'state:before',
        { machine: this, from, to: route.to, cause, signal, payload },
        ({ to }) => {
          if (this.scope.disposed) return
          if (!this.graph.nodes.has(to as S)) {
            this.fault('target', '目标状态无效 ' + to)
            return
          }
          const previous = this.frames.at(-1)
          this.replace({ machine: this, from, to, cause, signal, payload }, route.reenter)
          if (settle && previous !== this.frames.at(-1)) evaluate = true
        },
        this.id,
      )
    }
  }

  private replace(request: StateChange, reenter = false, times?: number[]) {
    const target = request.to as S
    const path = this.graph.paths.get(target)!
    const change = Object.freeze({ ...request, to: path.at(-1)! })
    let common = 0
    const keep = times ? 0 : reenter ? path.indexOf(target) : path.length
    while (common < keep && common < this.frames.length && path[common] === this.frames[common].state)
      common++
    if (common === path.length && common === this.frames.length) return
    for (let i = this.frames.length - 1; i >= common; i--) {
      const frame = this.frames[i],
        node = this.graph.nodes.get(frame.state)!
      if (!times && node.exit) this.safely(frame.state + '/exit', () => node.exit!(frame, change))
      if (this.scope.disposed) return
      frame.scope.dispose()
    }
    this.frames.length = common
    for (let i = common; i < path.length; i++) {
      const state = path[i]
      this.frames.push({
        machine: this,
        state,
        scope: this.scope.fork(),
        elapsed: times?.[i] ?? 0,
        memory: this.memory,
      })
    }
    for (let i = common; i < path.length && !this.scope.disposed; i++) {
      const frame = this.frames[i],
        node = this.graph.nodes.get(frame.state)!
      if (node.bind && !this.safely(frame.state + '/bind', () => node.bind!(frame, !!times))) {
        frame.scope.dispose()
        this.frames[i] = { ...frame, scope: this.scope.fork() }
      }
      if (!times && node.enter && !this.scope.disposed)
        this.safely(frame.state + '/enter', () => node.enter!(this.frames[i], change))
    }
    if (!this.scope.disposed) this.scope.events.emit('state:change', change, this.id)
  }

  /** @brief 推进指定秒数。在 after 边界拆分时间，跨多个动作也保留余量。 */
  step(dt: number) {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('无效的状态步长')
    if (this.scope.disposed) return
    if (this.processing) {
      this.fault('step', '禁止重入状态步')
      return
    }
    this.run(() => {
      let left = dt,
        steps = 0
      do {
        if (++steps > 4096) {
          this.fault('step', '一个逻辑步内的状态边界过多')
          break
        }
        let span = left
        for (const frame of this.frames) {
          const node = this.graph.nodes.get(frame.state)!
          for (const r of node.rules ?? []) {
            if (r.on !== undefined || r.after === undefined) continue
            const due = r.after - frame.elapsed
            if (due > 1e-10 && due < span) span = due
          }
        }
        for (const frame of this.frames) frame.elapsed += span
        for (const frame of this.frames) {
          if (this.scope.disposed) return
          const node = this.graph.nodes.get(frame.state)!
          if (node.update) this.safely(frame.state + '/update', () => node.update!(frame, span))
        }
        // 子状态与祖先同一时刻到期时，先执行子分支，再在原时刻处理剩余转换。
        this.flush(true)
        left -= span
      } while (left > 1e-10 && !this.scope.disposed)
    })
  }

  /** @brief 只保存有效路径、各层经过的时间和本机黑板。 */
  save() {
    return {
      version: 1,
      states: this.frames.map((f) => f.state),
      times: this.frames.map((f) => f.elapsed),
      memory: this.data.save(),
    }
  }
  /** @brief 原子校验后重新绑定持续行为，跳过旧分支 exit 和新分支 enter，避免重复结算。 */
  restore(data: unknown) {
    if (this.scope.disposed || this.processing || !data || typeof data !== 'object') return false
    const { version, states, times, memory } = data as ReturnType<StateMachine<S>['save']>
    if (
      version !== 1 ||
      !Array.isArray(states) ||
      !states.length ||
      !Array.isArray(times) ||
      times.length !== states.length
    )
      return false
    const to = states.at(-1)!
    const path = this.graph.paths.get(to)
    if (
      !path ||
      path.length !== states.length ||
      path.some(
        (s, i) =>
          s !== states[i] ||
          !Number.isFinite(times[i]) ||
          times[i] < 0 ||
          (i > 0 && times[i] > times[i - 1] + 1e-8),
      )
    )
      return false
    const next = new Memory()
    try {
      next.load(memory)
    } catch {
      return false
    }
    const from = this.frames.at(-1)?.state
    this.run(() => {
      this.data.replace(next)
      this.replace({ machine: this, from, to, cause: 'restore' }, true, times)
      this.flush()
    })
    return true
  }
}
