/** @file 战斗框与灵魂的进出场。过场和弹幕使用同一宿主时钟，弹幕脚本从零秒开始。 */
import type { Arena } from '../arena.ts'

/** @brief 展开和收回的时长，以秒为单位。省略的部分不占用时间。 */
export interface WaveTransition {
  enter?: number
  exit?: number
}

/** @brief 绘制时的波次进度。open 为 0 时收起，为 1 时展开，只有 active 阶段参与判定。 */
export interface WaveFrame {
  phase: 'enter' | 'active' | 'exit'
  open: number
  /** @brief 未考虑擦弹、提前结束等影响时，含过场的波次总时长。 */
  span: number
}

/** @brief 分隔可操作时间与演出时间。长帧跨越边界时只把多出的部分交给下一阶段。 */
export class WaveClock {
  private readonly enter: number
  private readonly exit: number
  private closing = false
  constructor(t?: WaveTransition) {
    this.enter = t?.enter ?? 0
    this.exit = t?.exit ?? 0
    if (![this.enter, this.exit].every((x) => Number.isFinite(x) && x >= 0))
      throw RangeError('波次过场时长无效')
  }
  start() {
    this.closing = false
    return this.enter > 0
  }
  frame(elapsed: number, arena: Arena): WaveFrame {
    const span = this.enter + arena.duration + this.exit
    if (elapsed + 1e-10 < this.enter) return { phase: 'enter', open: elapsed / this.enter, span }
    if (!this.closing) return { phase: 'active', open: 1, span }
    const after = Math.max(0, elapsed - this.enter - arena.time)
    const open = this.exit > after + 1e-10 ? 1 - after / this.exit : 0
    return { phase: 'exit', open, span }
  }
  /** @brief 已结束的波次不会再次推进物理模拟，避免重复结算最后一次接触。 */
  step(elapsed: number, dt: number, arena: Arena, advance: (time: number) => void, closing: () => void) {
    const active = elapsed - this.enter
    if (active <= 1e-10) return false
    if (!this.closing && arena.remaining) advance(Math.min(dt, active))
    if (arena.remaining) return false
    if (!this.closing && this.exit) closing()
    this.closing = true
    return active + 1e-10 >= arena.time + this.exit
  }
}
