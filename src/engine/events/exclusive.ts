/** @file 防止插件递归执行尚未完成的逻辑步。不同实例可以独立运行。 */
import type { GameBus } from './game-events.ts'

/** @internal 在 finally 中恢复，允许下一帧重试。嵌套调用只记一次诊断，不移动时钟。 */
export class Exclusive {
  private busy = false
  get running() {
    return this.busy
  }
  run<T>(events: GameBus, site: string, rejected: T, execute: () => T): T {
    if (this.busy) {
      events.diagnostics.fault(
        'reentry',
        site,
        '同一操作尚未返回，请将后续操作安排到下一逻辑步',
        undefined,
        events.current,
      )
      return rejected
    }
    this.busy = true
    try {
      return execute()
    } finally {
      this.busy = false
    }
  }
}
