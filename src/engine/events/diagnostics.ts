/** @file 可在终端、创作工具和离线游戏中复用的有界诊断。 */

/** @brief 一个可定位的错误，不保留对房间、战斗、插件或任意异常对象的引用。 */
export interface Incident {
  code: string
  site: string
  owner?: string
  message: string
  stack?: string
  event?: number
  count: number
}

/** @brief 一次实际派发。parent 可追溯触发它的动作，包括排队和延迟操作。 */
export interface EventRecord {
  id: number
  parent?: number
  time: number
  type: string
  target?: string
  cancelled?: string
  listeners: number
  origin?: string
}

/** @brief 有界的错误与事件历史。生产环境默认不记录高频事件。 */
export class Diagnostics {
  private readonly errors: Incident[] = []
  private readonly records: EventRecord[] = []
  private cursor = 0
  private capacity = 0
  private readonly excluded = new Set<string>()
  /** @brief 可选的外部报告器。报告器自身崩溃时停止调用它。 */
  report?: (incident: Readonly<Incident>) => void

  /** @brief 启用环形记录。长度为零时禁用。 */
  trace(capacity = 256, exclude: readonly string[] = []) {
    if (!Number.isSafeInteger(capacity) || capacity < 0 || capacity > 65536)
      throw new RangeError('事件跟踪容量超出范围')
    this.capacity = capacity
    this.excluded.clear()
    for (const name of exclude) this.excluded.add(name)
    this.records.length = this.cursor = 0
  }
  get tracing() {
    return this.capacity > 0
  }

  /** @brief 调试工具可跳过高频采样，防止关键事件被挤出历史记录。 */
  traces(name: string) {
    return this.capacity > 0 && !this.excluded.has(name)
  }

  /** @brief 追加一条诊断。重复项合并计数，最多保留最近的 64 类。 */
  fault(code: string, site: string, error: unknown, owner?: string, event?: number) {
    let message = 'Unknown error',
      stack: string | undefined
    try {
      message = String(error instanceof Error ? error.message : error).slice(0, 1024)
      if (error instanceof Error) stack = error.stack?.slice(0, 4096)
    } catch {
      /* 报错对象也可能没有可用的字符串表示。 */
    }
    const at = this.errors.findIndex(
      (e) => e.code === code && e.site === site && e.owner === owner && e.message === message,
    )
    const count = at < 0 ? 1 : this.errors.splice(at, 1)[0].count + 1
    const issue = Object.freeze({ code, site, message, stack, owner, event, count })
    if (this.errors.length >= 64) this.errors.shift()
    this.errors.push(issue)
    try {
      this.report?.(issue)
    } catch {
      this.report = undefined
    }
    return issue
  }

  /** @brief 最近的问题，按最后发生的顺序排列。 */
  get issues(): readonly Readonly<Incident>[] {
    return this.errors.slice()
  }

  /** @brief 清除问题与历史，不改变是否启用跟踪。 */
  clear() {
    this.errors.length = 0
    this.records.length = this.cursor = 0
  }

  /** @internal 以常量空间保存最近派发记录。 */
  record(row: EventRecord) {
    if (!this.traces(row.type)) return
    this.records[this.cursor] = row
    this.cursor = (this.cursor + 1) % this.capacity
  }

  /** @brief 从旧到新返回跟踪快照。 */
  history() {
    return [...this.records.slice(this.cursor), ...this.records.slice(0, this.cursor)].map((r) => ({
      ...r,
    }))
  }

  /** @brief 从当前记录向前追溯，最早的已知事件在前。环形缓存之外的祖先会自然截断。 */
  causes(id: number) {
    const records = new Map(this.history().map((row) => [row.id, row]))
    const result: EventRecord[] = []
    let row = records.get(id)
    while (row) {
      result.push(row)
      records.delete(row.id)
      row = row.parent === undefined ? undefined : records.get(row.parent)
    }
    return result.reverse()
  }
}

/** @internal 异步回调无法参与同步拦截。捕获其拒绝，避免额外的未处理异常。 */
export function synchronous(value: unknown) {
  if (value && typeof (value as PromiseLike<unknown>).then === 'function') {
    void Promise.resolve(value).catch(() => {})
    throw new TypeError('模拟回调必须同步执行。异步资源请在启动前加载')
  }
}
