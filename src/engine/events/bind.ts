/** @file 把可取消的资源绑定到已有和未来的实例，同一个实例仅安装一次。 */
import { synchronous } from './diagnostics.ts'
import type { Lifetime, Cancel } from './lifetime.ts'
import type { EventScope } from './scope.ts'

/** @brief 由实例仓库提供存量枚举和增量监听。每个实例一份独立 Lifetime，允许对象 ID 在释放后复用。 */
export type Discover<T> = (item: T, lifetime: Lifetime) => void

/**
 * @brief 同时绑定对象与观察者的生命周期。安装时出错回滚整组，此后新实例出错只撤销对应实例。
 * @param owner 提供时钟、诊断和监听的作用域。
 * @param connect 先注册新对象监听，再遍历当前对象并逐个调用 visit。
 * @param install 在新作用域中注册行为，可额外返回清理函数。
 * @return 取消发现过程，释放所有还活着的绑定。
 */
export function bindEach<M extends object, T>(
  owner: EventScope<M>,
  connect: (watch: EventScope<M>, visit: Discover<T>) => void,
  install: (item: T, scope: EventScope<M>) => void | Cancel,
): Cancel {
  const watch = owner.fork()
  const seen = new WeakSet<Lifetime>()
  let starting = true
  const visit: Discover<T> = (item, life) => {
    if (!life || life.disposed || watch.disposed || seen.has(life)) return
    seen.add(life)
    const scope = watch.fork(life)
    try {
      const release = install(item, scope)
      synchronous(release)
      if (typeof release === 'function') scope.own(release)
    } catch (error) {
      scope.dispose()
      if (starting) throw error
      watch.diagnostics.fault('binding', life.owner, error, watch.owner, watch.events.current)
    }
  }
  if (!watch.disposed) {
    try {
      synchronous(connect(watch, visit))
    } catch (error) {
      watch.dispose()
      throw error
    } finally {
      starting = false
    }
  }
  return () => watch.dispose()
}
