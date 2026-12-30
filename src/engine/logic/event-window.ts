/** @file 将两次逻辑采样之间的瞬时事件保留到下一次判断，保存时只写稳定编号和经过时间。 */
import type { EventTargetId } from '../events/bus.ts'

/** @brief 指定要记住哪种事件。一个来源可以同时满足自己的条件和未限定来源的条件。 */
export interface EventWatch {
  /** @brief 在同一个窗口内唯一。存档以它为键，调整列表顺序不影响已有进度。 */
  id: string
  /** @brief 由调用方决定事件名称，不自动安装监听器。 */
  topic: string
  /** @brief 可选目标。对象按身份比较，不把对象放入快照。 */
  target?: EventTargetId
  /** @brief 持续秒数。省略或设为 0 时仅在下次采样出现一次。 */
  duration?: number
}
type Slot = Readonly<Required<Pick<EventWatch, 'id' | 'duration'>> & Pick<EventWatch, 'target'>>

/**
 * @brief 固定容量的事件记忆，按逻辑时间取样。适合把碰撞、物件消息或输入与持续条件组合。
 * @details 每个条件只记最近一次，不缓存事件参数。两次取样间重复到达只刷新该条件。
 * 不取样时不会过期。跨场景或读档时由调用方选择还原或清空。
 */
export class EventWindow {
  private readonly table = new Map<string, Slot[]>()
  private readonly slots = new Map<string, Slot>()
  // null 表示尚未取样。0 表示已被第一次取样，剩余时长从此刻计算。
  private active = new Map<string, number | null>()

  constructor(watches: readonly EventWatch[]) {
    for (const { id, topic, target, duration = 0 } of watches) {
      if (typeof id !== 'string' || !id.length || this.slots.has(id)) throw RangeError('event-window.id')
      if (typeof topic !== 'string' || !topic.length) throw RangeError('event-window.topic')
      if (!Number.isFinite(duration) || duration < 0) throw RangeError('event-window.duration')
      const row = { id, target, duration }
      const rows = this.table.get(topic) ?? []
      rows.push(row)
      this.table.set(topic, rows)
      this.slots.set(id, row)
    }
  }
  /** @brief 记录一次已发生的事实。未知主题或无匹配来源不分配状态。
   * @return 匹配的条件数。
   */
  record(topic: string, target?: EventTargetId) {
    const rows = this.table.get(topic)
    if (!rows) return 0
    let count = 0
    for (const row of rows) {
      if (row.target !== undefined && row.target !== target) continue
      this.active.set(row.id, null)
      count++
    }
    return count
  }
  /** @brief 推进时间并取出本步可见的条件编号及年龄。取样后发生的事件留到下一步。
   * @param dt 距上一次取样的逻辑秒数，非负。持续时间为半开区间。
   */
  sample(dt: number): ReadonlyMap<string, number> {
    if (!Number.isFinite(dt) || dt < 0) throw RangeError('event-window.dt')
    const view = new Map<string, number>()
    for (const [id, previous] of this.active) {
      const age = previous === null ? 0 : previous + dt
      const { duration } = this.slots.get(id)!
      if (previous !== null && (age >= duration || duration - age <= 1e-11 * duration)) {
        this.active.delete(id)
        continue
      }
      view.set(id, age)
      // 瞬时事件在快照中已被消费，恢复后不再重复。
      if (duration === 0) this.active.delete(id)
      else this.active.set(id, age)
    }
    return view
  }
  /** @brief 清除记忆，保留订阅配置。 */
  clear() {
    this.active.clear()
  }
  /** @brief 输出纯数据。挂起的事件与已在第一个逻辑步读过的事件分开表示。 */
  save() {
    return Array.from(this.active, ([id, age]) => ({ id, age }))
  }
  /** @brief 完整验证后一次性恢复。遇到未知编号、重复记录或过期值，返回 false 并保留当前状态。 */
  restore(raw: unknown) {
    if (!Array.isArray(raw) || raw.length > this.slots.size) return false
    const next = new Map<string, number | null>()
    for (const row of raw) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return false
      const { id, age } = row
      const slot = this.slots.get(id)
      if (!slot || next.has(id)) return false
      if (age !== null && (!Number.isFinite(age) || age < 0 || age >= slot.duration)) return false
      next.set(id, age)
    }
    this.active = next
    return true
  }
}
