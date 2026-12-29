import type { Point, Box } from './model.ts'

/** @brief 橙色灵魂的抛物线参数。高度独立于移动平面，方向键仍能调整落点。 */
export interface BounceRules {
  /** @brief 腾空秒数，默认 0.76。 */
  duration?: number
  /** @brief 轨迹最高点离地高度，默认 36 像素。 */
  height?: number
  /** @brief 落地后还能接上下一块踏板的秒数，默认 0.05。 */
  grace?: number
  /** @brief 每次连跳增加的水平漂移速度，单位是每秒几个框宽，默认 0.045。 */
  acceleration?: number
}

/** @brief 仅踏板可以触发冲刺跳。错过下一块踏板后恢复冲刺，连跳惯性归零。 */
export class Bounce {
  readonly duration: number
  readonly peak: number
  readonly grace: number
  private acceleration: number
  private elapsed = 0
  private window = 0
  private chain = 0
  private anchor?: number
  constructor(rules: BounceRules = {}) {
    this.duration = rules.duration ?? 0.76
    this.peak = rules.height ?? 36
    this.grace = rules.grace ?? 0.05
    this.acceleration = rules.acceleration ?? 0.045
    if (
      ![this.duration, this.peak].every((v) => Number.isFinite(v) && v > 0) ||
      ![this.grace, this.acceleration].every((v) => Number.isFinite(v) && v >= 0)
    )
      throw RangeError('踏板跳跃参数无效')
  }

  /** @brief 目前连续触发的踏板数。 */
  get combo() {
    return this.chain
  }
  /** @brief 腾空时不再触发新的冲刺或踏板。 */
  get active() {
    return this.chain > 0 && this.elapsed < this.duration
  }
  /** @brief 落地这一拍允许继续起跳。 */
  get landing() {
    return this.chain > 0 && !this.active
  }
  /** @brief 离开地面的实际高度。对照弹体的 altitude 区间进行判定。 */
  get height() {
    if (!this.active) return 0
    const t = this.elapsed / this.duration
    return 4 * this.peak * t * (1 - t)
  }
  /** @brief 成功踩中踏板后进入下一段弧线。 */
  launch(center?: number) {
    if (center !== undefined && !Number.isFinite(center)) throw new RangeError('踏板中心无效')
    if (this.active) return false
    this.anchor = center
    this.chain++
    this.elapsed = this.window = 0
    return true
  }
  /** @brief 离开橙色形态时清除连跳。 */
  reset() {
    this.anchor = undefined
    this.chain = this.elapsed = this.window = 0
  }

  /** @brief 返回是否接管本步的水平运动，落地判定至少保留一个物理步。 */
  step(actor: Point, box: Box, dt: number) {
    if (!this.chain) return false
    if (this.active) {
      const delta = Math.min(dt, this.duration - this.elapsed)
      this.elapsed += delta
      if (this.elapsed + 1e-9 >= this.duration) this.elapsed = this.duration
      const width = box.right - box.left
      const drift = Math.min(0.25, (this.chain - 1) * this.acceleration)
      const rest = Math.max(box.left, Math.min(box.right, this.anchor ?? box.left + width * 0.42))
      actor.x += (rest - actor.x) * (1 - Math.exp(-delta * 5)) + width * drift * delta
      return true
    }
    this.window += dt
    if (this.window <= this.grace + 1e-9) return true
    this.reset()
    return false
  }
}
