/** @file 用有稳定标识的查询结果控制一组临时效果。成员可以是角色、关系或作者自己的对象。 */
import { synchronous } from './diagnostics.ts'
import type { EventKey } from './bus.ts'
import type { EventScope } from './scope.ts'
import type { Cancel } from './lifetime.ts'

/** @brief 只在指定事件上刷新。省略 on 时由作者显式调用 refresh。 */
export interface QueryTriggers<M extends object> {
  name?: string
  on?: readonly EventKey<M>[]
  priority?: number
}

/** @brief 查询应纯读数据。key 的标识在同一份结果中必须唯一。 */
export interface Query<M extends object, T, K> extends QueryTriggers<M> {
  select: () => Iterable<T>
  key: (value: T) => K
}

/** @brief 同一键只安装一次。需要最新值时读取 current，避免在安装时解构并持有早期值。 */
export interface Match<T, K> {
  readonly key: K
  readonly current: T
}

/** @brief 查询控制器。离开负责此次查询的作用域后，刷新和重复释放均无效。 */
export interface Binding {
  readonly size: number
  readonly disposed: boolean
  refresh: () => void
  dispose: Cancel
}

/**
 * @brief 对结果集合求差，先释放离开的键，再按查询次序安装新成员。保留成员的计时器不会重置。
 * @param owner 持有监听和成员作用域的插件、房间、波次或任意上层作用域。
 * @param query 触发刷新的一组信号、成员选择函数和稳定键函数。
 * @param install 每次成员进入调用一次，可返回清理函数。回调引起的新刷新合并到下一批。
 * @return 控制器，可随时读取活跃数、手动刷新或整体释放。
 */
export function bindQuery<M extends object, T, K>(
  owner: EventScope<M>,
  query: Query<M, T, K>,
  install: (member: Match<T, K>, scope: EventScope<M>) => void | Cancel,
): Binding {
  const group = owner.fork()
  const name = query.name ?? 'bindQuery'
  const live = new Map<K, { value: { key: K; current: T }; scope: EventScope<M> }>()
  const paused = new Set<K>()
  let refreshing = false,
    pending = false,
    starting = true
  const fault = (code: string, error: unknown) =>
    group.diagnostics.fault(code, name, error, owner.owner, owner.events.current)

  function reconcile() {
    // 无效快照不能拆掉上一批正在生效的规则。
    const values = query.select()
    synchronous(values)
    const next = new Map<K, T>()
    for (const item of values) {
      const key = query.key(item)
      synchronous(key)
      if (next.has(key)) throw new RangeError('查询返回重复键 · ' + name)
      next.set(key, item)
    }
    for (const key of paused) if (!next.has(key)) paused.delete(key)
    for (const [key, record] of live) {
      if (next.has(key)) record.value.current = next.get(key)!
      else {
        live.delete(key)
        record.scope.dispose()
      }
      if (group.disposed) return
    }
    for (const [key, current] of next) {
      if (group.disposed) return
      if (live.has(key) || paused.has(key)) continue
      const scope = group.fork()
      const value = { key, current }
      live.set(key, { value, scope })
      scope.own(() => {
        // 单个成员主动停止或安装失败时，等它离开并重新满足条件再尝试。
        if (live.delete(key) && !group.disposed) paused.add(key)
      })
      try {
        const release = install(value, scope)
        synchronous(release)
        if (release !== undefined && typeof release !== 'function')
          throw new TypeError('安装回调只能返回清理函数或 undefined')
        if (release) scope.own(release)
      } catch (error) {
        scope.dispose()
        if (starting) throw error
        fault('query-install', error)
      }
    }
  }
  function refresh() {
    if (group.disposed) return
    pending = true
    if (refreshing) return
    refreshing = true
    try {
      let passes = 0
      while (pending && !group.disposed) {
        if (++passes > 64) {
          group.dispose()
          throw Error('查询持续改变自身，已停止 · ' + name)
        }
        pending = false
        reconcile()
      }
    } catch (error) {
      if (starting) throw error
      fault('query', error)
    } finally {
      refreshing = false
    }
  }
  group.own(() => {
    live.clear()
    paused.clear()
  })
  try {
    for (const event of new Set(query.on)) group.on(event, refresh, { priority: query.priority })
    refresh()
  } catch (error) {
    group.dispose()
    throw error
  } finally {
    starting = false
  }
  return {
    get size() {
      return live.size
    },
    get disposed() {
      return group.disposed
    },
    refresh,
    dispose: () => group.dispose(),
  }
}

/**
 * @brief 让一组效果只在条件成立期间生效。条件保持为真不会反复安装，重新成立时使用新作用域。
 * @param owner 上层作用域，结束时无条件回收。
 * @param rule 初次安装及指定事件到达时执行同步条件。
 * @param install 条件从不成立变为成立时执行，可返回清理函数。
 */
export function bindWhen<M extends object>(
  owner: EventScope<M>,
  rule: QueryTriggers<M> & { when: () => boolean },
  install: (scope: EventScope<M>) => void | Cancel,
): Binding {
  return bindQuery(
    owner,
    {
      ...rule,
      name: rule.name ?? 'bindWhen',
      select() {
        const yes = rule.when()
        synchronous(yes)
        if (typeof yes !== 'boolean') throw new TypeError('条件必须返回布尔值')
        return yes ? [true] : []
      },
      key: () => true,
    },
    (_, scope) => install(scope),
  )
}
