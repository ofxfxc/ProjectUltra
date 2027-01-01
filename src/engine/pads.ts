/** @file 采样标准手柄。各插槽单独保留摇杆回差，同一个物理位置合并后再取按下沿。 */
import { buttonLimit } from './bindings.ts'
import { stick, type PadSample } from './controls.ts'

/** @brief 数字表示按钮，方向字符串表示左摇杆。十字键不影响摇杆死区。 */
export type PadPosition = number | string

/** @brief 重复使用两份集合。每步先读所有设备再派发，避免同一操作切换来源时出现额外按下沿。 */
export class StandardPads {
  private axes: number[] = []
  private now = new Set<PadPosition>()
  private last = new Set<PadPosition>()
  sample(pads: ArrayLike<PadSample | null>) {
    const swap = this.last
    this.last = this.now
    this.now = swap
    this.now.clear()
    this.axes.length = pads.length
    for (let i = 0; i < pads.length; ++i) {
      const pad = pads[i]
      if (!pad?.connected || pad.mapping !== 'standard') {
        this.axes[i] = 0
        continue
      }
      for (let j = 0; j < Math.min(buttonLimit, pad.buttons.length); j++)
        if (pad.buttons[j]?.pressed) this.now.add(j)
      this.axes[i] = stick(pad, this.axes[i] ?? 0, this.now)
    }
  }
  changes(down: (id: PadPosition) => void, up: (id: PadPosition) => void) {
    for (const key of this.now) if (!this.last.has(key)) down(key)
    for (const key of this.last) if (!this.now.has(key)) up(key)
  }
}
