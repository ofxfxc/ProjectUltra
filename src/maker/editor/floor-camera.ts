/** @file 地面编辑的正交取景。地图存档和游戏相机都不持有编辑缩放。 */
import { gardenSize as tile } from '../../kit/index.ts'
import { cols, rows } from '../project/ground.ts'
import type { Point } from '../../engine/index.ts'

const width = cols * tile,
  height = rows * tile
const limit = (x: number, max: number) => Math.max(0, Math.min(Math.round(x), max))

/** @brief 取景原点是地图逻辑像素。缩放以当前格为中心，键盘移到边缘时自动跟随。 */
export class FloorCamera implements Point {
  x = 0
  y = 0
  scale = 1
  get w() {
    return width / this.scale
  }
  get h() {
    return height / this.scale
  }

  private frame(x: number, y: number) {
    this.x = limit(x, width - this.w)
    this.y = limit(y, height - this.h)
  }
  zoom(level: number, cell: number) {
    this.scale = level >= 4 ? 4 : level >= 2 ? 2 : 1
    this.frame(
      ((cell % cols) + 0.5) * tile - this.w / 2,
      (Math.floor(cell / cols) + 0.5) * tile - this.h / 2,
    )
  }
  pan(dx: number, dy: number) {
    this.frame(this.x + (Math.sign(dx) * this.w) / 2, this.y + (Math.sign(dy) * this.h) / 2)
  }
  follow(cell: number) {
    const x = (cell % cols) * tile,
      y = Math.floor(cell / cols) * tile
    this.frame(
      Math.min(x, Math.max(this.x, x + tile - this.w)),
      Math.min(y, Math.max(this.y, y + tile - this.h)),
    )
  }
  /** @brief 从屏幕内相对位置 (0–1) 还原世界坐标。拖出画面时停在所见范围内。 */
  point(u: number, v: number) {
    return {
      x: this.x + Math.min(this.w - 0.001, Math.max(0, u * this.w)),
      y: this.y + Math.min(this.h - 0.001, Math.max(0, v * this.h)),
    }
  }
}
