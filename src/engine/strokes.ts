/** @file 面向改键页面的临时输入接管，不处理文本内容、快捷键组合或长按重复。 */
import type { InputStroke } from './bindings.ts'
import type { Lifetime, Cancel } from './events/lifetime.ts'
import { synchronous } from './events/diagnostics.ts'

type Gate = (stroke: InputStroke) => boolean
/** @brief 只有最后安装的接管层可以处理按键，作用域结束后自动退回上一层。 */
export class StrokeGates {
  private readonly stack: { gate: Gate; stop: Cancel }[] = []
  install(owner: Lifetime, read: Gate): Cancel {
    if (owner.disposed) return () => {}
    const gate: Gate = (stroke) => {
      try {
        const taken = read(stroke)
        synchronous(taken)
        return taken === true
      } catch (error) {
        stop()
        owner.diagnostics.fault('input', 'stroke', error, owner.owner)
        return true
      }
    }
    const stop = owner.own(() => {
      const at = this.stack.indexOf(entry)
      if (at >= 0) this.stack.splice(at, 1)
    })
    const entry = { gate, stop }
    this.stack.push(entry)
    return stop
  }
  get active() {
    return !!this.stack.length
  }
  take(stroke: InputStroke) {
    return this.stack.at(-1)?.gate(stroke) === true
  }
  dispose() {
    for (const row of [...this.stack].reverse()) row.stop()
  }
}
