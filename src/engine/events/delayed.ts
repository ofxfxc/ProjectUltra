/** @file 可保存的剧情定时事件。只保存信号名、目标、剩余时间和 JSON。监听器由项目或插件注册。 */
import type { GameScope } from './game-events.ts'
import type { Cancel } from './lifetime.ts'
import { copyValue, type SaveValue } from './memory.ts'

/** @brief 计时单位为模拟秒。count 表示剩余次数，默认一次。相同 id 重新安排时替换旧事件。 */
export interface DelayedSignal {
  id: string
  event: `user:${string}`
  after: number
  target?: string | number
  data?: SaveValue
  interval?: number
  count?: number
}

const limit = 1024
const validName = (s: unknown): s is string => typeof s === 'string' && s.length > 0 && s.length <= 512

function normalize(job: DelayedSignal): DelayedSignal {
  if (!job || typeof job !== 'object' || Array.isArray(job)) throw new TypeError('延迟事件必须是对象')
  const { id, event, after, interval, count = 1, target, data } = job
  if (!validName(id) || !validName(event) || !event.startsWith('user:') || event.length === 5)
    throw new TypeError('延迟事件必须有标识和 user: 开头的频道名')
  if (
    !Number.isFinite(after) ||
    after < 0 ||
    !Number.isSafeInteger(count) ||
    count < 1 ||
    (interval !== undefined && (!Number.isFinite(interval) || interval <= 0)) ||
    (count !== 1 && !interval) ||
    !Number.isFinite(after + (count - 1) * (interval ?? 0))
  )
    throw new RangeError('延迟事件的时间或次数无效 ' + id)
  if (target !== undefined && !validName(target) && !Number.isSafeInteger(target))
    throw new TypeError('延迟事件的目标无效 ' + id)
  return {
    id,
    event,
    after,
    ...(target === undefined ? {} : { target }),
    ...(data === undefined ? {} : { data: copyValue(data) }),
    ...(count > 1 ? { count, interval } : {}),
  }
}

/** @internal 在正式改写世界前校验完整队列。 */
export function decodeTimers(value: unknown): DelayedSignal[] {
  if (!Array.isArray(value) || value.length > limit) throw new RangeError('延迟事件列表无效或过长')
  const entries = Array.from(value, normalize)
  if (new Set(entries.map((e) => e.id)).size !== entries.length) throw new RangeError('延迟事件标识重复')
  return entries
}

type Entry = { job: DelayedSignal; due: number; order: number; cancel: Cancel }

/** @brief 使用游戏时钟派发可持久化事件。与临时作用域上的 after、rhythm 共用确定性顺序。 */
export class DelayedSignals {
  private readonly owner: GameScope
  private sequence = 0
  private readonly entries = new Map<string, Entry>()
  constructor(owner: GameScope) {
    this.owner = owner
  }

  /** @brief 待派发的唯一事件数。 */
  get size() {
    return this.entries.size
  }
  /** @brief 距下一次派发的秒数，任务不存在时返回 undefined。 */
  remaining(id: string) {
    const entry = this.entries.get(id)
    return entry && Math.max(0, entry.due - this.owner.events.clock.time)
  }
  /** @brief 取消当前版本的事件，未找到时返回 false。 */
  cancel(id: string) {
    const entry = this.entries.get(id)
    if (!entry) return false
    entry.cancel()
    return true
  }
  /** @brief 安排事件。返回的取消函数只作用于本次注册，之后的同名任务不受影响。 */
  set(value: DelayedSignal): Cancel {
    const job = normalize(value)
    const scope = this.owner,
      now = scope.events.clock.time
    if (scope.disposed) throw new Error('计时器所属的游戏已结束')
    if (this.entries.size >= limit && !this.entries.has(job.id)) throw new RangeError('延迟事件数量过多')
    const due = now + job.after
    if (!Number.isFinite(due + (job.interval ?? 0) * ((job.count ?? 1) - 1)))
      throw new RangeError('延迟事件超过时钟范围')
    const entry: Entry = { job, due, order: this.sequence++, cancel: () => {} }
    const remove = () => {
      if (this.entries.get(job.id) === entry) this.entries.delete(job.id)
    }
    entry.cancel = scope.schedule(
      ({ index }) => {
        // 先更新存档视图。玩家可在回调内存档、取消、替换同名事件，无需等待下一步。
        const count = entry.job.count ?? 1
        if (count <= 1) remove()
        else {
          entry.job = { ...entry.job, count: count - 1 }
          // 重复项由时钟在回调返回后重新入队。同一回调中新安排的同刻任务在它前面。
          entry.order = Infinity
          entry.due = due + (index + 1) * job.interval!
        }
        const data = job.data === undefined ? undefined : structuredClone(job.data)
        try {
          scope.emit(job.event, data, job.target)
        } finally {
          entry.order = this.sequence++
        }
      },
      {
        after: job.after,
        interval: job.interval,
        count: job.count ?? 1,
        label: job.id,
        cleanup: remove,
      },
    )
    this.cancel(job.id)
    this.entries.set(job.id, entry)
    return entry.cancel
  }

  /** @brief 复制为脱离运行时的快照。同一时间派发的任务保留排队顺序。 */
  save(): DelayedSignal[] {
    return [...this.entries.values()]
      .sort((a, b) => a.due - b.due || a.order - b.order)
      .map(({ job }) => ({ ...structuredClone(job), after: this.remaining(job.id)! }))
  }
  /** @internal 恢复已经过校验的剧情检查点。 */
  restore(snapshot: readonly DelayedSignal[]) {
    for (const entry of this.entries.values()) entry.cancel()
    for (const job of snapshot) this.set(job)
  }
}
