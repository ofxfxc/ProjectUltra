import { factors } from './bonuses.ts'
import type { ArenaOptions, Bullet } from './model.ts'

/** @brief 一轮弹幕的擦弹计分器。碰撞、无敌、画面和音频都无需依赖显示的整数 TP。 */
export class Graze {
  /** @brief 已应用全队和本轮设置的三个倍率。 */
  readonly scale: Readonly<{ reach: number; tp: number; time: number }>
  readonly radius: number
  readonly whileImmune: boolean
  private readonly sustain: number
  private readonly base: number
  private readonly bonus: number
  private readonly tail: number
  private readonly duration: number
  private earned = 0
  private flashUntil = 0
  /** @brief 首次擦过的弹体数。只在这个值变化时播放擦弹音。 */
  count = 0
  /** @brief 本轮累计缩短的实际秒数。 */
  saved = 0

  /** @brief 参数继承波次默认值，单个弹体可覆盖。 */
  constructor(options: ArenaOptions) {
    const rules = options.grazeRules
    this.base = options.grazeTP ?? 2
    this.scale = factors(options.grazeBonus)
    const core = options.radius ?? 4
    const margin = options.grazeRadius ?? 10
    this.radius = Math.max(0, (core + margin) * this.scale.reach - core)
    this.duration = options.duration
    this.sustain = rules?.sustain ?? 0
    this.bonus = rules?.bonus ?? 0
    this.tail = rules?.protectTail ?? 1 / 3
    this.whileImmune = rules?.whileImmune ?? true
    if (
      ![margin, core, this.base, this.radius, this.sustain, this.bonus, this.tail].every(
        (n) => Number.isFinite(n) && n >= 0,
      )
    )
      throw RangeError('擦弹参数无效')
  }

  /** @brief 包含擦弹和格挡的整点收益。未满一点的余额不会丢失。 */
  get tp() {
    return Math.floor(this.earned + 1e-9)
  }

  /** @brief 危险擦身时先亮闪，持续接近时保留半亮描边。 */
  intensity(time: number) {
    return Math.max(0, Math.min(1, (this.flashUntil - time) * 5))
  }

  /** @brief 计入格挡等主动防御的 TP，不触发擦弹音。 */
  award(amount: number) {
    this.earned += amount
  }

  /** @brief 结算一个物理步。返回首次近擦的收益，重复近擦时返回 undefined。 */
  near(b: Bullet, time: number, dt: number) {
    const first = !b.grazed
    const weight = first ? 1 : this.sustain * dt
    if (!weight || b.graze === false) return
    const points = (b.graze ?? this.base) * this.scale.tp
    const cut = (b.bonus ?? this.bonus) * this.scale.time
    if (!points && !cut) return
    this.award(points * weight)
    const limit = Math.max(0, this.duration - time - dt - this.tail - this.saved)
    this.saved += Math.min(cut * weight, limit)
    this.flashUntil = Math.max(this.flashUntil, time + (first ? 1 / 3 : 0.1))
    if (first) {
      this.count++
      b.grazed = true
      return points
    }
  }
}
