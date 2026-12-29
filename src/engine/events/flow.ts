/** @file 通过普通函数组合有序、并行、竞速、抽样和信号驱动的事件。 */
import type { EventScope } from './scope.ts'
import type { EventKey, Payload, Signal } from './bus.ts'
import type { Cancel, Lifetime } from './lifetime.ts'
import { synchronous } from './diagnostics.ts'

/** @brief 任务在完成时调用 next，提前取消时仅清理 scope。完成或取消后重复调用 next 无效。 */
export type Task<M extends object> = (scope: EventScope<M>, next: () => void) => void

const roots = new WeakMap<Lifetime, Lifetime>()
function child<M extends object>(parent: EventScope<M>) {
  const scope = parent.fork()
  roots.set(scope, roots.get(parent) ?? parent)
  return scope
}
function start<M extends object>(parent: EventScope<M>, task: Task<M>, end: () => void) {
  const scope = child(parent)
  if (scope.disposed) return scope
  let ready = false,
    returned = false
  const finish = () => {
    if (scope.disposed) return
    if (!returned) {
      ready = true
      return
    }
    scope.dispose()
    if (!parent.disposed) end()
  }
  try {
    synchronous(task(scope, finish))
  } catch (error) {
    roots.get(scope)?.dispose()
    scope.diagnostics.fault('flow', 'task', error, scope.owner, scope.events.current)
    return scope
  }
  returned = true
  if (ready) finish()
  return scope
}

/** @brief 任务构造器。可在多处重用同一份任务定义，每次 run 都有独立的游标、监听和时钟。 */
export class Flow<M extends object = Record<string, unknown>> {
  private readonly parent: EventScope<M>
  constructor(scope: EventScope<M>) {
    this.parent = scope
  }

  /** @brief 执行给定任务。返回取消整条流程的函数。 */
  run(...tasks: Task<M>[]): Cancel {
    const scope = this.parent.fork()
    start(scope, this.series(...tasks), () => scope.dispose())
    return () => scope.dispose()
  }

  /** @brief 同步动作。回调结束时自动执行下一项。 */
  act(call: (scope: EventScope<M>) => void): Task<M> {
    return (scope, next) => {
      synchronous(call(scope))
      next()
    }
  }

  /** @brief 等待一段模拟时间。 */
  delay(seconds: number): Task<M> {
    return (scope, next) => {
      scope.after(seconds, next)
    }
  }

  /** @brief 等待指定信号。可用谓词匹配对象、阶段或特定事件载荷。 */
  wait<K extends EventKey<M>>(key: K, when?: (event: Signal<Payload<M, K>>) => boolean): Task<M> {
    return (scope, next) => {
      scope.on(key, next, { once: true, when })
    }
  }

  /** @brief 逐项执行。连续同步动作由循环执行，不占用递归栈。 */
  series(...tasks: Task<M>[]): Task<M> {
    return (scope, next) => {
      let i = 0,
        running = false
      const resume = () => {
        if (running || scope.disposed) return
        running = true
        while (i < tasks.length && !scope.disposed) {
          let finished = false
          start(scope, tasks[i++], () => {
            finished = true
            resume()
          })
          if (!finished) {
            running = false
            return
          }
        }
        if (!scope.disposed) next()
      }
      resume()
    }
  }

  /** @brief 同时开始，全部完成后继续。 */
  parallel(...tasks: Task<M>[]): Task<M> {
    return (scope, next) => {
      let remaining = tasks.length
      if (!remaining) next()
      for (const task of tasks)
        start(scope, task, () => {
          if (!--remaining) next()
        })
    }
  }

  /** @brief 首个完成者获胜并释放其他分支。例如等待按键和超时任选其一。 */
  race(...tasks: Task<M>[]): Task<M> {
    return (scope, next) => {
      if (!tasks.length) next()
      const group = child(scope)
      for (const task of tasks) {
        if (group.disposed) break
        start(group, task, () => {
          group.dispose()
          next()
        })
      }
    }
  }

  /** @brief 同一组任务每轮随机排序且不重复。 */
  shuffle(...tasks: Task<M>[]): Task<M> {
    return (scope, next) => this.series(...scope.events.dice.shuffle(tasks))(scope, next)
  }

  /** @brief 在执行瞬间选择下一步，可读取剧情记忆、随机权重和实时对象。 */
  branch(select: (scope: EventScope<M>) => Task<M> | undefined): Task<M> {
    return (scope, next) => {
      const task = select(scope)
      if (task) return task(scope, next)
      next()
    }
  }
}
