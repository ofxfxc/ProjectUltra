/** @file 固定步模拟时间轴。优先执行较早的动作，同一时刻按注册顺序。 */
import { Diagnostics, synchronous } from './diagnostics.ts'
import type { Cancel, Lifetime } from './lifetime.ts'

/** @brief time 是预定执行的模拟秒数。index 从 0 开始。 */
export interface Moment {
  time: number
  index: number
  cancel: Cancel
}
/** @brief 本次执行完成后可调用 cancel 停止重复。 */
export type Alarm = (moment: Moment) => void
/** @brief 起点、间隔与次数均相对模拟时钟。省略次数时重复至作用域结束。 */
export interface Schedule {
  after?: number
  interval?: number
  count?: number
  scope?: Lifetime
  label?: string
  /** @brief 计时完成、手动取消或时钟重置时恰好执行一次。 */
  cleanup?: Cancel
}
/** @brief 每拍可细分。mask 循环控制音符和休止，count 包括休止步。 */
export interface Rhythm extends Omit<Schedule, 'interval'> {
  bpm: number
  division?: number
  mask?: readonly boolean[]
}
interface Entry {
  start: number
  due: number
  interval: number
  count: number
  i: number
  call: Alarm
  cancel: Cancel
  closed: boolean
  label: string
  owner?: string
}

/** @brief 独立的模拟时钟。支持稳定排序、暂停、取消、嵌套安排和跨帧补拍。 */
export class Timeline {
  readonly diagnostics: Diagnostics
  private now = 0
  private stepping = false
  private resetting = false
  private readonly queue: Entry[] = []
  constructor(diagnostics = new Diagnostics()) {
    this.diagnostics = diagnostics
  }
  get advancing() {
    return this.stepping
  }
  get time() {
    return this.now
  }
  get pending() {
    return this.queue.length
  }
  private add(entry: Entry) {
    let lo = 0,
      hi = this.queue.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (this.queue[mid].due <= entry.due) lo = mid + 1
      else hi = mid
    }
    this.queue.splice(lo, 0, entry)
  }
  /** @brief 省略 interval 时为一次性动作。允许零延迟，仍须推进模拟才执行。 */
  schedule(call: Alarm, options: Schedule = {}): Cancel {
    const {
      scope,
      label = 'timer',
      interval = 0,
      after = interval,
      count = interval ? Infinity : 1,
    } = options
    if (this.resetting) throw new Error('时钟重置期间不能重新安排回调')
    const start = this.now + after
    if (
      !Number.isFinite(start) ||
      after < 0 ||
      !Number.isFinite(interval) ||
      interval < 0 ||
      !(count === Infinity || (Number.isSafeInteger(count) && count >= 1)) ||
      (!interval && count !== 1)
    )
      throw new RangeError('无效的时间轴参数')
    const entry: Entry = {
      call,
      start,
      due: start,
      interval,
      count,
      i: 0,
      closed: false,
      label,
      owner: scope?.owner,
      cancel: () => {},
    }
    const remove = () => {
      if (entry.closed) return
      entry.closed = true
      const at = this.queue.indexOf(entry)
      if (at >= 0) this.queue.splice(at, 1)
      if (options.cleanup) {
        try {
          synchronous(options.cleanup())
        } catch (error) {
          this.diagnostics.fault('timer-cleanup', label, error, entry.owner)
        }
      }
    }
    entry.cancel = scope ? scope.own(remove) : remove
    if (!entry.closed) this.add(entry)
    return entry.cancel
  }

  /** @brief 以模拟起点为第一拍，连续页切换时不依赖浏览器定时器。 */
  rhythm(options: Rhythm, call: Alarm) {
    const { bpm, division = 1, mask } = options
    if (
      !Number.isFinite(bpm) ||
      bpm <= 0 ||
      !Number.isSafeInteger(division) ||
      division < 1 ||
      mask?.length === 0
    )
      throw new RangeError('无效的节拍参数')
    return this.schedule(
      (m) => {
        if (!mask || mask[m.index % mask.length]) return call(m)
      },
      { label: 'rhythm', after: 0, ...options, interval: 60 / bpm / division },
    )
  }

  /** @brief 清空回调并移动到给定时刻。重建存档时不会把旧场景的闭包带入新进度。 */
  reset(time = 0) {
    if (!Number.isFinite(time) || time < 0 || this.stepping || this.resetting)
      throw new RangeError('无法重置时间轴')
    this.resetting = true
    try {
      while (this.queue.length) this.queue.at(-1)!.cancel()
      this.now = time
    } finally {
      this.resetting = false
    }
  }

  /** @brief 按真实到期时间补发。每步最多处理 4096 次回调，防止零延迟自循环。 */
  advance(dt: number) {
    const until = this.now + dt
    if (!Number.isFinite(until) || dt < 0 || this.stepping || this.resetting)
      throw new RangeError('无效的时间轴步长或重入')
    this.stepping = true
    let budget = 4096
    try {
      while (this.queue.length && this.queue[0].due <= until + 1e-9) {
        const entry = this.queue.shift()!
        if (!budget--) {
          entry.cancel()
          this.diagnostics.fault(
            'timer-limit',
            entry.label,
            '单步时间轴超过 4096 项，已停止超限回调',
            entry.owner,
          )
          break
        }
        this.now = Math.max(this.now, entry.due)
        try {
          synchronous(entry.call({ time: entry.due, index: entry.i, cancel: entry.cancel }))
        } catch (error) {
          entry.cancel()
          this.diagnostics.fault('timer', entry.label, error, entry.owner)
        }
        if (entry.closed) continue
        if (++entry.i >= entry.count) {
          entry.cancel()
          continue
        }
        entry.due = entry.start + entry.i * entry.interval
        this.add(entry)
      }
    } finally {
      this.now = until
      this.stepping = false
    }
  }
}
