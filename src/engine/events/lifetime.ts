/** @file 统一释放监听、定时器、资源与父子作用域。 */
import { Diagnostics, synchronous } from './diagnostics.ts'

/** @brief 提前结束监听、计时或资源占用。可重复调用。 */
export type Cancel = () => void

/** @brief 一组拥有共同生命周期的资源。任一父作用域结束时自动结束。 */
export class Lifetime {
  readonly owner: string
  readonly diagnostics: Diagnostics
  private closed = false
  private readonly pending = new Set<Cancel>()
  constructor(owner: string, diagnostics = new Diagnostics(), ...parents: Lifetime[]) {
    this.owner = owner
    this.diagnostics = diagnostics
    for (const parent of parents) {
      if (this.closed) break
      if (parent.disposed) {
        this.dispose()
        break
      }
      const close = () => this.dispose()
      parent.pending.add(close)
      this.pending.add(() => {
        parent.pending.delete(close)
      })
    }
  }

  /** @brief 已经释放的作用域不会再次注册资源。 */
  get disposed() {
    return this.closed
  }
  /** @brief 当前持有的撤销操作数，便于验证退出场景时没有泄漏。 */
  get size() {
    return this.pending.size
  }

  /** @brief 收纳一项撤销操作，返回提前执行并移除该操作的函数。 */
  own(release: Cancel): Cancel {
    let active = true
    const stop = () => {
      if (!active) return
      active = false
      this.pending.delete(stop)
      try {
        synchronous(release())
      } catch (error) {
        this.diagnostics.fault('dispose', this.owner, error, this.owner)
      }
    }
    if (this.closed) stop()
    else this.pending.add(stop)
    return stop
  }

  /** @brief 按相反的注册顺序释放所有资源。某项释放失败不影响其余资源。 */
  dispose() {
    if (this.closed) return
    this.closed = true
    for (const stop of Array.from(this.pending).reverse()) stop()
    this.pending.clear()
  }
}
